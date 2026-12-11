import { useState, useEffect, useCallback } from "react";
import { db } from "./db";
import { SITE_URL } from "./siteUrl";

/**
 * useAuth
 * -------
 * Wraps Neon Auth + the linked `profiles` row (role, entreprise_id).
 * The profile row is created by the `handle_new_user` trigger, fired by the
 * `ensure_profile()` RPC (see neon/01_neon_bridge.sql) the first time a
 * session appears for an account (sign-up, magic link, invitation).
 */

// Métadonnées saisies à l'inscription (entreprise, nom) en attente de la
// création du profil — conservées en sessionStorage au cas où la page
// serait rechargée entre-temps.
const PENDING_KEY = "maboite.pendingSignup";
const readPending = () => {
  try { return JSON.parse(sessionStorage.getItem(PENDING_KEY) || "null"); } catch { return null; }
};
export function useAuth() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (userId) => {
    if (!userId) { setProfile(null); return; }
    const pending = readPending();
    // Juste après une inscription, le jeton de session peut mettre un instant
    // à être accepté par la Data API (403) : on réessaie avec un délai croissant
    // et on ne supprime les infos d'inscription qu'une fois le profil créé.
    for (let attempt = 0; attempt < 8; attempt++) {
      if (attempt > 0) await new Promise((r) => setTimeout(r, 400 * attempt));
      const { error: rpcError } = await db.rpc("ensure_profile", {
        p_nom_complet: pending?.nomComplet || null,
        p_entreprise_nom: pending?.entrepriseNom || null,
      });
      if (rpcError) continue;
      const { data, error } = await db
        .from("profiles")
        .select("id, entreprise_id, nom_complet, email, role, entreprises(*)")
        .eq("id", userId)
        .maybeSingle();
      if (!error && data) {
        sessionStorage.removeItem(PENDING_KEY);
        setProfile(data);
        return;
      }
    }
  }, []);

  useEffect(() => {
    db.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      loadProfile(session?.user?.id).finally(() => setLoading(false));
    });

    const { data: listener } = db.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      loadProfile(session?.user?.id);
    });

    return () => listener.subscription.unsubscribe();
  }, [loadProfile]);

  // Le SDK Neon ne notifie onAuthStateChange que les AUTRES onglets :
  // après une action dans cet onglet, on relit la session nous-mêmes.
  const syncSession = useCallback(async () => {
    const { data: { session } } = await db.auth.getSession();
    setSession(session);
    await loadProfile(session?.user?.id);
  }, [loadProfile]);

  const signIn = async (email, password) => {
    const { error } = await db.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (!error) await syncSession();
    return { error };
  };

  const signInWithOtp = async (email) => {
    const { error } = await db.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: SITE_URL },
    });
    return { error };
  };

  // entrepriseNom / nomComplet sont transmis à ensure_profile() -> trigger
  // handle_new_user : ils servent à créer l'entreprise et le profil.
  const signUp = async (email, password, entrepriseNom, nomComplet) => {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify({ entrepriseNom, nomComplet }));
    const { error } = await db.auth.signUp({
      email,
      password,
      options: { data: { name: nomComplet || email } },
    });
    if (error) sessionStorage.removeItem(PENDING_KEY);
    else await syncSession();
    return { error };
  };

  const signOut = async () => {
    await db.auth.signOut();
    setSession(null);
    setProfile(null);
  };

  return { session, profile, loading, signIn, signUp, signInWithOtp, signOut, refreshProfile: () => loadProfile(session?.user?.id) };
}
