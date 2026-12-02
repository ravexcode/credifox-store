import { getSql } from "./db";
import type { Product, Sale } from "./types";

/**
 * Datos de ejemplo — SOLO para desarrollo local sin DATABASE_URL.
 * Están marcados como ejemplo en la UI. No son precios ni datos reales:
 * el catálogo NO muestra precios en ningún caso.
 */
export const SAMPLE_PRODUCTS: Product[] = [
  {
    id: "sample-1",
    name: "Samsung Galaxy A55 5G",
    brand: "Samsung",
    model: "Galaxy A55 5G",
    category: "telefono",
    description:
      "Teléfono Samsung con pantalla Super AMOLED, ideal para uso diario y redes sociales.",
    specs: { Pantalla: '6.6" Super AMOLED', Almacenamiento: "128 GB", RAM: "8 GB", "Cámara": "50 MP", Batería: "5,000 mAh" },
    image_url: null,
    credit_available: true,
    active: true,
    is_sample: true,
    variants: [
      { id: "sample-1-v1", product_id: "sample-1", label: "128 GB / Negro", imei: null, stock: 4 },
      { id: "sample-1-v2", product_id: "sample-1", label: "256 GB / Azul", imei: null, stock: 2 },
    ],
  },
  {
    id: "sample-2",
    name: "Motorola Moto G84 5G",
    brand: "Motorola",
    model: "Moto G84 5G",
    category: "telefono",
    description: "Teléfono Motorola con pantalla pOLED y sonido estéreo Dolby Atmos.",
    specs: { Pantalla: '6.5" pOLED', Almacenamiento: "256 GB", RAM: "12 GB", "Cámara": "50 MP", Batería: "5,000 mAh" },
    image_url: null,
    credit_available: true,
    active: true,
    is_sample: true,
    variants: [
      { id: "sample-2-v1", product_id: "sample-2", label: "256 GB / Azul", imei: null, stock: 3 },
    ],
  },
  {
    id: "sample-3",
    name: "Xiaomi Redmi Note 13",
    brand: "Xiaomi",
    model: "Redmi Note 13",
    category: "telefono",
    description: "Teléfono Xiaomi con pantalla AMOLED de 120 Hz y carga rápida.",
    specs: { Pantalla: '6.67" AMOLED 120 Hz', Almacenamiento: "256 GB", RAM: "8 GB", "Cámara": "108 MP", Batería: "5,000 mAh" },
    image_url: null,
    credit_available: false,
    active: true,
    is_sample: true,
    variants: [
      { id: "sample-3-v1", product_id: "sample-3", label: "256 GB / Negro", imei: null, stock: 5 },
    ],
  },
  {
    id: "sample-4",
    name: "Apple iPhone 13",
    brand: "Apple",
    model: "iPhone 13",
    category: "telefono",
    description: "iPhone con chip A15 Bionic y cámara dual de 12 MP.",
    specs: { Pantalla: '6.1" Super Retina XDR', Almacenamiento: "128 GB", RAM: "4 GB", "Cámara": "12 MP dual", Batería: "3,227 mAh" },
    image_url: null,
    credit_available: true,
    active: true,
    is_sample: true,
    variants: [
      { id: "sample-4-v1", product_id: "sample-4", label: "128 GB / Medianoche", imei: null, stock: 1 },
    ],
  },
  {
    id: "sample-5",
    name: "Mica de celular 9H",
    brand: "Credifox",
    model: "Mica 9H universal",
    category: "mica",
    description: "Mica templada 9H para proteger la pantalla de tu teléfono.",
    specs: { Material: "Vidrio templado", Dureza: "9H", Incluye: "Kit de instalación" },
    image_url: null,
    credit_available: false,
    active: true,
    is_sample: true,
    variants: [
      { id: "sample-5-v1", product_id: "sample-5", label: "9H / Genérica", imei: null, stock: 20 },
    ],
  },
  {
    id: "sample-6",
    name: "Honor X8b",
    brand: "Honor",
    model: "X8b",
    category: "telefono",
    description: "Teléfono Honor con pantalla AMOLED de 6.7 pulgadas y cámara de 108 MP.",
    specs: { Pantalla: '6.7" AMOLED', Almacenamiento: "128 GB", RAM: "8 GB", "Cámara": "108 MP", Batería: "4,500 mAh" },
    image_url: null,
    credit_available: true,
    active: true,
    is_sample: true,
    variants: [
      { id: "sample-6-v1", product_id: "sample-6", label: "128 GB / Verde", imei: null, stock: 2 },
    ],
  },
];

export function isSampleData(products: Product[]) {
  return products.length > 0 && products.every((p) => p.id.startsWith("sample-"));
}

export async function getProducts(): Promise<Product[]> {
  const sql = getSql();
  if (!sql) return SAMPLE_PRODUCTS;
  const rows = await sql`
    SELECT p.id, p.name, p.brand, p.model, p.category, p.description,
           p.specs, p.image_url, p.credit_available, p.active, p.is_sample,
           v.id AS variant_id, v.label AS variant_label, v.imei, v.stock
    FROM products p
    LEFT JOIN variants v ON v.product_id = p.id
    WHERE p.active = true
    ORDER BY p.name, v.label
  `;
  const map = new Map<string, Product>();
  for (const r of rows as Record<string, unknown>[]) {
    const id = r.id as string;
    if (!map.has(id)) {
      map.set(id, {
        id,
        name: r.name as string,
        brand: r.brand as string,
        model: r.model as string,
        category: r.category as Product["category"],
        description: r.description as string,
        specs: (r.specs as Record<string, string>) ?? {},
        image_url: (r.image_url as string | null) ?? null,
        credit_available: r.credit_available as boolean,
        active: r.active as boolean,
        is_sample: (r.is_sample as boolean) ?? false,
        variants: [],
      });
    }
    if (r.variant_id) {
      map.get(id)!.variants.push({
        id: r.variant_id as string,
        product_id: id,
        label: r.variant_label as string,
        imei: (r.imei as string | null) ?? null,
        stock: r.stock as number,
      });
    }
  }
  return [...map.values()];
}

export async function getProduct(id: string): Promise<Product | null> {
  const products = await getProducts();
  return products.find((p) => p.id === id) ?? null;
}

export async function getRecentSales(limit = 20): Promise<Sale[]> {
  const sql = getSql();
  if (!sql) return [];
  const rows = await sql`
    SELECT s.id, s.folio, s.customer_name, s.payment_type, s.status, s.created_at,
           si.quantity, v.label AS variant_label, p.name AS product_name
    FROM sales s
    LEFT JOIN sale_items si ON si.sale_id = s.id
    LEFT JOIN variants v ON v.id = si.variant_id
    LEFT JOIN products p ON p.id = v.product_id
    ORDER BY s.created_at DESC
    LIMIT ${limit * 5}
  `;
  const map = new Map<string, Sale>();
  for (const r of rows as Record<string, unknown>[]) {
    const id = r.id as string;
    if (!map.has(id)) {
      map.set(id, {
        id,
        folio: r.folio as string,
        customer_name: r.customer_name as string,
        payment_type: r.payment_type as Sale["payment_type"],
        status: r.status as string,
        created_at: new Date(r.created_at as string).toISOString(),
        items: [],
      });
    }
    if (r.variant_label) {
      map.get(id)!.items.push({
        variant_label: r.variant_label as string,
        product_name: (r.product_name as string) ?? "",
        quantity: r.quantity as number,
      });
    }
  }
  return [...map.values()].slice(0, limit);
}
