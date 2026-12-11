// Stockage de fichiers (remplace Supabase Storage).
// Contenu : Neon Object Storage (S3). Droits : les policies RLS d'origine
// sur storage.objects, évaluées via la Data API avec le jeton de l'utilisateur.
//
// POST /api/storage  { action, bucket, ... }
//   upload    { path, contentType, upsert } -> { uploadUrl, headers }
//   remove    { paths: [] }                 -> { removed: [] }
//   signedUrl { path, expiresIn, download } -> { signedUrl }
import { PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { requireUser, getS3, dataApi, json, handleError, HttpError, pgrstQuote } from "./_lib/server.js";

const BUCKETS = new Set(["logos", "contract-sources", "fichiers-projets", "contract-documents", "chat-attachments"]);

const validPath = (p) => typeof p === "string" && p.length > 0 && p.length < 1024 && !p.startsWith("/") && !p.split("/").includes("..");

export default {
  async fetch(request) {
    try {
      if (request.method !== "POST") throw new HttpError(405, "Méthode non autorisée.");
      const { token } = await requireUser(request);
      const body = await request.json().catch(() => ({}));
      const { action, bucket } = body;
      if (!BUCKETS.has(bucket)) throw new HttpError(400, "Espace de stockage inconnu.");
      const s3 = getS3();

      if (action === "upload") {
        const { path, contentType = "application/octet-stream", upsert = false } = body;
        if (!validPath(path)) throw new HttpError(400, "Chemin de fichier invalide.");
        // L'insertion (ou l'upsert) de la métadonnée est soumise aux policies
        // INSERT/UPDATE de storage.objects : refus -> 403, rien n'est écrit.
        try {
          await dataApi(token, upsert ? "objects?on_conflict=bucket_id,name" : "objects", {
            method: "POST",
            schema: "storage",
            body: { bucket_id: bucket, name: path, metadata: { mimetype: contentType } },
            prefer: upsert ? "resolution=merge-duplicates,return=minimal" : "return=minimal",
          });
        } catch (e) {
          if (e.details?.code === "23505") throw new HttpError(409, "Un fichier existe déjà à cet emplacement.");
          throw new HttpError(403, "Vous n'êtes pas autorisé à déposer ce fichier.");
        }
        const uploadUrl = await getSignedUrl(
          s3,
          new PutObjectCommand({ Bucket: bucket, Key: path, ContentType: contentType }),
          { expiresIn: 600 },
        );
        return json({ uploadUrl, headers: { "Content-Type": contentType } });
      }

      if (action === "remove") {
        const paths = Array.isArray(body.paths) ? body.paths.filter(validPath) : [];
        if (paths.length === 0) return json({ removed: [] });
        // Seules les lignes que la policy DELETE autorise sont supprimées et renvoyées.
        const rows = await dataApi(
          token,
          `objects?bucket_id=eq.${encodeURIComponent(bucket)}&name=in.(${paths.map((p) => encodeURIComponent(pgrstQuote(p))).join(",")})&select=name`,
          { method: "DELETE", schema: "storage", prefer: "return=representation" },
        );
        for (const row of rows || []) {
          await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: row.name }));
        }
        return json({ removed: (rows || []).map((r) => r.name) });
      }

      if (action === "signedUrl") {
        const { path, download } = body;
        const expiresIn = Math.min(Math.max(Number(body.expiresIn) || 60, 10), 3600);
        if (!validPath(path)) throw new HttpError(400, "Chemin de fichier invalide.");
        const rows = await dataApi(
          token,
          // Pas de guillemets avec eq : PostgREST prend la valeur telle quelle.
          `objects?bucket_id=eq.${encodeURIComponent(bucket)}&name=eq.${encodeURIComponent(path)}&select=name&limit=1`,
          { schema: "storage" },
        );
        if (!rows || rows.length === 0) throw new HttpError(404, "Fichier introuvable ou accès refusé.");
        const filename = typeof download === "string" && download ? download : path.split("/").pop();
        const signedUrl = await getSignedUrl(
          s3,
          new GetObjectCommand({
            Bucket: bucket,
            Key: path,
            ...(download ? { ResponseContentDisposition: `attachment; filename*=UTF-8''${encodeURIComponent(filename)}` } : {}),
          }),
          { expiresIn },
        );
        return json({ signedUrl });
      }

      throw new HttpError(400, "Action inconnue.");
    } catch (error) {
      return handleError(error);
    }
  },
};
