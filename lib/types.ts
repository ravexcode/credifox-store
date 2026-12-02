export type Product = {
  id: string;
  name: string;
  brand: string;
  model: string;
  category: "telefono" | "mica" | "protector" | "accesorio";
  description: string;
  specs: Record<string, string>;
  image_url: string | null;
  credit_available: boolean;
  active: boolean;
  /** true = datos de ejemplo (seed), no catálogo real todavía. */
  is_sample: boolean;
  variants: Variant[];
};

export type Variant = {
  id: string;
  product_id: string;
  label: string;
  imei: string | null;
  stock: number;
};

export type Sale = {
  id: string;
  folio: string;
  customer_name: string;
  payment_type: "contado" | "credito";
  status: string;
  created_at: string;
  items: { variant_label: string; product_name: string; quantity: number }[];
};
