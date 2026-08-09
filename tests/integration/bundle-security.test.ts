import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

/**
 * No secret may ever reach the browser.
 *
 * This greps the built client assets rather than trusting code review. The
 * publishable Supabase key is expected there — it is designed to be public and
 * is guarded by RLS. Everything else must be absent.
 *
 * Run `npm run build` before `npm test` for this to be meaningful; it skips
 * rather than passing vacuously when dist/ is missing.
 */
const DIST = join(process.cwd(), "dist");
const hasBuild = existsSync(join(DIST, "assets"));
const suite = hasBuild ? describe : describe.skip;

function clientBundleText(): string {
  const dir = join(DIST, "assets");
  return readdirSync(dir)
    .filter((f) => f.endsWith(".js") || f.endsWith(".css"))
    .map((f) => readFileSync(join(dir, f), "utf8"))
    .join("\n");
}

suite("client bundle contains no secrets", () => {
  const bundle = clientBundleText();

  it.each([
    // The lookbehind matters: without it this matched Tailwind's
    // `--tw-ma[sk-image-linear-from-pos]` custom property, not a key.
    ["OpenAI secret key", /(?<![A-Za-z])sk-(proj-)?[A-Za-z0-9_-]{32,}/],
    ["Anthropic key", /(?<![A-Za-z])sk-ant-[A-Za-z0-9_-]{32,}/],
    ["Google API key", /AIza[0-9A-Za-z_-]{30,}/],
    ["Supabase service_role key", /service_role/],
    ["generic secret env name", /SUPABASE_SERVICE_ROLE_KEY/],
  ])("does not contain a %s", (_label, pattern) => {
    expect(pattern.test(bundle)).toBe(false);
  });

  it("does not inline a server-only Maps key variable", () => {
    expect(bundle).not.toContain("GOOGLE_MAPS_SERVER_KEY");
  });

  it("does not inline the browser Maps key name", () => {
    // The browser key is public by design, but it is served at runtime from
    // /api/maps-config, never baked into the bundle at build time.
    expect(bundle).not.toContain("GOOGLE_MAPS_BROWSER_KEY");
  });

  it("does not inline model API key variable names", () => {
    expect(bundle).not.toContain("ANTHROPIC_API_KEY");
    expect(bundle).not.toContain("OPENAI_API_KEY");
  });

  it("still ships the publishable Supabase key, which is safe by design", () => {
    // Its safety comes from RLS, not from secrecy — if this disappears the app
    // silently drops to demo-only mode, which is worth catching too.
    expect(/sb_publishable_|supabase\.co/.test(bundle)).toBe(true);
  });

  it("calls the AI and Places through same-origin proxies, not the vendors directly", () => {
    expect(bundle).toContain("/api/guide");
    expect(bundle).toContain("/api/places");
    // A direct vendor call from the browser would mean a key had to be present.
    expect(bundle).not.toContain("api.anthropic.com");
    expect(bundle).not.toContain("api.openai.com");
  });
});

describe("serverless functions keep keys server-side", () => {
  const api = join(process.cwd(), "api");
  const files = existsSync(api) ? readdirSync(api).filter((f) => f.endsWith(".ts")) : [];

  it("has the expected endpoints", () => {
    expect(files.sort()).toEqual(["geocode.ts", "guide.ts", "maps-config.ts", "places.ts"]);
  });

  it.each(["guide.ts", "places.ts", "geocode.ts"])("%s reads its credentials from process.env", (file) => {
    const src = readFileSync(join(api, file), "utf8");
    expect(src).toContain("process.env");
  });

  it.each(["guide.ts", "places.ts", "geocode.ts"])("%s never VITE_-prefixes a secret", (file) => {
    // A VITE_ prefix inlines a value into the client bundle, so secrets must
    // never carry it. VITE_SUPABASE_PUBLISHABLE_KEY is deliberately exempt: it
    // is public by design and guarded by RLS, and guide.ts needs it to verify
    // the caller's token.
    const src = readFileSync(join(api, file), "utf8");
    expect(src).not.toMatch(/VITE_[A-Z_]*(ANTHROPIC|OPENAI|MAPS|SERVICE_ROLE)[A-Z_]*/);
    expect(src).not.toContain("VITE_ANTHROPIC");
    expect(src).not.toContain("VITE_OPENAI");
    expect(src).not.toContain("VITE_GOOGLE");
  });

  it.each(["guide.ts", "places.ts", "geocode.ts"])("%s degrades with 501 when unconfigured", (file) => {
    const src = readFileSync(join(api, file), "utf8");
    expect(src).toContain("501");
  });
});
