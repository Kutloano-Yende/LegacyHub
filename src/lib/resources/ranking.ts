import type { OrgKind } from "@/lib/use-portal";
import type { NearbyResource } from "@/lib/resources/types";

/**
 * Which institution types matter at each stage of a South African estate.
 *
 * This is the same domain knowledge the submission flow uses, expressed for the
 * map: at the death-certificate stage a family needs Home Affairs, not a
 * conveyancer, and showing them the nearest conveyancer would be noise at the
 * one moment they have no attention to spare.
 */
export function kindsForStage(stageTitle: string): OrgKind[] {
  const t = (stageTitle ?? "").toLowerCase();
  if (t.includes("death regist") || t.includes("certificate")) return ["home_affairs"];
  if (t.includes("funeral")) return ["funeral_provider", "insurer"];
  if (t.includes("estate report") || t.includes("administration") || t.includes("master") || t.includes("appoint") || t.includes("representative")) return ["masters_office"];
  if (t.includes("retirement") || t.includes("benefit") || t.includes("pension")) return ["retirement_fund", "employer"];
  if (t.includes("insurance") || t.includes("policy")) return ["insurer", "bank"];
  if (t.includes("property") || t.includes("transfer") || t.includes("deeds")) return ["conveyancer", "attorney"];
  if (t.includes("completion")) return ["masters_office", "attorney"];
  return [];
}

/** Human-readable label for an institution type. */
export const KIND_LABEL: Record<OrgKind, string> = {
  home_affairs: "Home Affairs",
  masters_office: "Master of the High Court",
  retirement_fund: "Retirement fund",
  insurer: "Insurer",
  bank: "Bank",
  employer: "Employer",
  funeral_provider: "Funeral provider",
  conveyancer: "Conveyancer",
  attorney: "Attorney",
};

export type RankedResources = {
  /** Matches the current stage — shown first, under "Recommended for your current stage". */
  recommended: NearbyResource[];
  /** Everything else nearby, still useful but not urgent. */
  other: NearbyResource[];
};

/**
 * Split and order resources around the family's current stage.
 *
 * Recommended entries are sorted by distance, because among equally relevant
 * offices the nearest one is the one to drive to. Everything else follows in
 * distance order too — relevance decides the group, distance decides the order.
 */
export function rankForStage(
  resources: NearbyResource[],
  stageTitle: string,
): RankedResources {
  const wanted = kindsForStage(stageTitle);
  const byDistance = (a: NearbyResource, b: NearbyResource) =>
    (a.distanceMeters ?? Number.MAX_SAFE_INTEGER) - (b.distanceMeters ?? Number.MAX_SAFE_INTEGER);

  if (wanted.length === 0) {
    return { recommended: [], other: [...resources].sort(byDistance) };
  }

  const recommended: NearbyResource[] = [];
  const other: NearbyResource[] = [];

  for (const r of resources) {
    if (wanted.includes(r.kind)) {
      recommended.push({
        ...r,
        reason: `Needed for your current stage — ${stageTitle}`,
      });
    } else {
      other.push(r);
    }
  }

  return { recommended: recommended.sort(byDistance), other: other.sort(byDistance) };
}

/**
 * A Google Maps directions link. Uses the place ID when we have one so the
 * destination resolves to the exact office rather than a fuzzy name match.
 */
export function directionsUrl(resource: NearbyResource, from?: { lat: number; lng: number }): string {
  const params = new URLSearchParams({ api: "1", destination: `${resource.location.lat},${resource.location.lng}` });
  if (resource.placeId) params.set("destination_place_id", resource.placeId);
  if (from) params.set("origin", `${from.lat},${from.lng}`);
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
