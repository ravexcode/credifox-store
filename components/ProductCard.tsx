import Link from "next/link";
import type { Product } from "@/lib/types";

export function CreditBadge() {
  return (
    <span className="inline-flex items-center rounded-full bg-credifox-100 px-2.5 py-1 text-xs font-semibold text-credifox-700">
      Disponible a crédito
    </span>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const stock = product.variants.reduce((n, v) => n + v.stock, 0);
  return (
    <Link
      href={`/producto/${product.id}`}
      className="flex flex-col rounded-2xl border border-line bg-white p-5 shadow-sm transition hover:border-credifox-400 hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">{product.brand}</p>
          <h3 className="mt-1 text-lg font-bold leading-tight">{product.name}</h3>
        </div>
        {product.credit_available && <CreditBadge />}
      </div>
      <p className="mt-2 line-clamp-2 text-sm text-ink-500">{product.description}</p>
      <div className="mt-4 flex items-center justify-between text-sm">
        <span className={stock > 0 ? "font-medium text-emerald-700" : "font-medium text-red-700"}>
          {stock > 0 ? `Disponible (${stock} en tienda)` : "Agotado"}
        </span>
        <span className="font-semibold text-credifox-600">Ver ficha →</span>
      </div>
      <p className="mt-3 border-t border-line pt-3 text-xs text-ink-500">
        Precios solo en tienda
      </p>
    </Link>
  );
}
