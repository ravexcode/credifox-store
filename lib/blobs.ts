import { getStore } from "@netlify/blobs";

/**
 * Bucket de imágenes de Credifox (Netlify Blobs, store "credifox-images").
 *
 * - En el sitio desplegado en Netlify el contexto del store lo inyecta la
 *   plataforma (NETLIFY_BLOBS_CONTEXT) y no hace falta configurar nada.
 * - En desarrollo local hace falta NETLIFY_SITE_ID y NETLIFY_AUTH_TOKEN
 *   (token personal de Netlify) para acceder al mismo store.
 *
 * Las imágenes se sirven por la ruta /api/images/<clave> (ver
 * app/api/images/[...key]/route.ts). El campo image_url del producto
 * guarda esa ruta o una URL externa pegada en el admin.
 */

export const IMAGE_STORE_NAME = "credifox-images";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

function getImageStore() {
  const siteID = process.env.NETLIFY_SITE_ID;
  const token = process.env.NETLIFY_AUTH_TOKEN;
  if (siteID && token) {
    return getStore({ name: IMAGE_STORE_NAME, siteID, token });
  }
  return getStore(IMAGE_STORE_NAME);
}

function extensionFor(contentType: string): string {
  const map: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/avif": "avif",
  };
  return map[contentType] ?? "bin";
}

/** Sube un archivo de imagen al bucket y devuelve su ruta pública (/api/images/...). */
export async function uploadProductImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("El archivo debe ser una imagen (JPG, PNG, WebP, GIF o AVIF).");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("La imagen no debe pesar más de 5 MB.");
  }
  const key = `products/${crypto.randomUUID()}.${extensionFor(file.type)}`;
  const store = getImageStore();
  await store.set(key, await file.arrayBuffer(), {
    metadata: { contentType: file.type },
  });
  return `/api/images/${key}`;
}

/** Lee una imagen del bucket. Devuelve null si no existe. */
export async function getProductImage(key: string): Promise<{
  data: ArrayBuffer;
  contentType: string;
} | null> {
  const store = getImageStore();
  try {
    const res = await store.getWithMetadata(key, { type: "arrayBuffer" });
    if (!res) return null;
    const contentType =
      (res.metadata as Record<string, string> | null)?.contentType ??
      "application/octet-stream";
    return { data: res.data, contentType };
  } catch {
    return null;
  }
}
