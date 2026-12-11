import { createClient } from "@neon/neon-js/supabase";
import { SITE_URL } from "./siteUrl";

// Client unique vers le backend Neon :
//  - auth     : Neon Auth (Better Auth) via l'adaptateur compatible Supabase
//  - from/rpc : Neon Data API (PostgREST), avec RLS
//  - storage  : Neon Object Storage, via /api/storage (droits = policies RLS)
//  - channel  : mises à jour "temps réel" par interrogation périodique
//  - functions: fonctions serveur Vercel (/api/*)
//
// .trim() défend contre un espace ou un retour à la ligne collé par erreur
// dans les variables d'environnement (Vercel notamment).
const authUrl = (import.meta.env.VITE_NEON_AUTH_URL || "").trim();
const dataApiUrl = (import.meta.env.VITE_NEON_DATA_API_URL || "").trim();
const storagePublicUrl = (import.meta.env.VITE_NEON_STORAGE_PUBLIC_URL || "").trim().replace(/\/$/, "");

export const isDbConfigured = Boolean(authUrl && dataApiUrl);

if (!isDbConfigured) {
  // eslint-disable-next-line no-console
  console.error(
    "Ma Boite : VITE_NEON_AUTH_URL / VITE_NEON_DATA_API_URL manquants. " +
    "En local : copiez .env.example vers .env. " +
    "Sur Vercel : Project Settings → Environment Variables, puis redeploy."
  );
}

// On exporte toujours un client, même factice, pour que le reste du code
// ne plante pas au chargement du module (page blanche).
export const db = createClient({
  auth: { url: authUrl || "https://placeholder.invalid/auth" },
  dataApi: { url: dataApiUrl || "https://placeholder.invalid/rest/v1" },
});

const toError = (e, fallback) => (e ? (e instanceof Error ? e : new Error(e.message || fallback)) : null);

export async function getAccessToken() {
  const { data } = await db.auth.getSession();
  return data?.session?.access_token || null;
}

