import { askAgent, isAgentConfigured, type AgentMessage } from "@/lib/agent";

export const instant = false;

// GET: estado del agente (configurado o no). Nunca expone la llave.
export async function GET() {
  return Response.json({ configured: isAgentConfigured() });
}

// POST: una pregunta al agente. Sin llave responde el mensaje de
// "no configurado" en vez de fallar.
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { ok: false, error: "Cuerpo inválido: se esperaba JSON." },
      { status: 400 }
    );
  }
  const messages = (body as { messages?: unknown }).messages;
  if (!Array.isArray(messages) || messages.length === 0) {
    return Response.json(
      { ok: false, error: "Falta el historial de mensajes." },
      { status: 400 }
    );
  }
  const history: AgentMessage[] = messages
    .filter(
      (m): m is AgentMessage =>
        typeof m === "object" &&
        m !== null &&
        ((m as AgentMessage).role === "user" ||
          (m as AgentMessage).role === "assistant") &&
        typeof (m as AgentMessage).content === "string"
    )
    .slice(-10);
  if (history.length === 0) {
    return Response.json(
      { ok: false, error: "No hay mensajes válidos." },
      { status: 400 }
    );
  }
  const result = await askAgent(history);
  return Response.json(result);
}
