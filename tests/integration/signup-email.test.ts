import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { anonClient, DEMO, supabaseConfigured } from "./harness";

/**
 * Signing up with an address that already exists.
 *
 * Supabase deliberately does not error in that case — erroring would let anyone
 * enumerate which emails have accounts. It returns a user with an EMPTY
 * `identities` array and sends no email.
 *
 * We previously read only `!data.session` and showed "Check your email", so
 * someone re-registering an existing address sat waiting for a message that was
 * never sent. These tests pin the distinction.
 */
const suite = supabaseConfigured ? describe : describe.skip;

suite("repeat signup is distinguishable from a real one", () => {
  it("returns an empty identities array for an address that already exists", async () => {
    const { data, error } = await anonClient().auth.signUp({
      email: DEMO.family.email,          // already registered and confirmed
      password: "SomeOtherPassword123",
    });

    // Supabase reports success to avoid leaking that the account exists.
    expect(error).toBeNull();
    expect(data.user).toBeTruthy();
    expect(data.session).toBeNull();
    // This is the only signal that no email went out.
    expect(data.user?.identities ?? []).toHaveLength(0);
  });
});

describe("the app acts on that signal", () => {
  const provider = readFileSync(join(process.cwd(), "src", "lib", "auth-provider.tsx"), "utf8");
  const page = readFileSync(join(process.cwd(), "src", "features", "auth", "auth-page.tsx"), "utf8");

  it("auth-provider detects the existing-account case", () => {
    expect(provider).toContain("identities");
    expect(provider).toContain("alreadyRegistered");
  });

  it("does not treat a repeat signup as confirmation-pending", () => {
    // The bug was returning { needsConfirmation: true } unconditionally when no
    // session came back. The identities check must come first.
    const idx = provider.indexOf("identities");
    const conf = provider.indexOf("needsConfirmation: !data.session");
    expect(idx).toBeGreaterThan(-1);
    expect(idx).toBeLessThan(conf);
  });

  it("tells the user to sign in instead of waiting for an email", () => {
    expect(page).toContain("alreadyRegistered");
    expect(page).toMatch(/already has a LegacyHub account/i);
  });
});
