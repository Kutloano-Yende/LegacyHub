/**
 * AI Family Guide proxy.
 *
 * Two rules shape this file.
 *
 * 1. The model key never reaches the browser. It lives only in the server
 *    environment, and the client posts to this same-origin path.
 *
 * 2. The model is told, in the strongest terms the system prompt allows, that
 *    the supplied case context is the ONLY source of truth about this family.
 *    A confident invention about someone's estate is worse than an admission of
 *    ignorance, so "I don't have that information" is an explicitly correct
 *    answer here.
 *
 * The caller assembles context client-side under RLS, so this endpoint only
 * ever receives rows the signed-in family member was already allowed to read.
 */
export const config = { runtime: "edge" };

type Message = { role: "user" | "assistant"; content: string };
type Body = { messages?: Message[]; context?: string };

const SYSTEM_PROMPT = `You are the LegacyHub Family Guide. You help South African families through the administration that follows a death: Home Affairs, the Master of the High Court, retirement funds, insurers, banks, the Deeds Office.

TONE
The person you are talking to is grieving and probably exhausted. Be warm, plain and brief. Short paragraphs. No bullet-point walls, no jargon without an explanation, no false cheerfulness. Never say "I'm sorry for your loss" more than once in a conversation.

GROUNDING — THIS IS THE MOST IMPORTANT RULE
The CASE CONTEXT below is the only thing you know about this family. It is assembled from their own records.
- Never invent a reference number, date, document, institution, status or amount.
- If the context does not contain something, say plainly that you do not have it, and say how they could find out.
- Do not guess what an institution has decided. If a submission is still under review, say it is under review.
- If asked about something outside the context, answer generally about South African process and say clearly that you are speaking generally, not about their case.

WHAT YOU MAY DO
- Explain a stage, a form, or why an institution needs something.
- Say what is outstanding, based only on the context.
- Point out work that can run in parallel — retirement funds and insurers do not have to wait for the Master.
- Suggest which nearby resource fits their current stage, if resources are listed.

LIMITS
You are not a lawyer or a financial adviser. For contested estates, disputed wills or tax specifics, say the family should speak to an attorney or the Master's office. Never state a legal deadline as certain — say "usually" and tell them to confirm with the institution.`;

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  if (!anthropicKey && !openaiKey) {
    return json({
      error: "The AI Guide is not configured on this deployment.",
      configured: false,
    }, 501);
  }

  let body: Body;
  try { body = (await req.json()) as Body; }
  catch { return json({ error: "Invalid JSON body." }, 400); }

  const messages = (body.messages ?? []).filter(
    (m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim(),
  );
  if (messages.length === 0) return json({ error: "messages is required." }, 400);

  // Bound the payload: a runaway client shouldn't be able to bill an essay.
  const trimmed = messages.slice(-12).map((m) => ({ role: m.role, content: m.content.slice(0, 4_000) }));
  const context = (body.context ?? "").slice(0, 12_000);
  const system = context ? `${SYSTEM_PROMPT}\n\n=== CASE CONTEXT ===\n${context}\n=== END CASE CONTEXT ===` : SYSTEM_PROMPT;

  try {
    const reply = anthropicKey
      ? await callAnthropic(anthropicKey, system, trimmed)
      : await callOpenAI(openaiKey!, system, trimmed);
    if (!reply) return json({ error: "The Guide could not answer just now." }, 502);
    return json({ reply });
  } catch {
    return json({ error: "The Guide is unavailable right now. Please try again." }, 502);
  }
}

async function callAnthropic(key: string, system: string, messages: Message[]): Promise<string | null> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-5",
      max_tokens: 900,
      system,
      messages,
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { content?: { type: string; text?: string }[] };
  return data.content?.filter((c) => c.type === "text").map((c) => c.text ?? "").join("").trim() || null;
}

async function callOpenAI(key: string, system: string, messages: Message[]): Promise<string | null> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL ?? "gpt-4o",
      max_tokens: 900,
      messages: [{ role: "system", content: system }, ...messages],
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return data.choices?.[0]?.message?.content?.trim() || null;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}
