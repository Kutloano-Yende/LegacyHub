import { describe, expect, it } from "vitest";
import { validateSaId, validateDateOfDeath } from "@/lib/sa-id";

// Real, checksum-valid SA ID numbers. 8001015009087 is the widely used test
// number; 9202204720083 was derived and its check digit verified by hand.
const VALID_MALE_1980 = "8001015009087";
const VALID_FEMALE_1992 = "9202204720083";

describe("validateSaId", () => {
  it("accepts a valid ID and decodes the birth date", () => {
    const r = validateSaId(VALID_MALE_1980);
    expect(r.valid).toBe(true);
    if (!r.valid) return;
    expect(r.details.dateOfBirth.toISOString().slice(0, 10)).toBe("1980-01-01");
    expect(r.details.gender).toBe("male");
    expect(r.details.citizenship).toBe("citizen");
  });

  it("decodes gender from the sequence block", () => {
    const r = validateSaId(VALID_FEMALE_1992);
    expect(r.valid).toBe(true);
    if (!r.valid) return;
    expect(r.details.gender).toBe("female");
  });

  it("rejects a single wrong check digit", () => {
    // Same number, last digit changed — the case a transposition typo produces.
    expect(validateSaId("8001015009088").valid).toBe(false);
  });

  it("tolerates spaces and hyphens people actually type", () => {
    expect(validateSaId("800101 5009 087").valid).toBe(true);
    expect(validateSaId("800101-5009-087").valid).toBe(true);
  });

  it.each([
    ["", "empty"],
    ["800101500908", "twelve digits"],
    ["80010150090877", "fourteen digits"],
    ["8013015009087", "month 13"],
    ["8002305009084", "30 February"],
    ["80010150090ab", "letters"],
  ])("rejects %s (%s)", (input) => {
    expect(validateSaId(input).valid).toBe(false);
  });

  it("explains the length problem rather than just failing", () => {
    const r = validateSaId("800101500908");
    expect(r.valid).toBe(false);
    if (r.valid) return;
    expect(r.error).toContain("13 digits");
  });
});

describe("validateDateOfDeath", () => {
  const dob = new Date(Date.UTC(1980, 0, 1));

  it("accepts a date between birth and today", () => {
    expect(validateDateOfDeath("2026-03-14", dob)).toBeNull();
  });

  it("rejects a future date", () => {
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    expect(validateDateOfDeath(nextYear.toISOString().slice(0, 10), dob)).toMatch(/future/i);
  });

  it("catches an ID and a death date belonging to different people", () => {
    expect(validateDateOfDeath("1975-01-01", dob)).toMatch(/before the date of birth/i);
  });

  it("flags an implausible age rather than accepting it silently", () => {
    const old = new Date(Date.UTC(1850, 0, 1));
    expect(validateDateOfDeath("2020-01-01", old)).toMatch(/120/);
  });

  it("requires a value", () => {
    expect(validateDateOfDeath("", dob)).toMatch(/enter the date/i);
  });
});
