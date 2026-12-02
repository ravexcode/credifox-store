"use server";

import { revalidatePath } from "next/cache";
import { getSql } from "./db";
import { uploadProductImage } from "./blobs";

/**
 * Server actions del POS y del admin. Escriben SOLO en NeonDB.
 * Sin DATABASE_URL devuelven un error claro: la app no inventa datos.
 */

function requireSql() {
  const sql = getSql();
  if (!sql) {
    throw new Error(
      "DATABASE_URL no configurada. Conecta NeonDB (proyecto credifox) para registrar ventas y administrar el catálogo."
    );
  }
  return sql;
}

export async function registerSale(formData: FormData) {
  const sql = requireSql();
  const variantId = String(formData.get("variant_id") ?? "");
  const customerName = String(formData.get("customer_name") ?? "").trim();
  const paymentType = String(formData.get("payment_type") ?? "contado");
  const quantity = Number(formData.get("quantity") ?? 1);
  if (!variantId || !customerName || quantity < 1) {
    return { ok: false, error: "Faltan datos: variante, cliente y cantidad." };
  }
  if (paymentType !== "contado" && paymentType !== "credito") {
    return { ok: false, error: "Tipo de pago inválido." };
  }

  const folio = `CX-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
  try {
    const stock = await sql`
      SELECT stock, product_id FROM variants WHERE id = ${variantId}
    `;
    if (stock.length === 0) return { ok: false, error: "Variante no encontrada." };
    if ((stock[0].stock as number) < quantity) {
      return { ok: false, error: "No hay stock suficiente para esta variante." };
    }
    const sale = await sql`
      INSERT INTO sales (folio, customer_name, payment_type)
      VALUES (${folio}, ${customerName}, ${paymentType})
      RETURNING id
    `;
    const saleId = sale[0].id as string;
    await sql`
      INSERT INTO sale_items (sale_id, variant_id, quantity)
      VALUES (${saleId}, ${variantId}, ${quantity})
    `;
    await sql`
      UPDATE variants SET stock = stock - ${quantity} WHERE id = ${variantId}
    `;
    await sql`
      INSERT INTO inventory_movements (variant_id, type, quantity, reason, sale_id)
      VALUES (${variantId}, 'venta', ${-quantity}, ${"Venta " + folio}, ${saleId})
    `;
    if (paymentType === "credito") {
      const termMonths = Number(formData.get("term_months") ?? 12);
      await sql`
        INSERT INTO credit_contracts (sale_id, term_months)
        VALUES (${saleId}, ${termMonths})
      `;
    }
    revalidatePath("/pos");
    revalidatePath("/");
    return { ok: true, folio };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Error al registrar la venta." };
  }
}

export async function recordAbono(formData: FormData) {
  const sql = requireSql();
  const contractId = String(formData.get("contract_id") ?? "");
  const amountCents = Number(formData.get("amount_cents") ?? 0);
  if (!contractId || amountCents <= 0) {
    return { ok: false, error: "Faltan datos: contrato y monto del abono." };
  }
  try {
    await sql`
      INSERT INTO abonos (credit_contract_id, amount_cents)
      VALUES (${contractId}, ${amountCents})
    `;
    revalidatePath("/pos");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Error al registrar el abono." };
  }
}

export async function saveProduct(formData: FormData) {
  const sql = requireSql();
  const id = String(formData.get("id") ?? "") || null;
  const name = String(formData.get("name") ?? "").trim();
  const brand = String(formData.get("brand") ?? "").trim();
  const model = String(formData.get("model") ?? "").trim();
  const category = String(formData.get("category") ?? "telefono");
  const description = String(formData.get("description") ?? "").trim();
  const creditAvailable = formData.get("credit_available") === "on";
  // Imagen: si se subió un archivo, va al bucket (Netlify Blobs) y esa es
  // la image_url. Si no, se usa la URL pegada en el campo de texto.
  let imageUrl = String(formData.get("image_url") ?? "").trim() || null;
  const imageFile = formData.get("image_file");
  if (imageFile instanceof File && imageFile.size > 0) {
    try {
      imageUrl = await uploadProductImage(imageFile);
    } catch (e) {
      return {
        ok: false,
        error:
          e instanceof Error
            ? e.message
            : "No se pudo subir la imagen al bucket.",
      };
    }
  }
  if (!name || !brand || !model) {
    return { ok: false, error: "Nombre, marca y modelo son obligatorios." };
  }
  try {
    if (id) {
      await sql`
        UPDATE products
        SET name = ${name}, brand = ${brand}, model = ${model}, category = ${category},
            description = ${description}, credit_available = ${creditAvailable},
            image_url = ${imageUrl}, updated_at = now()
        WHERE id = ${id}
      `;
    } else {
      await sql`
        INSERT INTO products (name, brand, model, category, description, credit_available, image_url)
        VALUES (${name}, ${brand}, ${model}, ${category}, ${description}, ${creditAvailable}, ${imageUrl})
      `;
    }
    revalidatePath("/admin");
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Error al guardar el producto." };
  }
}

export async function deleteProduct(formData: FormData) {
  const sql = requireSql();
  const id = String(formData.get("id") ?? "");
  if (!id) return { ok: false, error: "Falta el producto." };
  try {
    await sql`UPDATE products SET active = false WHERE id = ${id}`;
    revalidatePath("/admin");
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Error al desactivar el producto." };
  }
}

export async function addVariant(formData: FormData) {
  const sql = requireSql();
  const productId = String(formData.get("product_id") ?? "");
  const label = String(formData.get("label") ?? "").trim();
  const imei = String(formData.get("imei") ?? "").trim() || null;
  const stock = Number(formData.get("stock") ?? 0);
  if (!productId || !label) {
    return { ok: false, error: "Faltan datos: producto y etiqueta de la variante." };
  }
  try {
    const v = await sql`
      INSERT INTO variants (product_id, label, imei, stock)
      VALUES (${productId}, ${label}, ${imei}, ${stock})
      RETURNING id
    `;
    await sql`
      INSERT INTO inventory_movements (variant_id, type, quantity, reason)
      VALUES (${v[0].id as string}, 'entrada', ${stock}, 'Alta inicial de variante')
    `;
    revalidatePath("/admin");
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Error al agregar la variante." };
  }
}

export async function addStock(formData: FormData) {
  const sql = requireSql();
  const variantId = String(formData.get("variant_id") ?? "");
  const quantity = Number(formData.get("quantity") ?? 0);
  const reason = String(formData.get("reason") ?? "Entrada de inventario").trim();
  if (!variantId || quantity === 0) {
    return { ok: false, error: "Faltan datos: variante y cantidad." };
  }
  try {
    await sql`
      UPDATE variants SET stock = stock + ${quantity} WHERE id = ${variantId}
    `;
    await sql`
      INSERT INTO inventory_movements (variant_id, type, quantity, reason)
      VALUES (${variantId}, ${quantity > 0 ? "entrada" : "ajuste"}, ${quantity}, ${reason})
    `;
    revalidatePath("/admin");
    revalidatePath("/pos");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Error al registrar el movimiento." };
  }
}
