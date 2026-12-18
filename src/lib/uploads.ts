import "server-only";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { del, put } from "@vercel/blob";

export const UPLOADS_DIR = path.resolve(/*turbopackIgnore: true*/ process.env.UPLOADS_DIR || "./storage/uploads");
const MAX_BYTES = 2 * 1024 * 1024;

/** Detecta el formato real por los primeros bytes (no confiamos en la extensión). */
function sniff(buf: Buffer): "png" | "jpg" | "webp" | null {
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.length > 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

export class UploadError extends Error {}

/**
 * Dónde se guardan las imágenes: en Vercel Blob si el proyecto tiene un store conectado
 * (en Vercel el disco no se conserva entre pedidos); si no, en la carpeta UPLOADS_DIR.
 */
const blobStorageOn = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
const TYPES = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" } as const;

/** Guarda una imagen subida y devuelve su ruta relativa (ej. "logos/12-ab12cd.png"). */
export async function saveImage(file: File, folder: string, prefix: string) {
  if (file.size > MAX_BYTES) throw new UploadError("La imagen pesa más de 2 MB.");
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = sniff(buf);
  if (!ext) throw new UploadError("Subí una imagen PNG, JPG o WEBP.");
  const rel = `${folder}/${prefix}-${randomBytes(6).toString("hex")}.${ext}`;
  if (blobStorageOn()) {
    // Se guarda la URL completa: logoUrl() la devuelve tal cual.
    const blob = await put(rel, buf, { access: "public", contentType: TYPES[ext], cacheControlMaxAge: 31_536_000 });
    return blob.url;
  }
  await mkdir(path.join(/*turbopackIgnore: true*/ UPLOADS_DIR, folder), { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ UPLOADS_DIR, rel), buf);
  return rel;
}

export async function deleteUpload(rel: string | null | undefined) {
  if (!rel) return;
  if (/^https?:\/\//.test(rel)) {
    if (blobStorageOn()) await del(rel).catch(() => {});
    return;
  }
  const full = path.resolve(/*turbopackIgnore: true*/ UPLOADS_DIR, rel);
  if (!full.startsWith(UPLOADS_DIR + path.sep)) return;
  await unlink(full).catch(() => {});
}
