"use client";

import { useEffect, useState } from "react";

type Message = { role: "user" | "assistant"; content: string };

const NOT_CONFIGURED = "Agente no configurado: falta la llave de OpenRouter";

/**
 * Panel del agente asistente (POS y Admin). Solo vive en rutas internas;
 * nunca se muestra en el catálogo público.
 * Sin llave de OpenRouter muestra el aviso de "no configurado" y el resto
 * de la app sigue funcionando.
 */
export default function AgentPanel() {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/agent")
      .then((r) => r.json())
      .then((d: { configured?: boolean }) => setConfigured(Boolean(d.configured)))
      .catch(() => setConfigured(false));
  }, []);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const question = input.trim();
    if (!question || loading || configured === false) return;
    const next: Message[] = [...messages, { role: "user", content: question }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      const data = (await res.json()) as { ok?: boolean; reply?: string; error?: string };
      setMessages([
        ...next,
        {
          role: "assistant",
          content: data.ok ? (data.reply ?? "") : (data.error ?? NOT_CONFIGURED),
        },
      ]);
    } catch {
      setMessages([
        ...next,
        { role: "assistant", content: "No se pudo contactar al agente. Intenta de nuevo." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mt-10 rounded-2xl border border-line bg-white p-5">
      <h2 className="text-xl font-bold">Agente — Asistente de mostrador</h2>
      <p className="mt-1 text-sm text-ink-500">
        Pregunta por stock, ventas del día, créditos y abonos, o pide ayuda para
        registrar una venta o un abono. Responde con los datos reales de la tienda.
      </p>
      {configured === false && (
        <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {NOT_CONFIGURED}
        </p>
      )}
      {configured === true && (
        <>
          <div className="mt-4 max-h-72 space-y-3 overflow-y-auto rounded-xl bg-credifox-50 p-4">
            {messages.length === 0 && (
              <p className="text-sm text-ink-500">
                Ejemplos: “¿Qué productos tienen stock bajo?”, “¿Cuánto se vendió hoy?”,
                “¿Qué créditos siguen activos?”, “¿Cómo registro un abono?”
              </p>
            )}
            {messages.map((m, i) => (
              <div
                key={i}
                className={
                  m.role === "user"
                    ? "ml-8 rounded-xl bg-ink-900 px-3 py-2 text-sm text-white"
                    : "mr-8 whitespace-pre-wrap rounded-xl border border-line bg-white px-3 py-2 text-sm"
                }
              >
                {m.content}
              </div>
            ))}
            {loading && <p className="text-sm text-ink-500">El agente está pensando…</p>}
          </div>
          <form onSubmit={send} className="mt-3 flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pregunta al agente…"
              className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-credifox-500 px-4 py-2 text-sm font-semibold text-white hover:bg-credifox-600 disabled:opacity-50"
            >
              Preguntar
            </button>
          </form>
        </>
      )}
    </section>
  );
}
