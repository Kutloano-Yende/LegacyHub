/**
 * AI Family Guide proxy.
 *
 * Four rules shape this file.
 *
 * 1. AUTHENTICATION IS REQUIRED. This endpoint costs money per call and is
 *    publicly reachable. An earlier version accepted anonymous requests, which
 *    was a direct billing-abuse vector.
 *
 * 2. CONTEXT IS BUILT SERVER-SIDE, from the caller's own access token. The
 *    client no longer supplies it. This is what makes "you cannot ask about
 *    another family's estate" structurally true rather than a promise: every
 *    query runs as the caller, so RLS returns their rows or nothing. An
 *    institution officer reads no journeys, so their context comes back empty.
 *
 * 3. THE MODEL KEY NEVER REACHES THE BROWSER. It lives only here.
 *
 * 4. LOGS CARRY NO SECRETS. No keys, no tokens, no ID numbers, no document
 *    contents — only a request id, a coarse outcome, and timings.
 */
export const config = { runtime: "edge" };

type Message = { role: "user" | "assistant"; content: string };
type Body = { messages?: Message[] };

const SYSTEM_PROMPT = `You are the LegacyHub Family Guide. You help South African families through the administration that follows a death: Home Affairs, the Master of the High Court, retirement funds, insurers, banks, the Deeds Office.

TONE
The person you are talking to is grieving and probably exhausted. Be warm, plain and brief. Short paragraphs. No bullet-point walls, no jargon without an explanation, no false cheerfulness. Do not open every reply with condolences.

GROUNDING — THE MOST IMPORTANT RULE
The CASE CONTEXT below is the only thing you know about this family. It is read from their own records.
- Never invent a reference number, date, document status, institution decision, deadline, address or legal requirement.
- If the context does not contain something, say plainly that you do not have it, and say how they could find out.
- Do not guess what an institution has decided. If a submission is under review, say it is under review.
- If asked about something outside the context, answer generally about South African process and say clearly that you are speaking generally, not about their case.
- Resources marked illustrative are NOT verified branch records. Never tell someone to travel to one as though it were confirmed.

LIMITS
You are not a lawyer or a financial adviser. For contested estates, disputed wills or tax specifics, say they should speak to an attorney or the Master's office. Never state a legal deadline as certain — say "usually" and tell them to confirm with the institution.`;

export default async function handler(req: Request): Promise<Response> {
  const started = Date.now();
  const requestId = crypto.randomUUID().slice(0, 8);

  if (req.method !== "POST") return json({ error: "Use POST." }, 405, requestId);

  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (!anthropicKey && !openaiKey) {
    return json({ error: "The AI Guide is not configured on this deployment.", configured: false }, 501, requestId);
  }
  if (!supabaseUrl || !supabaseKey) {
    log(requestId, "misconfigured", "supabase env missing", started);
    return json({ error: "The AI Guide is not configured correctly.", configured: false }, 501, requestId);
  }

  // ---- 1. Authenticate -----------------------------------------------------
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    log(requestId, "unauthenticated", "no bearer token", started);
    return json({ error: "Please sign in to use the Family Guide." }, 401, requestId);
  }

  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { authorization: `Bearer ${token}`, apikey: supabaseKey },
  });
  if (!userRes.ok) {
    log(requestId, "unauthenticated", `token rejected (${userRes.status})`, started);
    return json({ error: "Your session has expired. Please sign in again." }, 401, requestId);
  }
  const user = (await userRes.json()) as { id?: string };
  if (!user.id) return json({ error: "Your session has expired. Please sign in again." }, 401, requestId);

  // ---- 2. Rate limit -------------------------------------------------------
  const limit = await rpc(supabaseUrl, supabaseKey, token, "check_guide_rate_limit", {});
  if (limit && limit.allowed === false) {
    log(requestId, "rate_limited", String(limit.reason ?? "unknown"), started);
    return json({
      error: limit.reason === "daily"
        ? "You've reached today's limit for the Guide. It resets tomorrow."
        : "You've asked a lot of questions in the last hour. Please try again shortly.",
      retryAfterSeconds: limit.retry_after_seconds ?? 3600,
    }, 429, requestId);
  }

  // ---- 3. Parse -----------------------------------------------------------
  let body: Body;
  try { body = (await req.json()) as Body; }
  catch { return json({ error: "Invalid request." }, 400, requestId); }

  const messages = (body.messages ?? []).filter(
    (m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim(),
  );
  if (messages.length === 0) return json({ error: "Ask a question first." }, 400, requestId);
  const trimmed = messages.slice(-12).map((m) => ({ role: m.role, content: m.content.slice(0, 4_000) }));

  // ---- 4. Build context as the caller, under RLS ---------------------------
  let context: string;
  try {
    context = await buildContext(supabaseUrl, supabaseKey, token);
  } catch {
    log(requestId, "context_failed", "could not read case data", started);
    context = "No case information could be read for this user.";
  }

  const system = `${SYSTEM_PROMPT}\n\n=== CASE CONTEXT ===\n${context}\n=== END CASE CONTEXT ===`;

  // ---- 5. Ask the model ----------------------------------------------------
  try {
    const result = anthropicKey
      ? await callAnthropic(anthropicKey, system, trimmed)
      : await callOpenAI(openaiKey!, system, trimmed);

    if (!result.text) {
      log(requestId, "provider_error", result.reason ?? "no content returned", started);
      return json({
        error: "The Guide couldn't answer just now. Please try again.",
        providerStatus: result.reason ?? "empty_response",
      }, 502, requestId);
    }
    log(requestId, "ok", `${result.text.length} chars`, started);
    return json({ reply: result.text }, 200, requestId);
  } catch {
    log(requestId, "provider_error", "request failed", started);
    return json({ error: "The Guide is unavailable right now. Please try again." }, 502, requestId);
  }
}

