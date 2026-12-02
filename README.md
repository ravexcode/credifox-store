# Credifox — Catálogo + POS

App completa en **Next.js (App Router + TypeScript + Tailwind)** con base de datos en **NeonDB (PostgreSQL)**.

- **Catálogo público (`/`)**: lista y ficha de productos con búsqueda y filtro por marca y por disponibilidad a crédito. **Solo catálogo: no hay carrito, checkout ni pagos en línea, y no se muestra ningún precio en ningún lugar de la app.** Los precios solo se dan en tienda. Para crédito solo se indica `Disponible a crédito`, sin monto ni mensualidad.
- **POS interno (`/pos`)**: herramienta de mostrador para registrar ventas en tienda (contado o crédito), con folio, descuento automático de stock y registro de abonos. No es una compra del cliente en la app.
- **Admin (`/admin`)**: alta y baja de productos, variantes/IMEI y movimientos de inventario. El stock nunca se edita directo: solo cambia vía movimientos o ventas.

## Marca

Blanco `#FFFFFF`, naranja principal `#F95D00`, tinta `#1A1A1E`. Lema: «Crédito claro. Teléfono nuevo hoy.» Logo aprobado en `public/credifox-logo.png`.

## Requisitos

- Node.js 20+ y npm
- Una cadena `DATABASE_URL` de Neon (proyecto `credifox`, PostgreSQL 18, región aws-us-east-1)

## Correr en localhost

```bash
npm install
cp .env.example .env.local   # llena DATABASE_URL con tu cadena de Neon
psql "$DATABASE_URL" -f db/schema.sql   # crea las tablas (una sola vez)
npm run dev                  # http://localhost:3000
npm run build                # verificación de build
```

Sin `DATABASE_URL`, el catálogo corre con **datos de ejemplo claramente marcados** y el POS/Admin muestran que la base de datos no está conectada (las escrituras no se inventan).

## Exponer en pruebas con cloudflared (temporal, nunca la dirección pública)

```bash
npm run dev
cloudflared tunnel --url http://localhost:3000
```

La URL temporal que da cloudflared sirve solo para revisar en un celular o compartir una revisión. Nunca se anuncia como la dirección pública.

## Publicar en Netlify

1. Conecta el repositorio a Netlify.
2. Build command: `npm run build` · Publish directory: `.next` (con el plugin oficial de Next.js para Netlify).
3. Variable de entorno en Netlify: `DATABASE_URL` (la de producción de Neon).
4. El dominio público es el de Netlify (propio o subdominio asignado).

## Estructura

```
app/
  page.tsx            Catálogo público
  producto/[id]/      Ficha de producto
  pos/                POS interno
  admin/              Admin de catálogo e inventario
components/           ProductCard, CatalogClient, PosForm
lib/
  db.ts               Cliente Neon (solo process.env.DATABASE_URL)
  data.ts             Lecturas + datos de ejemplo
  actions.ts          Server actions: ventas, abonos, productos, stock
  types.ts
db/schema.sql         Tablas: products, variants, customers, sales,
                      sale_items, credit_contracts, abonos,
                      inventory_movements
```

## Estado actual (2026-12-02)

La app está construida y verificada en localhost, pero **la conexión a NeonDB no pudo verificarse**: el listado de proyectos de Neon devolvió una lista vacía y el proyecto `credifox` (`autumn-field-35609499`) devolvió 404, aunque el 2026-12-01 sí aparecía. Pendiente: que Jose revise si la clave de Neon sigue vigente o si el proyecto cambió de cuenta, y luego configurar `DATABASE_URL` y aplicar `db/schema.sql`.
