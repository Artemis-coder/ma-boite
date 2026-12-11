// Utilitaires partagés des fonctions serveur Vercel (/api).
// Les fichiers sous api/_lib ne sont pas exposés comme routes.
import { createRemoteJWKSet, jwtVerify } from "jose";
import { S3Client } from "@aws-sdk/client-s3";

const env = (name) => (process.env[name] || "").trim();

let jwks;
/**
 * Vérifie le JWT Neon Auth envoyé dans "Authorization: Bearer <jwt>".
 * Retourne { userId, token } ou lève une HttpError 401.
 */
export async function requireUser(request) {
  const header = request.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) throw new HttpError(401, "Authentification requise.");
  jwks ||= createRemoteJWKSet(new URL(env("NEON_AUTH_JWKS_URL")));
  try {
    const { payload } = await jwtVerify(token, jwks);
    if (!payload.sub || payload.role !== "authenticated") throw new Error("rôle invalide");
    return { userId: payload.sub, token };
  } catch {
    throw new HttpError(401, "Session invalide ou expirée.");
  }
}

let s3;
export function getS3() {
  s3 ||= new S3Client({
    region: env("AWS_REGION"),
    endpoint: env("AWS_ENDPOINT_URL_S3"),
    credentials: { accessKeyId: env("AWS_ACCESS_KEY_ID"), secretAccessKey: env("AWS_SECRET_ACCESS_KEY") },
    forcePathStyle: true,
  });
  return s3;
}

/**
 * Appel de la Neon Data API AVEC le jeton de l'utilisateur : les policies
 * RLS de la base s'appliquent exactement comme pour le navigateur.
 */
export async function dataApi(token, path, { method = "GET", body, schema = "public", prefer } = {}) {
  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (schema !== "public") {
    headers["Accept-Profile"] = schema;
    headers["Content-Profile"] = schema;
  }
  if (prefer) headers.Prefer = prefer;
  const res = await fetch(`${env("NEON_DATA_API_URL").replace(/\/$/, "")}/${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const err = new HttpError(res.status === 401 ? 401 : 403, data?.message || "Accès refusé.");
    err.details = data;
    throw err;
  }
  return data;
}

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function json(data, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function handleError(error) {
  const status = error instanceof HttpError ? error.status : 500;
  if (status === 500) console.error(error);
  return json({ error: status === 500 ? "Erreur inattendue." : error.message }, status);
}

/** Encode une valeur pour un filtre PostgREST (eq."...") */
export const pgrstQuote = (value) => `"${String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
