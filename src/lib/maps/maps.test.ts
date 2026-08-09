import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { markerColor, pinSvg, userDotSvg } from "@/lib/maps/marker-style";
import type { OrgKind } from "@/lib/use-portal";

describe("marker styling", () => {
  const kinds: OrgKind[] = [
    "home_affairs", "masters_office", "bank", "retirement_fund",
    "insurer", "employer", "funeral_provider", "conveyancer", "attorney",
  ];

  it("gives every institution type a colour", () => {
    for (const k of kinds) {
      expect(markerColor(k, false)).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it("uses the ember accent for a recommended marker regardless of type", () => {
    for (const k of kinds) {
      expect(markerColor(k, true)).toBe("#bc7047");
    }
  });

  it("distinguishes at least a few categories by colour", () => {
    const distinct = new Set(kinds.map((k) => markerColor(k, false)));
    expect(distinct.size).toBeGreaterThanOrEqual(6);
  });

  it("renders a selected pin differently from an unselected one", () => {
    const c = markerColor("home_affairs", false);
    expect(pinSvg(c, true)).not.toBe(pinSvg(c, false));
    // The selected pin carries the white selection ring.
    expect(decodeURIComponent(pinSvg(c, true))).toContain("#ffffff");
  });

  it("produces a valid SVG data URI", () => {
    expect(pinSvg("#1d3e52", false)).toMatch(/^data:image\/svg\+xml/);
    expect(decodeURIComponent(pinSvg("#1d3e52", false))).toContain("<svg");
  });

  it("gives the user's own location a distinct blue dot", () => {
    const user = decodeURIComponent(userDotSvg());
    expect(user).toContain("#2C6FEA");
    // It must not look like an institution pin.
    expect(user).not.toContain("#1d3e52");
  });
});

describe("/api/maps-config contract", () => {
  const src = readFileSync(join(process.cwd(), "api", "maps-config.ts"), "utf8");

  it("reads the browser key from a non-VITE server variable", () => {
    expect(src).toContain("process.env.GOOGLE_MAPS_BROWSER_KEY");
    // A VITE_ prefix would inline it into the client bundle.
    expect(src).not.toMatch(/VITE_[A-Z_]*MAPS/);
  });

  it("never reads the server key", () => {
    // The endpoint may mention it in a comment to explain the distinction, but it
    // must never actually read process.env.GOOGLE_MAPS_SERVER_KEY.
    expect(src).not.toMatch(/process\.env\.GOOGLE_MAPS_SERVER_KEY/);
  });

  it("reports unconfigured cleanly instead of erroring", () => {
    expect(src).toContain("configured: false");
  });
});

describe("maps loader keeps the server key server-side", () => {
  const loader = readFileSync(join(process.cwd(), "src", "lib", "maps", "use-google-maps.ts"), "utf8");

  it("fetches the key from the config endpoint, not an env import", () => {
    expect(loader).toContain("/api/maps-config");
    expect(loader).not.toContain("import.meta.env");
  });

  it("loads the script at most once", () => {
    // A module-level promise memoises the load; two map instances or StrictMode's
    // double mount must not inject the script twice.
    expect(loader).toContain("loadPromise");
    expect(loader).toContain('getElementById("google-maps-js")');
  });

  it("degrades to unavailable rather than throwing when unconfigured", () => {
    expect(loader).toContain('"unavailable"');
  });
});
