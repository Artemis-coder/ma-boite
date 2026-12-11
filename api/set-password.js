// Définition du mot de passe d'un compte créé par lien magique (invitation).
// Sous Supabase : auth.updateUser({ password }). Neon Auth ne permet pas de
// définir un mot de passe sans l'ancien côté navigateur : on écrit donc
// l'identifiant "credential" au format Better Auth (scrypt), uniquement si le
// compte n'a PAS encore de mot de passe. Pour changer un mot de passe
// existant, passer par "Mot de passe oublié".
// POST /api/set-password { password } -> { ok: true }
import { randomBytes, scrypt } from "node:crypto";
import { promisify } from "node:util";
import { neon } from "@neondatabase/serverless";
import { requireUser, json, handleError, HttpError } from "./_lib/server.js";

const scryptAsync = promisify(scrypt);

// Format identique à better-auth/crypto hashPassword : "<sel hex>:<clé hex>"
async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const key = await scryptAsync(password.normalize("NFKC"), salt, 64, {
    N: 16384, r: 16, p: 1, maxmem: 128 * 16384 * 16 * 2,
  });
  return `${salt}:${key.toString("hex")}`;
}

export default {
  async fetch(request) {
    try {
      if (request.method !== "POST") throw new HttpError(405, "Méthode non autorisée.");
      const { userId } = await requireUser(request);
      const { password } = await request.json().catch(() => ({}));
      if (typeof password !== "string" || password.length < 8 || password.length > 128) {
        throw new HttpError(400, "Le mot de passe doit contenir entre 8 et 128 caractères.");
      }
      const sql = neon(process.env.DATABASE_URL);
      const hash = await hashPassword(password);
      const rows = await sql`
        insert into neon_auth.account (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt")
        select gen_random_uuid(), ${userId}, 'credential', ${userId}::uuid, ${hash}, now(), now()
        where not exists (
          select 1 from neon_auth.account where "userId" = ${userId}::uuid and "providerId" = 'credential'
        )
        returning id`;
      if (rows.length === 0) {
        throw new HttpError(409, "Un mot de passe existe déjà pour ce compte. Utilisez « Mot de passe oublié » pour le changer.");
      }
      return json({ ok: true });
    } catch (error) {
      return handleError(error);
    }
  },
};
