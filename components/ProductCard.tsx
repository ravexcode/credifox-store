import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/types";

export function CreditBadge() {
  return (
    <span className="inline-flex items-center rounded-full bg-credifox-100 px-2.5 py-1 text-xs font-semibold text-credifox-700">
      Disponible a crédito
    </span>
  );
}

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const stock = product.variants.reduce((n, v) => n + v.stock, 0);
  return (
    <Link
      href={`/producto/${product.id}`}
      className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition hover:border-credifox-400 hover:shadow-md"
    >
      {product.image_url ? (
        <Image
          src={product.image_url}
          alt={product.name}
          width={640}
          height={384}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          priority={priority}
          className="h-48 w-full object-cover"
        />
      ) : (
        <div className="flex h-48 items-center justify-center bg-credifox-50 text-6xl">📱</div>
      )}
      <div className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">{product.brand}</p>
          <h3 className="mt-1 text-lg font-bold leading-tight">{product.name}</h3>
        </div>
        {product.credit_available && <CreditBadge />}
        {product.is_sample && (
          <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
            Datos de ejemplo
          </span>
        )}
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
      </div>
    </Link>
  );
}
