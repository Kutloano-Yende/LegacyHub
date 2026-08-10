import type { OrgKind } from "@/lib/use-portal";

/**
 * Which institutions make sense for a given stage, so the family is offered a
 * short relevant list rather than all eight.
 *
 * Extracted from the submit dialog purely so it can be tested without pulling
 * React in. Behaviour is unchanged — order matters, because a stage title can
 * match more than one rule and the first match wins.
 */
export function relevantKinds(stageTitle: string): OrgKind[] {
  const t = stageTitle.toLowerCase();
  if (t.includes("death regist") || t.includes("certificate")) return ["home_affairs"];
  if (t.includes("estate report") || t.includes("administration") || t.includes("appoint") || t.includes("representative")) return ["masters_office"];
  if (t.includes("retirement") || t.includes("benefit")) return ["retirement_fund", "employer"];
  if (t.includes("insurance") || t.includes("policy")) return ["insurer"];
  if (t.includes("property") || t.includes("transfer")) return ["conveyancer"];
  if (t.includes("funeral")) return ["funeral_provider", "insurer"];
  return ["home_affairs", "masters_office", "bank", "retirement_fund", "insurer", "employer", "conveyancer"];
}
