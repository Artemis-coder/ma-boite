// Téléchargement sécurisé d'un document de contrat (ex-Edge Function Supabase
// "contract-document"). Mêmes contrôles d'accès qu'avant : administrateur de
// l'entreprise, ou prestataire concerné par le contrat.
// GET /api/contract-document?contract_id=<uuid>&version=transmitted|signed
import { neon } from "@neondatabase/serverless";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { requireUser, getS3, handleError, HttpError } from "./_lib/server.js";

const UUID = /^[0-9a-f-]{36}$/i;

export default {
  async fetch(request) {
    try {
      if (request.method !== "GET") throw new HttpError(405, "Méthode non autorisée.");
      const { userId } = await requireUser(request);
      const url = new URL(request.url);
      const contractId = url.searchParams.get("contract_id");
      const version = url.searchParams.get("version") || "transmitted";
      if (!contractId || !UUID.test(contractId)) throw new HttpError(400, "contract_id requis.");

      const sql = neon(process.env.DATABASE_URL);
      const [profile] = await sql`select entreprise_id, role from public.profiles where id = ${userId}`;
      if (!profile) throw new HttpError(403, "Profil introuvable.");

      const [contract] = await sql`select id, entreprise_id, prestataire_id, titre from public.contracts where id = ${contractId}`;
      if (!contract) throw new HttpError(404, "Contrat introuvable.");
      if (contract.entreprise_id !== profile.entreprise_id) throw new HttpError(403, "Accès refusé.");

      const isAdmin = ["administrateur", "super_admin"].includes(profile.role);
      if (!isAdmin) {
        if (!contract.prestataire_id) throw new HttpError(403, "Accès refusé.");
        const [prestataire] = await sql`select id from public.prestataires where user_id = ${userId} limit 1`;
        if (!prestataire || prestataire.id !== contract.prestataire_id) throw new HttpError(403, "Accès refusé.");
      }

      const [document] = await sql`
        select file_path, file_size, mime_type from public.contract_documents
        where contract_id = ${contractId} and version = ${version}
        order by created_at desc limit 1`;
      if (!document) throw new HttpError(404, "Document introuvable.");

      const object = await getS3().send(new GetObjectCommand({ Bucket: "contract-documents", Key: document.file_path }));
      const bytes = await object.Body.transformToByteArray();

      const base = (contract.titre || "").replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "contrat";
      const filename = `${base}${version === "signed" ? "-signe" : ""}.pdf`;
      return new Response(bytes, {
        status: 200,
        headers: {
          "Content-Type": document.mime_type || "application/pdf",
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Content-Length": String(bytes.byteLength),
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "no-store",
        },
      });
    } catch (error) {
      return handleError(error);
    }
  },
};
