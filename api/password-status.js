// Indique si le compte connecté possède déjà un mot de passe
// (remplace user_metadata.password_set de Supabase).
// GET /api/password-status -> { hasPassword: boolean }
import { neon } from "@neondatabase/serverless";
import { requireUser, json, handleError } from "./_lib/server.js";

export default {
  async fetch(request) {
    try {
      const { userId } = await requireUser(request);
      const sql = neon(process.env.DATABASE_URL);
      const rows = await sql`
        select 1 from neon_auth.account
        where "userId" = ${userId}::uuid and "providerId" = 'credential' and password is not null
        limit 1`;
      return json({ hasPassword: rows.length > 0 });
    } catch (error) {
      return handleError(error);
    }
  },
};
