"use client";

import { useMemo, useState } from "react";
import type { Product } from "@/lib/types";
import { ProductCard } from "@/components/ProductCard";

export default function CatalogClient({ products }: { products: Product[] }) {
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState("todas");
  const [onlyCredit, setOnlyCredit] = useState(false);

  const brands = useMemo(
    () => [...new Set(products.map((p) => p.brand))].sort(),
    [products]
  );

  const filtered = products.filter((p) => {
    const q = query.trim().toLowerCase();
    if (q && !(p.name + " " + p.brand + " " + p.model).toLowerCase().includes(q)) return false;
    if (brand !== "todas" && p.brand !== brand) return false;
    if (onlyCredit && !p.credit_available) return false;
    return true;
  });

  return (
    <div>
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-credifox-50 p-4 sm:flex-row sm:items-end">
        <label className="flex-1 text-sm font-medium">
          Buscar
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Marca o modelo…"
            className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2"
          />
        </label>
        <label className="text-sm font-medium">
          Marca
          <select
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2"
          >
            <option value="todas">Todas</option>
            {brands.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={onlyCredit}
            onChange={(e) => setOnlyCredit(e.target.checked)}
            className="h-4 w-4 accent-credifox-600"
          />
          Solo disponible a crédito
        </label>
      </div>

      {filtered.length === 0 ? (
        <p className="mt-8 text-center text-ink-500">No encontramos productos con ese filtro.</p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p, i) => (
            <ProductCard key={p.id} product={p} priority={i === 0} />
          ))}
        </div>
      )}
    </div>
  );
}
