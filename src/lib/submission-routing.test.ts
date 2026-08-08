import { describe, expect, it } from "vitest";
import { relevantKinds } from "@/lib/submission-routing";
import { journeySteps } from "@/data/mock";

describe("relevantKinds — institution routing", () => {
  it("routes death registration and certificates to Home Affairs", () => {
    expect(relevantKinds("Death registered")).toEqual(["home_affairs"]);
    expect(relevantKinds("Death certificate issued")).toEqual(["home_affairs"]);
  });

  it("routes estate work to the Master of the High Court", () => {
    expect(relevantKinds("Estate reported to the Master")).toEqual(["masters_office"]);
    expect(relevantKinds("Estate administration")).toEqual(["masters_office"]);
  });

  it("routes retirement benefits to the fund and the employer", () => {
    expect(relevantKinds("Retirement & group benefits")).toEqual(["retirement_fund", "employer"]);
  });

  it("routes property transfer to a conveyancer", () => {
    expect(relevantKinds("Property transfer")).toEqual(["conveyancer"]);
  });

  it("offers funeral providers and insurers for a funeral claim", () => {
    expect(relevantKinds("Funeral arrangements")).toEqual(["funeral_provider", "insurer"]);
  });

  it("is case-insensitive", () => {
    expect(relevantKinds("DEATH REGISTERED")).toEqual(["home_affairs"]);
  });

  it("falls back to a broad list for an unrecognised stage", () => {
    const kinds = relevantKinds("Something we have never seen");
    expect(kinds.length).toBeGreaterThan(1);
    expect(kinds).toContain("home_affairs");
  });

  /**
   * Every real stage must offer at least one institution. A stage that routes
   * nowhere is a dead end for the family — they would open the dialog and find
   * an empty list with no explanation.
   */
  it("gives every seeded journey stage somewhere to go", () => {
    for (const step of journeySteps) {
      expect(relevantKinds(step.title).length, `stage "${step.title}" routes nowhere`).toBeGreaterThan(0);
    }
  });

  it("never sends a death certificate to a bank", () => {
    expect(relevantKinds("Death certificate issued")).not.toContain("bank");
  });
});
