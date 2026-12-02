import { getProducts, isSampleData } from "@/lib/data";
import { isDbConfigured } from "@/lib/db";
import CatalogClient from "@/components/CatalogClient";

export const instant = false;

export default async function Home() {
  const products = await getProducts();
  const sample = isSampleData(products);
  return (
    <div>
      <section className="mb-8">
        <h1 className="text-3xl font-bold">Catálogo Credifox</h1>
        <p className="mt-2 text-lg text-ink-700">Crédito claro. Teléfono nuevo hoy.</p>
        <p className="mt-1 text-sm text-ink-500">
          Explora los teléfonos, micas y protectores disponibles. Los precios se dan
          únicamente en tienda — este catálogo no vende en línea.
        </p>
        {!isDbConfigured() && (
          <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Modo de ejemplo: la base de datos NeonDB aún no está conectada
            (DATABASE_URL sin configurar). Los productos que ves son datos de muestra,
            no el catálogo real.
          </p>
        )}
        {sample && isDbConfigured() && (
          <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Datos de muestra: el catálogo real aún no está cargado.
          </p>
        )}
      </section>
      <CatalogClient products={products} />
    </div>
  );
}
