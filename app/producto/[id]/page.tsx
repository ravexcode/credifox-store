import Link from "next/link";
import { notFound } from "next/navigation";
import { getProduct } from "@/lib/data";
import { CreditBadge } from "@/components/ProductCard";

export const instant = false;

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();
  const stock = product.variants.reduce((n, v) => n + v.stock, 0);

  return (
    <div>
      <Link href="/" className="text-sm font-medium text-credifox-600">← Volver al catálogo</Link>
      <div className="mt-4 grid gap-8 md:grid-cols-2">
        <div className="flex items-center justify-center rounded-2xl border border-line bg-credifox-50 p-10">
          <div className="text-center">
            <p className="text-6xl">📱</p>
            <p className="mt-4 text-sm text-ink-500">{product.brand} {product.model}</p>
          </div>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">{product.brand}</p>
          <h1 className="mt-1 text-3xl font-bold">{product.name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {product.credit_available && <CreditBadge />}
            <span className={stock > 0 ? "text-sm font-medium text-emerald-700" : "text-sm font-medium text-red-700"}>
              {stock > 0 ? `Disponible (${stock} en tienda)` : "Agotado"}
            </span>
          </div>
          <p className="mt-4 text-ink-700">{product.description}</p>
          <h2 className="mt-6 font-semibold">Especificaciones</h2>
          <dl className="mt-2 divide-y divide-line rounded-xl border border-line">
            {Object.entries(product.specs).map(([k, v]) => (
              <div key={k} className="flex justify-between px-4 py-2 text-sm">
                <dt className="text-ink-500">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          <h2 className="mt-6 font-semibold">Variantes en tienda</h2>
          <ul className="mt-2 space-y-2">
            {product.variants.map((v) => (
              <li key={v.id} className="flex justify-between rounded-lg border border-line px-4 py-2 text-sm">
                <span>{v.label}{v.imei ? ` · IMEI ${v.imei}` : ""}</span>
                <span className="font-medium">{v.stock > 0 ? `${v.stock} disponibles` : "Agotado"}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 rounded-xl bg-credifox-50 px-4 py-3 text-sm">
            <p className="font-semibold text-credifox-700">Precios solo en tienda</p>
            <p className="mt-1 text-ink-700">
              Ven a la tienda y te decimos el precio y las opciones de crédito de este equipo.
              {product.credit_available ? " Este teléfono está disponible a crédito." : ""}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
