import type { JourneyStep } from "@/data/mock";

export type JourneyProgress = {
  completed: number;
  inProgress: number;
  upcoming: number;
  total: number;
  /** 0–100, rounded. */
  percent: number;
  /** 1-based position of the stage needing attention; total once finished. */
  currentStep: number;
  /** Index into the steps array, clamped so it is always addressable. */
  currentIndex: number;
};

/**
 * The single source of truth for "how far along is this family?".
 *
 * Progress is measured in STAGES ONLY. Tasks are deliberately excluded: they are
 * created ad hoc by the family, so counting them meant that adding a task grew
 * the denominator without the numerator and the displayed progress went *down*.
 * Telling a grieving person they have gone backwards because they wrote
 * something down is the opposite of what this product is for.
 *
 * Every surface — Dashboard, Journey, landing hero — must call this. Two screens
 * disagreeing about the same estate destroys trust faster than a missing feature.
 */
export function journeyProgress(steps: readonly JourneyStep[]): JourneyProgress {
  const total = steps.length;
  const completed = steps.filter((s) => s.status === "complete").length;
  const inProgress = steps.filter((s) => s.status === "current").length;

  const found = steps.findIndex((s) => s.status === "current");
  const currentIndex = found >= 0 ? found : Math.max(0, total - 1);

  return {
    completed,
    inProgress,
    upcoming: Math.max(0, total - completed - inProgress),
    total,
    percent: total ? Math.round((completed / total) * 100) : 0,
    currentStep: total ? currentIndex + 1 : 0,
    currentIndex,
  };
}
