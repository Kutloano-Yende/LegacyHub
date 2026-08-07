import { getLocalSupabaseEnv } from "./local-supabase-env.mjs";

const email = "demo@legacyhub.local";
const password = "LegacyDemo123!";
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } = getLocalSupabaseEnv();

async function request(path, { method = "GET", body, token, prefer } = {}) {
  const response = await fetch(`${url}${path}`, {
    method,
    headers: {
      apikey: key,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(prefer ? { Prefer: prefer } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    const message = data?.msg ?? data?.message ?? data?.error_description ?? data?.error ?? `Request failed with ${response.status}`;
    throw new Error(message);
  }
  return data;
}

try {
  await request("/auth/v1/signup", {
    method: "POST",
    body: { email, password, data: { full_name: "Naledi Mokoena" } },
  });
} catch (error) {
  if (!(error instanceof Error) || !error.message.toLowerCase().includes("already registered")) throw error;
}

const auth = await request("/auth/v1/token?grant_type=password", {
  method: "POST",
  body: { email, password },
});
const token = auth.access_token;
const ownerId = auth.user.id;

const query = new URLSearchParams({
  owner_id: `eq.${ownerId}`,
  deceased_name: "eq.John Mokoena",
  select: "id",
});
const existing = await request(`/rest/v1/journeys?${query}`, { token });

let journeyId = existing[0]?.id;
if (!journeyId) {
  const [journey] = await request("/rest/v1/journeys", {
    method: "POST",
    token,
    prefer: "return=representation",
    body: {
      owner_id: ownerId,
      deceased_name: "John Mokoena",
      deceased_id_number: "6801015009082",
      date_of_birth: "1968-01-01",
      province: "Gauteng",
      date_of_death: "2026-08-02",
      relationship: "Spouse or partner",
      status: "active",
    },
  });
  journeyId = journey.id;

  const stageQuery = new URLSearchParams({ journey_id: `eq.${journeyId}`, select: "id,position", order: "position.asc" });
  const stages = await request(`/rest/v1/journey_stages?${stageQuery}`, { token });
  for (const stage of stages) {
    if (stage.position > 4) continue;
    await request(`/rest/v1/journey_stages?id=eq.${stage.id}`, {
      method: "PATCH",
      token,
      body: stage.position <= 3
        ? { status: "complete", completed_at: "2026-08-06T08:00:00Z" }
        : { status: "current", completed_at: null },
    });
  }
  const currentId = stages.find((stage) => stage.position === 4)?.id;

  await request("/rest/v1/tasks", {
    method: "POST",
    token,
    body: [
      { journey_id: journeyId, stage_id: currentId, label: "Upload the certified ID copy for the Master's Office", done: true },
      { journey_id: journeyId, stage_id: currentId, label: "Confirm executor details with the attorney", done: false },
      { journey_id: journeyId, stage_id: null, label: "Call the Eskom retirement fund administrator", done: false },
      { journey_id: journeyId, stage_id: null, label: "Ask the bank about credit life cover", done: false },
    ],
  });

  await request("/rest/v1/family_members", {
    method: "POST",
    token,
    body: [
      { journey_id: journeyId, email: "naledi@example.co.za", full_name: "Naledi Mokoena", role: "Executor" },
      { journey_id: journeyId, email: "lerato@example.co.za", full_name: "Lerato Nkosi", role: "Beneficiary" },
      { journey_id: journeyId, email: "aisha@example.co.za", full_name: "Aisha Khan", role: "Attorney" },
    ],
  });
}

console.log("Local LegacyHub demo is ready.");
console.log(`Email: ${email}`);
console.log(`Password: ${password}`);
console.log(`Journey ID: ${journeyId}`);
