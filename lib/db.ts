import { neon } from "@neondatabase/serverless";

/**
 * Cliente NeonDB. Lee SOLO process.env.DATABASE_URL.
 * Si no hay DATABASE_URL, la app usa datos de ejemplo (lib/data.ts)
 * para el catálogo y desactiva las escrituras (POS / admin).
 */
export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return neon(url);
}

export function isDbConfigured() {
  return Boolean(process.env.DATABASE_URL);
}
