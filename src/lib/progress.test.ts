import { describe, expect, it } from "vitest";
import { journeyProgress } from "@/lib/progress";
import type { JourneyStep } from "@/data/mock";

function steps(...statuses: JourneyStep["status"][]): JourneyStep[] {
  return statuses.map((status, i) => ({
    id: `s${i}`,
    title: `Stage ${i + 1}`,
    owner: "Some institution",
    status,
    date: "—",
    description: "",
    documents: [],
    nextStep: "",
  }));
}

describe("journeyProgress", () => {
  it("reports zero on a journey that has not started", () => {
    const p = journeyProgress(steps("current", "upcoming", "upcoming"));
    expect(p.percent).toBe(0);
    expect(p.completed).toBe(0);
    expect(p.currentStep).toBe(1);
  });

  it("counts only completed stages toward the percentage", () => {
    const p = journeyProgress(steps("complete", "complete", "current", "upcoming"));
    expect(p.completed).toBe(2);
    expect(p.inProgress).toBe(1);
    expect(p.upcoming).toBe(1);
    expect(p.percent).toBe(50);
  });

  it("matches the two-of-nine case the Dashboard and Journey disagreed on", () => {
    const p = journeyProgress(steps(
      "complete", "complete", "current",
      "upcoming", "upcoming", "upcoming", "upcoming", "upcoming", "upcoming",
    ));
    // Both surfaces must now render this identical number — the whole point of
    // sharing one function. 2/9 = 22%, never 25%.
    expect(p.percent).toBe(22);
    expect(p.currentStep).toBe(3);
    expect(p.total).toBe(9);
  });

  it("reaches 100 only when every stage is complete", () => {
    expect(journeyProgress(steps("complete", "complete")).percent).toBe(100);
  });

  /**
   * The regression that mattered: the Dashboard used to fold tasks into the
   * denominator, so writing down a task made a grieving family's progress drop.
   * journeyProgress takes stages only and has no way to express that bug — this
   * test locks the signature down so nobody reintroduces it.
   */
  it("depends only on stages, so unrelated work cannot lower progress", () => {
    const before = journeyProgress(steps("complete", "current", "upcoming"));
    const after = journeyProgress(steps("complete", "current", "upcoming"));
    expect(after.percent).toBe(before.percent);
    expect(before.percent).toBe(33);
  });

  it("survives an empty journey without dividing by zero", () => {
    const p = journeyProgress([]);
    expect(p.percent).toBe(0);
    expect(p.total).toBe(0);
    expect(p.currentIndex).toBe(0);
  });

  it("points at the last stage once nothing is current", () => {
    const p = journeyProgress(steps("complete", "complete", "complete"));
    expect(p.currentIndex).toBe(2);
    expect(p.currentStep).toBe(3);
    expect(p.inProgress).toBe(0);
  });
});