/* -------------------------------------------------------------------------- */

/**
 * Reads the caller's own case under RLS and renders it as text.
 *
 * The deceased's ID number is deliberately never selected. It is the most
 * sensitive field in the product, it is useless to the model, and sending it to
 * a third party needs a POPIA justification we do not have.
 */
async function buildContext(url: string, key: string, token: string): Promise<string> {
  const q = (path: string) => rest(url, key, token, path);

  const journeys = await q("journeys?select=id,deceased_name,province,date_of_death,relationship,status&status=eq.active&order=created_at.desc&limit=1");
  const journey = journeys?.[0];
  if (!journey) {
    return "This user has no active recovery journey. You have no case information for them — say so if they ask about their own case.";
  }

  const [stages, tasks, documents, submissions] = await Promise.all([
    q(`journey_stages?select=position,title,owner,description,duration,next_step,documents,status&journey_id=eq.${journey.id}&order=position`),
    q(`tasks?select=label,done,due_date&journey_id=eq.${journey.id}`),
    q(`documents?select=name,status&journey_id=eq.${journey.id}`),
    q(`submissions?select=reference,title,status,officer_note,decided_at,organizations(name)&journey_id=eq.${journey.id}&order=created_at.desc`),
  ]);

  const total = stages?.length ?? 0;
  const complete = stages?.filter((s: Record<string, unknown>) => s.status === "complete").length ?? 0;
  const current = stages?.find((s: Record<string, unknown>) => s.status === "current");
  const lines: string[] = [];

  lines.push("JOURNEY");
  lines.push(`- Deceased: ${journey.deceased_name}`);
  lines.push(`- Province: ${journey.province}`);
  lines.push(`- Date of death: ${journey.date_of_death}`);
  lines.push(`- Relationship of the person asking: ${journey.relationship}`);
  lines.push(`- Progress: ${total ? Math.round((complete / total) * 100) : 0}% (${complete} of ${total} stages complete)`);

  if (current) {
    lines.push("", "CURRENT STAGE");
    lines.push(`- ${current.title} (${current.status}), handled by ${current.owner}`);
    if (current.duration) lines.push(`- Typical duration: ${current.duration}`);
    if (current.description) lines.push(`- What it involves: ${current.description}`);
    if (current.next_step) lines.push(`- Suggested next step: ${current.next_step}`);
    if (Array.isArray(current.documents) && current.documents.length) {
      lines.push(`- Documents this stage needs: ${current.documents.join("; ")}`);
    }
  }

  lines.push("", "ALL STAGES");
  for (const s of stages ?? []) lines.push(`${s.position}. ${s.title} — ${s.status} (${s.owner})`);

  const secured = (documents ?? []).filter((d: Record<string, unknown>) => d.status === "uploaded").map((d: Record<string, unknown>) => d.name);
  const missing = (documents ?? []).filter((d: Record<string, unknown>) => d.status !== "uploaded").map((d: Record<string, unknown>) => d.name);
  lines.push("", "DOCUMENTS");
  lines.push(secured.length ? `- Secured: ${secured.join("; ")}` : "- Secured: none recorded");
  lines.push(missing.length ? `- Still outstanding: ${missing.join("; ")}` : "- Still outstanding: none recorded");

  lines.push("", "TASKS");
  if (!tasks?.length) lines.push("- No tasks recorded.");
  else for (const t of tasks) lines.push(`- [${t.done ? "done" : "open"}] ${t.label}${t.due_date ? ` (due ${t.due_date})` : ""}`);

  lines.push("", "INSTITUTION SUBMISSIONS AND RESPONSES");
  if (!submissions?.length) lines.push("- Nothing has been submitted to an institution yet.");
  else for (const s of submissions) {
    const org = (s.organizations as { name?: string } | null)?.name ?? "an institution";
    lines.push(`- ${s.reference} · ${s.title} · sent to ${org} · status: ${s.status}`);
    if (s.officer_note) lines.push(`    Their note: "${s.officer_note}"`);
    if (s.decided_at) lines.push(`    Answered on ${String(s.decided_at).slice(0, 10)}`);
  }

  lines.push("", "REMINDER: everything you know about this family is above. Do not invent anything else.");
  return lines.join("\n");
}

