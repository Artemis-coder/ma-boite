// Copie les fichiers exportés de Supabase Storage (migration-dump/storage)
// vers Neon Object Storage et enregistre leurs métadonnées dans storage.objects.
// Usage : node --env-file=.env.local scripts/migrate-storage.mjs
import { readFileSync } from "node:fs";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import pg from "pg";

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  endpoint: process.env.AWS_ENDPOINT_URL_S3,
  credentials: { accessKeyId: process.env.AWS_ACCESS_KEY_ID, secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY },
  forcePathStyle: true,
});
const db = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED });
await db.connect();
const manifest = JSON.parse(readFileSync("migration-dump/storage_manifest.json", "utf8"));
for (const f of manifest) {
  const body = readFileSync(`migration-dump/storage/${f.bucket}/${f.path}`);
  await s3.send(new PutObjectCommand({ Bucket: f.bucket, Key: f.path, Body: body, ContentType: f.mimetype || "application/octet-stream" }));
  await db.query(
    `insert into storage.objects (bucket_id, name, owner, metadata) values ($1, $2, null, $3)
     on conflict (bucket_id, name) do update set metadata = excluded.metadata, updated_at = now()`,
    [f.bucket, f.path, { mimetype: f.mimetype, size: f.size }],
  );
  console.log("ok", f.bucket, f.path, f.size);
}
await db.end();
