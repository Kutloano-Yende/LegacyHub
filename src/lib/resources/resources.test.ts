import { describe, expect, it } from "vitest";
import { DemoResourceProvider } from "@/lib/resources/demo-provider";
import { haversineMeters, formatDistance, type NearbyResource } from "@/lib/resources/types";
import { kindsForStage, rankForStage, directionsUrl } from "@/lib/resources/ranking";
import { journeySteps } from "@/data/mock";

const POLOKWANE = { lat: -23.9045, lng: 29.4689 };
const JOHANNESBURG = { lat: -26.2041, lng: 28.0473 };

describe("distance", () => {
  it("measures a known intercity distance within a sensible tolerance", () => {
    // Polokwane to Johannesburg is ~293 km great-circle: 2.30 degrees of
    // latitude (255.6 km) and 1.42 of longitude at that latitude (143.4 km).
    const km = haversineMeters(POLOKWANE, JOHANNESBURG) / 1000;
    expect(km).toBeGreaterThan(285);
    expect(km).toBeLessThan(300);
  });

  it("is zero for the same point", () => {
    expect(haversineMeters(POLOKWANE, POLOKWANE)).toBe(0);
  });

  it("formats at the precision a person can act on", () => {
    expect(formatDistance(450)).toBe("450 m");
    expect(formatDistance(2840)).toBe("2.8 km");
    expect(formatDistance(undefined)).toBe("—");
  });
});

describe("demo provider", () => {
  const provider = new DemoResourceProvider();

  it("is always available, so the feature never hard-fails", () => {
    expect(provider.available).toBe(true);
  });

  it("labels every result as demo so the UI can badge it", async () => {
    const results = await provider.search({ near: POLOKWANE });
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((r) => r.source === "demo")).toBe(true);
  });

  it("returns results nearest first", async () => {
    const results = await provider.search({ near: POLOKWANE });
    const distances = results.map((r) => r.distanceMeters ?? 0);
    expect([...distances].sort((a, b) => a - b)).toEqual(distances);
  });

  it("filters to the requested institution kinds", async () => {
    const results = await provider.search({ near: POLOKWANE, kinds: ["home_affairs"] });
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((r) => r.kind === "home_affairs")).toBe(true);
  });

  it("respects a radius", async () => {
    const results = await provider.search({ near: POLOKWANE, radiusMeters: 50_000 });
    expect(results.every((r) => (r.distanceMeters ?? 0) <= 50_000)).toBe(true);
  });

  /* ---- manual location fallback ---- */

  it.each([
    ["Polokwane", "Polokwane"],
    ["polokwane", "Polokwane"],
    ["Sandton", "Johannesburg"],
    ["0700", "Polokwane"],
    ["Cape Town", "Cape Town"],
    ["durban", "Durban"],
  ])("geocodes %s to %s", async (input, expected) => {
    const hit = await provider.geocode(input);
    expect(hit?.label).toContain(expected);
  });

  it("resolves every four-digit South African postal code", async () => {
    // Reported bug: "1632" (Ekurhuleni) returned "we couldn't find that place".
    // The old regex list simply had no pattern for it.
    for (const code of ["1632", "0002", "2196", "8001", "4001", "9301", "6001", "1201", "8301", "2745", "1724", "0700"]) {
      const hit = await provider.geocode(code);
      expect(hit, `postal code ${code} did not resolve`).not.toBeNull();
    }
  });

  it("maps 1632 to Ekurhuleni specifically", async () => {
    expect((await provider.geocode("1632"))?.label).toContain("Ekurhuleni");
  });

  it("prefers a named place over a postal range when both appear", async () => {
    const hit = await provider.geocode("Polokwane 2000");
    expect(hit?.label).toContain("Polokwane");
  });

  it("recognises common suburbs, not just metro names", async () => {
    expect((await provider.geocode("Boksburg"))?.label).toContain("Ekurhuleni");
    expect((await provider.geocode("Randburg"))?.label).toContain("Johannesburg");
    expect((await provider.geocode("Khayelitsha"))?.label).toContain("Cape Town");
  });

  it("returns null for an unknown place rather than guessing", async () => {
    expect(await provider.geocode("Ouagadougou")).toBeNull();
    expect(await provider.geocode("")).toBeNull();
  });
});

describe("journey-aware ranking", () => {
  it.each([
    ["Death registered", "home_affairs"],
    ["Death certificate issued", "home_affairs"],
    ["Estate reported to the Master", "masters_office"],
    ["Retirement & group benefits", "retirement_fund"],
    ["Insurance & policy claims", "insurer"],
    ["Property transfer", "conveyancer"],
    ["Funeral arrangements", "funeral_provider"],
  ])("prioritises %s for %s", (stage, kind) => {
    expect(kindsForStage(stage)).toContain(kind);
  });

  it("gives every real journey stage at least one relevant institution", () => {
    for (const step of journeySteps) {
      expect(kindsForStage(step.title).length, `stage "${step.title}" maps to nothing`).toBeGreaterThan(0);
    }
  });

  const sample: NearbyResource[] = [
    { id: "a", name: "Far Home Affairs", kind: "home_affairs", source: "demo", address: "", location: POLOKWANE, distanceMeters: 9000 },
    { id: "b", name: "Near bank", kind: "bank", source: "demo", address: "", location: POLOKWANE, distanceMeters: 500 },
    { id: "c", name: "Near Home Affairs", kind: "home_affairs", source: "demo", address: "", location: POLOKWANE, distanceMeters: 1200 },
  ];

  it("puts stage-relevant resources ahead of nearer irrelevant ones", () => {
    const { recommended, other } = rankForStage(sample, "Death certificate issued");
    // The bank is closest, but it is useless at this stage.
    expect(recommended.map((r) => r.id)).toEqual(["c", "a"]);
    expect(other.map((r) => r.id)).toEqual(["b"]);
  });

  it("explains why a resource is recommended", () => {
    const { recommended } = rankForStage(sample, "Death certificate issued");
    expect(recommended[0].reason).toContain("current stage");
  });

  it("falls back to plain distance order when a stage maps to nothing", () => {
    const { recommended, other } = rankForStage(sample, "Something unmapped");
    expect(recommended).toHaveLength(0);
    expect(other.map((r) => r.id)).toEqual(["b", "c", "a"]);
  });

  it("does not lose any resource when splitting", () => {
    const { recommended, other } = rankForStage(sample, "Death certificate issued");
    expect(recommended.length + other.length).toBe(sample.length);
  });
});

describe("directions link", () => {
  const r: NearbyResource = {
    id: "x", name: "Home Affairs", kind: "home_affairs", source: "live",
    address: "", location: POLOKWANE, placeId: "ChIJtest",
  };

  it("populates the destination so navigation opens ready to go", () => {
    const url = directionsUrl(r, JOHANNESBURG);
    expect(url).toContain("destination=-23.9045%2C29.4689");
    expect(url).toContain("origin=-26.2041%2C28.0473");
  });

  it("uses the place id so the destination resolves exactly", () => {
    expect(directionsUrl(r)).toContain("destination_place_id=ChIJtest");
  });

  it("works without an origin", () => {
    expect(directionsUrl({ ...r, placeId: null })).not.toContain("origin=");
  });
});
