import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Integration harness.
 *
 * These tests run against the real Supabase project using the PUBLISHABLE key
 * and real sign-ins — never a service-role key. That is deliberate: RLS is the
 * thing under test, and a service key would bypass exactly the policies we care
 * about. Everything here is reachable by an ordinary signed-in user, which is
 * also why no secret ever enters the repo.
 */

const url = process.env.VITE_SUPABASE_URL ?? import.meta.env?.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabaseConfigured = Boolean(url && key);

export const DEMO = {
  family: { email: "nomsa@legacyhub.demo", password: "DemoFamily2026" },
  officer: { email: "officer@homeaffairs.demo", password: "DemoOfficer2026" },
} as const;

/** A fresh client per actor — sessions must not bleed between family and officer. */
export function anonClient(): SupabaseClient {
  return createClient(url!, key!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export async function signIn(who: keyof typeof DEMO): Promise<SupabaseClient> {
  const client = anonClient();
  const { error } = await client.auth.signInWithPassword(DEMO[who]);
  if (error) throw new Error(`could not sign in as ${who}: ${error.message}`);
  return client;
}

/** A checksum-valid ID so the journey passes the same validation the form applies. */
export const TEST_ID_NUMBER = "8001015009087";

export type TestJourney = { id: string; stageIds: string[] };

/**
 * Creates a throwaway journey owned by the family user. The insert trigger seeds
 * the nine stages, so tests get a realistic timeline without hand-building one.
 */
export async function createJourney(family: SupabaseClient, name: string): Promise<TestJourney> {
  const { data: { user } } = await family.auth.getUser();
  if (!user) throw new Error("family client is not signed in");

  const { data, error } = await family
    .from("journeys")
    .insert({
      owner_id: user.id,
      deceased_name: name,
      deceased_id_number: TEST_ID_NUMBER,
      date_of_birth: "1980-01-01",
      province: "Limpopo",
      date_of_death: new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10),
      relationship: "Spouse or partner",
    })
    .select("id")
    .single();
  if (error) throw new Error(`journey insert failed: ${error.message}`);

  const { data: stages, error: stageErr } = await family
    .from("journey_stages")
    .select("id, position")
    .eq("journey_id", data.id)
    .order("position");
  if (stageErr) throw new Error(`stage read failed: ${stageErr.message}`);

  return { id: data.id as string, stageIds: (stages ?? []).map((s) => s.id as string) };
}

/** Cascades to stages, submissions, documents and events. */
export async function deleteJourney(family: SupabaseClient, journeyId: string) {
  await family.from("journeys").delete().eq("id", journeyId);
}

export async function orgIdByName(client: SupabaseClient, name: string): Promise<string> {
  const { data, error } = await client.from("organizations").select("id").eq("name", name).single();
  if (error) throw new Error(`organization "${name}" not found: ${error.message}`);
  return data.id as string;
}

export async function stageStatuses(client: SupabaseClient, journeyId: string): Promise<string[]> {
  const { data } = await client
    .from("journey_stages").select("status").eq("journey_id", journeyId).order("position");
  return (data ?? []).map((s) => s.status as string);
}

/** Polls until `check` passes, so realtime assertions aren't flaky sleeps. */
export async function waitFor<T>(
  check: () => Promise<T | null | undefined | false>,
  { timeout = 12_000, interval = 250 } = {},
): Promise<T> {
  const deadline = Date.now() + timeout;
  let last: unknown;
  while (Date.now() < deadline) {
    try {
      const result = await check();
      if (result) return result as T;
    } catch (e) { last = e; }
    await new Promise((r) => setTimeout(r, interval));
  }
  throw new Error(`waitFor timed out after ${timeout}ms${last ? ` (last error: ${String(last)})` : ""}`);
}
