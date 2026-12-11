// Suggestions IA pour les contrats (ex-Edge Function Supabase
// "suggest-contract-template"). Réservé aux administrateurs.
// Le modèle passe par Vercel AI Gateway (authentification OIDC Vercel,
// aucune clé à gérer).
// POST /api/suggest-contract-template
//   { sourcePath }                                         -> { name, serviceType, content }
//   { mode: "contract-suggestions", templateContent, values } -> { suggestions }
import { neon } from "@neondatabase/serverless";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { generateText, Output, jsonSchema } from "ai";
import { requireUser, getS3, json, handleError, HttpError } from "./_lib/server.js";

const MODEL = "openai/gpt-4.1-mini";

export default {
  async fetch(request) {
    try {
      if (request.method !== "POST") throw new HttpError(405, "Méthode non autorisée.");
      const { userId } = await requireUser(request);
      const sql = neon(process.env.DATABASE_URL);
      const [profile] = await sql`select entreprise_id, role from public.profiles where id = ${userId}`;
      if (!profile || !["administrateur", "super_admin"].includes(profile.role)) {
        throw new HttpError(403, "Accès réservé aux administrateurs.");
      }
      const body = await request.json().catch(() => ({}));

      if (body.mode === "contract-suggestions") {
        const templateContent = String(body.templateContent || "").slice(0, 30000);
        const values = body.values && typeof body.values === "object" ? body.values : {};
        const { output } = await generateText({
          model: MODEL,
          // Clés libres (dépendent du modèle de contrat) : JSON non strict.
          output: Output.json(),
          prompt: `Propose uniquement des valeurs courtes et professionnelles en français pour compléter ce contrat. Ne fournis ni avis juridique, ni clause juridique nouvelle. Retourne seulement un objet JSON {"suggestions": {"livrables": "...", "conditions_paiement": "..."}}. Ne suggère que les champs manquants parmi les valeurs fournies. Modèle : ${templateContent}\nValeurs : ${JSON.stringify(values)}`,
        });
        return json(output && typeof output.suggestions === "object" ? output : { suggestions: {} });
      }

      const { sourcePath } = body;
      if (typeof sourcePath !== "string" || !sourcePath.startsWith(`${profile.entreprise_id}/`) || sourcePath.includes("..")) {
        throw new HttpError(400, "Document source invalide.");
      }
      let pdf;
      try {
        const object = await getS3().send(new GetObjectCommand({ Bucket: "contract-sources", Key: sourcePath }));
        pdf = await object.Body.transformToByteArray();
      } catch {
        throw new HttpError(404, "Impossible de lire le PDF privé.");
      }

      const { output } = await generateText({
        model: MODEL,
        output: Output.object({
          schema: jsonSchema({
            type: "object",
            properties: { name: { type: "string" }, serviceType: { type: "string" }, content: { type: "string" } },
            required: ["name", "serviceType", "content"],
            additionalProperties: false,
          }),
        }),
        messages: [
          {
            role: "user",
            content: [
              { type: "file", mediaType: "application/pdf", data: pdf, filename: "contrat-source.pdf" },
              {
                type: "text",
                text: "Analyse ce contrat fourni comme référence. Retourne uniquement un JSON valide contenant : name, serviceType, content. content doit être un modèle de contrat professionnel en français, éditable, sans conseil juridique, et utiliser les variables {{entreprise.nom}}, {{client.nom}}, {{client.societe}}, {{service}}, {{livrables}}, {{date_debut}}, {{date_fin}}, {{montant}}, {{conditions_paiement}}, {{date_contrat}}. Ne copie pas de données personnelles identifiantes du PDF source.",
              },
            ],
          },
        ],
      });
      return json(output);
    } catch (error) {
      if (!(error instanceof HttpError)) {
        console.error(error);
        return json({ error: "La suggestion IA n'a pas pu être générée." }, 502);
      }
      return handleError(error);
    }
  },
};
