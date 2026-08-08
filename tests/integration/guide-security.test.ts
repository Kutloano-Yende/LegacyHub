import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { SupabaseClient } from "@supabase/supabase-js";
import { anonClient, signIn, supabaseConfigured } from "./harness";

/**
 * Security of the AI endpoint.
 *
 * /api/guide costs money per call and is publicly reachable, so these tests
 * assert the two properties that make that safe: you must be signed in, and you
 * cannot reach another family's data.
 *
 * The endpoint itself only runs under Vercel, so the HTTP-level checks are
 * source-level here and verified against production separately. What IS
 * exercised against the real database is the rate limiter and the RLS scoping
 * that the server-side context builder depends on.
 */
const suite = supabaseConfigured ? describe : describe.skip;
const GUIDE_SRC = readFileSync(join(process.cwd(), "api", "guide.ts"), "utf8");

describe("/api/guide source contract", () => {
  it("requires a bearer token before doing any work", () => {
    expect(GUIDE_SRC).toContain("authorization");
    expect(GUIDE_SRC).toContain("401");
  });

  it("verifies the token against Supabase rather than trusting it", () => {
    expect(GUIDE_SRC).toContain("/auth/v1/user");
  });

  it("enforces a rate limit", () => {
    expect(GUIDE_SRC).toContain("check_guide_rate_limit");
    expect(GUIDE_SRC).toContain("429");
  });

  it("builds context server-side and does not accept it from the client", () => {
    expect(GUIDE_SRC).toContain("buildContext");
    // A client-supplied context could be forged; the body type must not carry one.
    expect(GUIDE_SRC).not.toMatch(/type Body = \{[^}]*context/);
  });

  it("never selects the deceased ID number into the model context", () => {
    // The most sensitive field in the product, and of no use to the model.
    expect(GUIDE_SRC).not.toContain("deceased_id_number");
    expect(GUIDE_SRC).not.toContain("subject_id_number");
  });

  it("reads keys from process.env only, never a VITE_ key", () => {
    expect(GUIDE_SRC).toContain("process.env.ANTHROPIC_API_KEY");
    expect(GUIDE_SRC).not.toMatch(/VITE_[A-Z_]*(ANTHROPIC|OPENAI|MAPS)/);
  });

  it("logs an outcome without secrets or personal information", () => {
    const logFn = GUIDE_SRC.slice(GUIDE_SRC.indexOf("function log("));
    for (const forbidden of ["token", "apiKey", "deceased", "context", "reply"]) {
      expect(logFn.slice(0, 400)).not.toContain(`${forbidden}:`);
    }
    expect(GUIDE_SRC).toContain("requestId");
  });
});

suite("guide rate limiting (real database)", () => {
  let family: SupabaseClient;

  beforeAll(async () => { family = await signIn("family"); });
  afterAll(async () => { await family?.auth.signOut(); });

  it("refuses an unauthenticated caller", async () => {
    const { data } = await anonClient().rpc("check_guide_rate_limit", {});
    // anon has no EXECUTE grant, so this must not succeed.
    expect(data == null || (data as { allowed?: boolean }).allowed === false).toBe(true);
  });

  it("allows an authenticated caller and reports the remaining allowance", async () => {
    const { data, error } = await family.rpc("check_guide_rate_limit", {});
    expect(error).toBeNull();
    const result = data as { allowed: boolean; remaining_hour: number };
    expect(result.allowed).toBe(true);
    expect(typeof result.remaining_hour).toBe("number");
  });

  it("blocks once the window is exhausted, and says why", async () => {
    // A deliberately tiny cap so the limiter is exercised rather than assumed.
    const first = await family.rpc("check_guide_rate_limit", { max_per_hour: 1, max_per_day: 1000 });
    expect((first.data as { allowed: boolean }).allowed).toBe(false);
    expect((first.data as { reason: string }).reason).toBe("hourly");
    expect((first.data as { retry_after_seconds: number }).retry_after_seconds).toBeGreaterThan(0);
  });

  it("keeps the counter table unreadable and untamperable by users", async () => {
    // No RLS policies exist, so a user cannot read their own rows to inspect the
    // limit, nor delete them to reset it.
    const read = await family.from("guide_calls").select("id");
    expect(read.data ?? []).toHaveLength(0);

    const del = await family.from("guide_calls").delete().neq("id", 0).select("id");
    expect(del.data ?? []).toHaveLength(0);
  });
});

suite("AI context cannot cross accounts", () => {
  let officer: SupabaseClient;

  beforeAll(async () => { officer = await signIn("officer"); });
  afterAll(async () => { await officer?.auth.signOut(); });

  it("gives an institution officer no family data to put in a prompt", async () => {
    // The server builds context with the caller's own token, so whatever RLS
    // returns is the whole of what the model can be told. For an officer that
    // must be nothing.
    for (const table of ["journeys", "journey_stages", "tasks", "documents"]) {
      const { data } = await officer.from(table).select("id");
      expect(data ?? [], `officer could read ${table} into an AI prompt`).toHaveLength(0);
    }
  });

  it("gives a signed-out caller nothing at all", async () => {
    const anon = anonClient();
    for (const table of ["journeys", "journey_stages", "tasks", "documents", "submissions"]) {
      const { data } = await anon.from(table).select("id");
      expect(data ?? [], `anon could read ${table}`).toHaveLength(0);
    }
  });
});
