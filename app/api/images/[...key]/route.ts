import { getProductImage } from "@/lib/blobs";

export const instant = false;

// Sirve las imágenes del bucket Netlify Blobs (store "credifox-images").
// Solo se permiten claves bajo products/ con caracteres seguros.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string[] }> }
) {
  const { key } = await params;
  const joined = key.join("/");
  if (!/^products\/[A-Za-z0-9._-]+\.[A-Za-z0-9]+$/.test(joined)) {
    return new Response("Not found", { status: 404 });
  }
  const image = await getProductImage(joined);
  if (!image) {
    return new Response("Not found", { status: 404 });
  }
  return new Response(image.data, {
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
