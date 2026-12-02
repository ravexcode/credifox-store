import { getProducts, getRecentSales } from "@/lib/data";
import { isDbConfigured } from "@/lib/db";
import PosForm from "@/components/PosForm";

export const instant = false;

export default async function PosPage() {
  const products = await getProducts();
  const sales = await getRecentSales();
  const dbConfigured = isDbConfigured();
  return (
    <div>
      <h1 className="text-3xl font-bold">POS — Ventas en tienda</h1>
      <p className="mt-2 text-sm text-ink-500">
        Herramienta interna de mostrador. No es una compra del cliente en la app:
        la venta se registra aquí y el stock se descuenta automáticamente.
      </p>
      <div className="mt-6">
        <PosForm products={products} sales={sales} dbConfigured={dbConfigured} />
      </div>
    </div>
  );
}
