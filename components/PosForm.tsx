"use client";

import { useActionState, useState } from "react";
import { registerSale } from "@/lib/actions";
import type { Product, Sale } from "@/lib/types";

export default function PosForm({
  products,
  sales,
  dbConfigured,
}: {
  products: Product[];
  sales: Sale[];
  dbConfigured: boolean;
}) {
  const [state, formAction] = useActionState(
    async (_prev: { ok: boolean; error?: string; folio?: string } | null, formData: FormData) =>
      registerSale(formData),
    null
  );
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id ?? "");
  const selected = products.find((p) => p.id === selectedProductId);
  const variants = selected?.variants.filter((v) => v.stock > 0) ?? [];

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section>
        <h2 className="text-xl font-bold">Registrar venta</h2>
        {!dbConfigured ? (
          <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            El POS necesita NeonDB. Configura DATABASE_URL para registrar ventas:
            sin base de datos no se puede descontar stock ni generar folios.
          </p>
        ) : (
          <form action={formAction} className="mt-4 space-y-4 rounded-2xl border border-line p-5">
            <label className="block text-sm font-medium">
              Producto
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.brand} {p.model}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Variante
              <select name="variant_id" required className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2">
                {variants.length === 0 && <option value="">Sin stock disponible</option>}
                {variants.map((v) => (
                  <option key={v.id} value={v.id}>{v.label} — {v.stock} en stock</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Cliente
              <input name="customer_name" required placeholder="Nombre del cliente" className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-medium">
                Cantidad
                <input name="quantity" type="number" min={1} defaultValue={1} className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2" />
              </label>
              <label className="block text-sm font-medium">
                Tipo de pago
                <select name="payment_type" className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2">
                  <option value="contado">Contado</option>
                  <option value="credito">Crédito</option>
                </select>
              </label>
            </div>
            <label className="block text-sm font-medium">
              Plazo (solo si es a crédito, en meses)
              <input name="term_months" type="number" min={1} defaultValue={12} className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2" />
            </label>
            <button
              type="submit"
              className="w-full rounded-lg bg-credifox-500 px-4 py-2.5 font-semibold text-white hover:bg-credifox-600"
            >
              Registrar venta
            </button>
            {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
            {state?.ok && (
              <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                Venta registrada. Folio: {state.folio}
              </p>
            )}
            <p className="text-xs text-ink-500">
              La venta descuenta el stock automáticamente y genera un folio.
              Los montos y mensualidades se acuerdan solo en tienda.
            </p>
          </form>
        )}
      </section>

      <section>
        <h2 className="text-xl font-bold">Ventas recientes</h2>
        {sales.length === 0 ? (
          <p className="mt-4 text-sm text-ink-500">
            Aún no hay ventas registradas{dbConfigured ? "." : " (se necesita NeonDB)."}
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {sales.map((s) => (
              <li key={s.id} className="rounded-xl border border-line p-4 text-sm">
                <div className="flex justify-between font-semibold">
                  <span>{s.folio}</span>
                  <span className={s.payment_type === "credito" ? "text-credifox-700" : "text-ink-700"}>
                    {s.payment_type === "credito" ? "Crédito" : "Contado"}
                  </span>
                </div>
                <p className="mt-1 text-ink-500">{s.customer_name}</p>
                <ul className="mt-1 list-disc pl-5 text-ink-700">
                  {s.items.map((it, i) => (
                    <li key={i}>{it.product_name} — {it.variant_label} × {it.quantity}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-6 rounded-xl bg-credifox-50 px-4 py-3 text-sm">
          <p className="font-semibold text-credifox-700">Corte de caja</p>
          <p className="mt-1 text-ink-700">
            El corte de caja del día se hace con las ventas registradas aquí.
            Los montos se revisan en tienda; el catálogo público nunca muestra precios.
          </p>
        </div>
      </section>
    </div>
  );
}