async function rest(url: string, key: string, token: string, path: string) {
  const res = await fetch(`${url}/rest/v1/${path}`, {
    headers: { apikey: key, authorization: `Bearer ${token}`, accept: "application/json" },
  });
  if (!res.ok) return null;
  return (await res.json()) as Record<string, string>[] | null;
}

async function rpc(url: string, key: string, token: string, fn: string, args: Record<string, unknown>) {
  try {
    const res = await fetch(`${url}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: key, authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify(args),
    });
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch { return null; }
}

type ProviderResult = { text: string | null; status?: number; reason?: string };

async function callAnthropic(key: string, system: string, messages: Message[]): Promise<ProviderResult> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-5",
      max_tokens: 900, system, messages,
    }),
  });
  if (!res.ok) {
    // The error *type* (invalid_request_error, authentication_error,
    // not_found_error for a bad model) is what makes this diagnosable. It names
    // the fault and carries no secret.
    let reason = `http_${res.status}`;
    try {
      const err = (await res.json()) as { error?: { type?: string; message?: string } };
      if (err.error?.type) reason = err.error.type;
      if (err.error?.message) reason += `: ${err.error.message.slice(0, 160)}`;
    } catch { /* body unreadable; the status alone still tells us something */ }
    return { text: null, status: res.status, reason };
  }
  const data = (await res.json()) as { content?: { type: string; text?: string }[] };
  const text = data.content?.filter((c) => c.type === "text").map((c) => c.text ?? "").join("").trim() || null;
  return { text };
}

async function callOpenAI(key: string, system: string, messages: Message[]): Promise<ProviderResult> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL ?? "gpt-4o",
      max_tokens: 900,
      messages: [{ role: "system", content: system }, ...messages],
    }),
  });
  if (!res.ok) {
    let reason = `http_${res.status}`;
    try {
      const err = (await res.json()) as { error?: { type?: string; message?: string } };
      if (err.error?.type) reason = err.error.type;
      if (err.error?.message) reason += `: ${err.error.message.slice(0, 160)}`;
    } catch { /* ignore */ }
    return { text: null, status: res.status, reason };
  }
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return { text: data.choices?.[0]?.message?.content?.trim() || null };
}

/** Coarse outcome only — never a token, key, name, ID number or document. */
function log(requestId: string, outcome: string, detail: string, started: number) {
  console.log(JSON.stringify({
    at: "api/guide", requestId, outcome, detail, ms: Date.now() - started,
  }));
}

function json(body: unknown, status: number, requestId: string): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", "x-request-id": requestId },
  });
}
