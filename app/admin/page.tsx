import { getProducts } from "@/lib/data";
import { isDbConfigured } from "@/lib/db";
import { saveProduct, deleteProduct, addVariant, addStock } from "@/lib/actions";
import AgentPanel from "@/components/AgentPanel";

export const instant = false;

// Los formularios del admin usan envoltorios void: las actions de lib
// devuelven { ok, error }, y el atributo action de <form> exige void.
async function saveProductAction(formData: FormData) {
  "use server";
  await saveProduct(formData);
}
async function deleteProductAction(formData: FormData) {
  "use server";
  await deleteProduct(formData);
}
async function addVariantAction(formData: FormData) {
  "use server";
  await addVariant(formData);
}
async function addStockAction(formData: FormData) {
  "use server";
  await addStock(formData);
}

export default async function AdminPage() {
  const products = await getProducts();
  const dbConfigured = isDbConfigured();
  return (
    <div>
      <h1 className="text-3xl font-bold">Admin — Catálogo e inventario</h1>
      <p className="mt-2 text-sm text-ink-500">
        Aquí se administra el catálogo. El catálogo no muestra precios: no hay
        campo de precio en ningún formulario. El stock nunca se edita directo,
        solo se mueve con entradas de inventario o con las ventas del POS.
      </p>
      {!dbConfigured && (
        <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Modo de ejemplo: NeonDB no está conectada (DATABASE_URL sin configurar).
          Los cambios del admin necesitan la base de datos.
        </p>
      )}

      <section className="mt-8">
        <h2 className="text-xl font-bold">Nuevo producto</h2>
        <form action={saveProductAction} encType="multipart/form-data" className="mt-4 grid gap-3 rounded-2xl border border-line p-5 sm:grid-cols-2">
          <label className="block text-sm font-medium">
            Nombre
            <input name="name" required placeholder="Samsung Galaxy A55 5G" className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2" />
          </label>
          <label className="block text-sm font-medium">
            Marca
            <input name="brand" required placeholder="Samsung" className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2" />
          </label>
          <label className="block text-sm font-medium">
            Modelo
            <input name="model" required placeholder="Galaxy A55 5G" className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2" />
          </label>
          <label className="block text-sm font-medium">
            Categoría
            <select name="category" className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2">
              <option value="telefono">Teléfono</option>
              <option value="mica">Mica</option>
              <option value="protector">Protector</option>
              <option value="accesorio">Accesorio</option>
            </select>
          </label>
          <label className="block text-sm font-medium sm:col-span-2">
            Descripción
            <textarea name="description" rows={2} className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2" />
          </label>
          <label className="block text-sm font-medium">
            URL de imagen (opcional)
            <input name="image_url" placeholder="https://…" className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2" />
          </label>
          <label className="block text-sm font-medium">
            O sube una imagen al bucket
            <input type="file" name="image_file" accept="image/*" className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm" />
            <span className="mt-1 block text-xs font-normal text-ink-500">
              JPG, PNG, WebP, GIF o AVIF, máximo 5 MB. Si subes un archivo, se usa en lugar de la URL.
            </span>
          </label>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" name="credit_available" className="h-4 w-4 accent-credifox-600" />
            Disponible a crédito
          </label>
          <button type="submit" className="rounded-lg bg-credifox-500 px-4 py-2.5 font-semibold text-white hover:bg-credifox-600 sm:col-span-2">
            Guardar producto
          </button>
        </form>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-bold">Productos</h2>
        <ul className="mt-4 space-y-4">
          {products.map((p) => (
            <li key={p.id} className="rounded-2xl border border-line p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  {p.image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image_url} alt={p.name} className="h-14 w-14 rounded-lg border border-line object-cover" />
                  )}
                  <div>
                    <p className="font-bold">{p.brand} {p.model}</p>
                    <p className="text-sm text-ink-500">{p.name} · {p.category}{p.credit_available ? " · Disponible a crédito" : ""}</p>
                  </div>
                </div>
                <form action={deleteProductAction}>
                  <input type="hidden" name="id" value={p.id} />
                  <button type="submit" className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50">
                    Desactivar
                  </button>
                </form>
              </div>
              <div className="mt-3">
                <p className="text-sm font-semibold">Variantes y stock</p>
                <ul className="mt-2 space-y-1 text-sm">
                  {p.variants.length === 0 && <li className="text-ink-500">Sin variantes todavía.</li>}
                  {p.variants.map((v) => (
                    <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-credifox-50 px-3 py-2">
                      <span>{v.label}{v.imei ? ` · IMEI ${v.imei}` : ""} — {v.stock} en stock</span>
                      <form action={addStockAction} className="flex items-center gap-2">
                        <input type="hidden" name="variant_id" value={v.id} />
                        <input name="quantity" type="number" defaultValue={1} className="w-20 rounded-lg border border-line bg-white px-2 py-1" />
                        <input name="reason" placeholder="Motivo" className="w-36 rounded-lg border border-line bg-white px-2 py-1" />
                        <button type="submit" className="rounded-lg bg-ink-900 px-3 py-1.5 text-xs font-semibold text-white">Mover stock</button>
                      </form>
                    </li>
                  ))}
                </ul>
                <form action={addVariantAction} className="mt-3 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="product_id" value={p.id} />
                  <label className="text-sm font-medium">
                    Nueva variante
                    <input name="label" required placeholder="128 GB / Negro" className="mt-1 w-44 rounded-lg border border-line bg-white px-3 py-2" />
                  </label>
                  <label className="text-sm font-medium">
                    IMEI (solo teléfonos)
                    <input name="imei" placeholder="Opcional" className="mt-1 w-40 rounded-lg border border-line bg-white px-3 py-2" />
                  </label>
                  <label className="text-sm font-medium">
                    Stock inicial
                    <input name="stock" type="number" min={0} defaultValue={0} className="mt-1 w-24 rounded-lg border border-line bg-white px-3 py-2" />
                  </label>
                  <button type="submit" className="rounded-lg bg-credifox-500 px-3 py-2 text-sm font-semibold text-white hover:bg-credifox-600">
                    Agregar variante
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <AgentPanel />
    </div>
  );
}