async function callApi(path, { method = "POST", body } = {}) {
  const token = await getAccessToken();
  const res = await fetch(`/api/${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) return { data: null, error: new Error(data?.error || `Erreur ${res.status}`) };
  return { data, error: null };
}

// ---------------------------------------------------------------------
// Auth : connexion par lien magique (comme Supabase signInWithOtp + lien)
// ---------------------------------------------------------------------
const betterAuth = db.auth.getBetterAuthInstance();

db.auth.signInWithOtp = async ({ email, options = {} } = {}) => {
  try {
    const { error } = await betterAuth.signIn.magicLink({
      email: String(email || "").trim().toLowerCase(),
      callbackURL: options.emailRedirectTo || SITE_URL || window.location.origin,
    });
    return { data: {}, error: toError(error, "Impossible d'envoyer le lien de connexion.") };
  } catch (e) {
    return { data: {}, error: toError(e, "Impossible d'envoyer le lien de connexion.") };
  }
};

/** Réinitialise le mot de passe à partir du jeton reçu par e-mail (?token=...) */
export async function resetPasswordWithToken(token, newPassword) {
  try {
    const { error } = await betterAuth.resetPassword({ token, newPassword });
    return { error: toError(error, "Le lien a expiré ou n'est plus valide.") };
  } catch (e) {
    return { error: toError(e, "Le lien a expiré ou n'est plus valide.") };
  }
}

/** Définit le mot de passe d'un compte créé par lien magique (invitation). */
export const setInitialPassword = (password) => callApi("set-password", { body: { password } });
export const getPasswordStatus = () => callApi("password-status", { method: "GET" });

// ---------------------------------------------------------------------
// Storage : même API que supabase.storage.from(bucket)
// ---------------------------------------------------------------------
db.storage = {
  from(bucket) {
    return {
      async upload(path, file, options = {}) {
        const contentType = options.contentType || file?.type || "application/octet-stream";
        const { data, error } = await callApi("storage", {
          body: { action: "upload", bucket, path, contentType, upsert: Boolean(options.upsert) },
        });
        if (error) return { data: null, error };
        const put = await fetch(data.uploadUrl, { method: "PUT", headers: data.headers, body: file });
        if (!put.ok) {
          await callApi("storage", { body: { action: "remove", bucket, paths: [path] } });
          return { data: null, error: new Error("L'envoi du fichier a échoué.") };
        }
        return { data: { path }, error: null };
      },
      async remove(paths) {
        const { data, error } = await callApi("storage", { body: { action: "remove", bucket, paths } });
        return { data: data?.removed || null, error };
      },
      async createSignedUrl(path, expiresIn = 60, options = {}) {
        const { data, error } = await callApi("storage", {
          body: { action: "signedUrl", bucket, path, expiresIn, download: options.download || false },
        });
        return { data: data ? { signedUrl: data.signedUrl } : null, error };
      },
      async download(path) {
        const { data, error } = await this.createSignedUrl(path, 60);
        if (error) return { data: null, error };
        const res = await fetch(data.signedUrl);
        if (!res.ok) return { data: null, error: new Error("Téléchargement impossible.") };
        return { data: await res.blob(), error: null };
      },
      getPublicUrl(path) {
        const encoded = path.split("/").map(encodeURIComponent).join("/");
        return { data: { publicUrl: `${storagePublicUrl}/${bucket}/${encoded}` } };
      },
    };
  },
};

// ---------------------------------------------------------------------
// Functions : supabase.functions.invoke(name, { body }) -> /api/<name>
// ---------------------------------------------------------------------
db.functions = {
  invoke: (name, { body } = {}) => callApi(name, { body: body ?? {} }),
};

// ---------------------------------------------------------------------
// "Temps réel" : émule channel().on("postgres_changes", ...) par
// interrogation périodique de la Data API (RLS appliquée).
//   INSERT -> lignes dont created_at a avancé
//   UPDATE -> lignes dont updated_at a avancé (colonne requise)
// Filtres supportés : "colonne=eq.valeur".
// ---------------------------------------------------------------------
const POLL_MS = 4000;
const POLL_HIDDEN_MS = 20000;

function applyFilter(query, filter) {
  if (!filter) return query;
  const m = /^([a-z_]+)=eq\.(.+)$/i.exec(filter);
  return m ? query.eq(m[1], m[2]) : query;
}

function createChannel() {
  const listeners = [];
  let timer = null;
  let stopped = false;

  const channel = {
    on(type, config, callback) {
      if (type === "postgres_changes") listeners.push({ ...config, callback, cursor: null, seen: new Set() });
      return channel;
    },
    subscribe() {
      const tick = async () => {
        if (stopped) return;
        for (const l of listeners) {
          const column = l.event === "UPDATE" ? "updated_at" : "created_at";
          try {
            if (l.cursor === null) {
              const { data } = await applyFilter(db.from(l.table).select(column), l.filter)
                .order(column, { ascending: false }).limit(1);
              l.cursor = data?.[0]?.[column] || "1970-01-01T00:00:00Z";
              continue;
            }
            const { data, error } = await applyFilter(db.from(l.table).select("*"), l.filter)
              .gte(column, l.cursor).order(column, { ascending: true }).limit(200);
            if (error || !data) continue;
            for (const row of data) {
              const key = `${row.id}@${row[column]}`;
              if (l.seen.has(key)) continue;
              l.seen.add(key);
              if (row[column] > l.cursor) l.cursor = row[column];
              l.callback({ eventType: l.event, new: row, old: {}, table: l.table, schema: "public" });
            }
            if (l.seen.size > 2000) l.seen = new Set([...l.seen].slice(-500));
          } catch {
            // réseau indisponible : on réessaie au prochain passage
          }
        }
        if (!stopped) timer = setTimeout(tick, document.hidden ? POLL_HIDDEN_MS : POLL_MS);
      };
      tick();
      return channel;
    },
    unsubscribe() {
      stopped = true;
      clearTimeout(timer);
    },
  };
  return channel;
}

db.channel = () => createChannel();
db.removeChannel = (channel) => channel?.unsubscribe?.();
