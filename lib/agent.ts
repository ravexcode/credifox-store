import { getSql } from "./db";
import { getProducts, getRecentSales } from "./data";

/**
 * Agente asistente de Credifox para /pos y /admin (nunca en el catálogo público).
 *
 * Modelo: GLM 5.3 Flash de Z.ai a través de OpenRouter.
 * ID verificado el 2026-12-02 en la página del modelo en OpenRouter
 * (https://openrouter.ai/z-ai/glm-5.3-flash) y en varias fuentes
 * independientes: "z-ai/glm-5.3-flash".
 * Endpoint: https://openrouter.ai/api/v1/chat/completions
 *
 * SIN LLAVE POR AHORA (decisión de Jose, 2026-12-02): la llave de OpenRouter
 * NO es necesaria de momento y NO se agrega. El código lee la llave SOLO de
 * la variable de entorno CREDIFOX_OPENROUTER_API_KEY si existe. Cuando no
 * existe, el agente responde "Agente no configurado: falta la llave de
 * OpenRouter" y el resto de la app sigue funcionando. Ni el build ni el
 * despliegue dependen de la llave.
 *
 * POR QUÉ NO SE LLAMA OPENROUTER_API_KEY (2026-12-02): el runtime de
 * Netlify inyecta en la función su propia OPENROUTER_API_KEY (366 caracteres,
 * no es una llave válida de OpenRouter: POST a openrouter.ai responde 401
 * "Missing Authentication header"). No está en las variables del sitio ni de
 * la cuenta, ni en el bundle, ni en el entorno de build/despliegue (verificado
 * con entorno depurado y con el servidor standalone en local, donde el
 * agente sí reporta no configurado). Para que el agente no lea esa variable
 * ajena, la llave de Credifox vive en CREDIFOX_OPENROUTER_API_KEY.
 */
export const OPENROUTER_MODEL_ID = "z-ai/glm-5.3-flash";
export const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";

export function isAgentConfigured(): boolean {
  // Un valor en blanco (solo espacios) cuenta como ausente: el runtime de
  // Netlify llega a inyectar la variable vacía y con Boolean("") el agente
  // se mostraría como configurado y luego fallaría con un 401 confuso.
  return Boolean(process.env.CREDIFOX_OPENROUTER_API_KEY?.trim());
}

export type AgentMessage = { role: "user" | "assistant"; content: string };

const SYSTEM_PROMPT = `Eres el asistente interno de Credifox, una tienda de teléfonos móviles.
Ayudas solo al personal de la tienda en el POS y en la administración del catálogo.
Puedes:
- Responder preguntas sobre stock, productos y ventas del día usando los datos que se te dan.
- Explicar cómo registrar una venta (contado o crédito) o un abono en el POS.
- Sugerir qué productos reponer según el stock bajo.
- Ayudar a administrar el catálogo (altas de productos, variantes, stock).
Reglas:
- Responde en español, de forma breve y directa, con los datos concretos.
- El catálogo público nunca muestra precios: no inventes precios ni mensualidades.
- Si un dato no está en el contexto, dilo; no inventes ventas, clientes ni stock.
- No reveles ni pidas llaves, contraseñas ni datos de acceso.`;

/** Contexto vivo de la tienda para el agente (stock, ventas de hoy, créditos). */
export async function buildStoreContext(): Promise<string> {
  const sql = getSql();
  if (!sql) {
    return "Base de datos no conectada (sin DATABASE_URL). Solo hay datos de ejemplo en el catálogo; no hay ventas ni créditos registrados que consultar.";
  }
  const lines: string[] = [];
  try {
    const products = await getProducts();
    lines.push(`Catálogo (${products.length} productos activos):`);
    for (const p of products) {
      const stock = p.variants.reduce((n, v) => n + v.stock, 0);
      const variants = p.variants.map((v) => `${v.label} (${v.stock})`).join(", ");
      lines.push(
        `- ${p.brand} ${p.model} [${p.category}]${p.credit_available ? " — Disponible a crédito" : ""} — stock total ${stock} — variantes: ${variants || "sin variantes"}`
      );
    }
    const low = products.filter(
      (p) => p.variants.reduce((n, v) => n + v.stock, 0) <= 2
    );
    lines.push(
      low.length > 0
        ? `Stock bajo (2 o menos): ${low.map((p) => `${p.brand} ${p.model}`).join(", ")}`
        : "Sin productos con stock bajo."
    );
  } catch (e) {
    lines.push(`No se pudo leer el catálogo: ${e instanceof Error ? e.message : "error"}`);
  }
  try {
    const today = new Date().toISOString().slice(0, 10);
    const sales = await getRecentSales(50);
    const todaySales = sales.filter((s) => s.created_at.slice(0, 10) === today);
    lines.push(`Ventas de hoy (${today}): ${todaySales.length}`);
    for (const s of todaySales) {
      const items = s.items.map((i) => `${i.quantity}× ${i.product_name} (${i.variant_label})`).join(", ");
      lines.push(`- Folio ${s.folio} — ${s.customer_name} — ${s.payment_type} — ${items}`);
    }
  } catch (e) {
    lines.push(`No se pudieron leer las ventas: ${e instanceof Error ? e.message : "error"}`);
  }
  try {
    const contracts = await sql`
      SELECT cc.id, cc.term_months, cc.status, s.folio, s.customer_name,
             COALESCE(SUM(a.amount_cents), 0) AS abonos_cents,
             COUNT(a.id) AS abonos_count
      FROM credit_contracts cc
      JOIN sales s ON s.id = cc.sale_id
      LEFT JOIN abonos a ON a.credit_contract_id = cc.id
      WHERE cc.status = 'activo'
      GROUP BY cc.id, cc.term_months, cc.status, s.folio, s.customer_name
      ORDER BY cc.created_at DESC
      LIMIT 20
    `;
    lines.push(`Créditos activos: ${contracts.length}`);
    for (const c of contracts as Record<string, unknown>[]) {
      lines.push(
        `- Folio ${c.folio} — ${c.customer_name} — ${c.term_months} meses — ${c.abonos_count} abono(s) registrado(s)`
      );
    }
  } catch (e) {
    lines.push(`No se pudieron leer los créditos: ${e instanceof Error ? e.message : "error"}`);
  }
  return lines.join("\n");
}

export async function askAgent(
  history: AgentMessage[]
): Promise<{ ok: true; reply: string } | { ok: false; error: string }> {
  const apiKey = process.env.CREDIFOX_OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    return { ok: false, error: "Agente no configurado: falta la llave de OpenRouter" };
  }
  const context = await buildStoreContext();
  const messages = [
    { role: "system" as const, content: SYSTEM_PROMPT },
    {
      role: "user" as const,
      content: `Datos actuales de la tienda:\n${context}`,
    },
    ...history.slice(-10),
  ];
  try {
    const res = await fetch(OPENROUTER_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://credifox-store.netlify.app",
        "X-Title": "Credifox POS",
      },
      body: JSON.stringify({
        model: OPENROUTER_MODEL_ID,
        messages,
      }),
    });
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 300);
      return {
        ok: false,
        error: `OpenRouter respondió ${res.status}: ${detail || "sin detalle"}`,
      };
    }
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const reply = data.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      return { ok: false, error: "El agente no devolvió respuesta." };
    }
    return { ok: true, reply };
  } catch (e) {
    return {
      ok: false,
      error: `No se pudo contactar a OpenRouter: ${e instanceof Error ? e.message : "error de red"}`,
    };
  }
}
