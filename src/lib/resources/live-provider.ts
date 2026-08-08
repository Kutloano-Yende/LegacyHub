import type { OrgKind } from "@/lib/use-portal";
import {
  haversineMeters, type LatLng, type NearbyResource, type ResourceProvider, type ResourceQuery,
} from "@/lib/resources/types";

/**
 * Google Places, reached through our own /api/places endpoint.
 *
 * The browser never sees a Places key — the serverless function holds it. That
 * is why this provider talks to a same-origin path rather than googleapis.com.
 */

/** What to ask Places for, per institution type. */
const SEARCH_TERMS: Record<OrgKind, string> = {
  home_affairs: "Department of Home Affairs office",
  masters_office: "Master of the High Court",
  retirement_fund: "retirement fund office",
  insurer: "life insurance office",
  bank: "bank branch",
  employer: "labour department office",
  funeral_provider: "funeral home",
  conveyancer: "conveyancing attorney",
  attorney: "attorney",
};

type PlacesResponse = {
  results?: {
    id: string;
    name: string;
    address: string;
    location: LatLng;
    openNow?: boolean | null;
    placeId?: string | null;
  }[];
  error?: string;
};

export class LiveResourceProvider implements ResourceProvider {
  readonly id = "google-places";

  /**
   * The client cannot see whether a server key exists, so availability is
   * reported by the endpoint itself and cached after the first call. Until then
   * we assume available and fall back on failure — better than blocking on a
   * probe request before the user has asked for anything.
   */
  private _available = true;
  get available() { return this._available; }

  async search({ near, kinds, radiusMeters = 25_000, limit = 20 }: ResourceQuery): Promise<NearbyResource[]> {
    const terms = (kinds?.length ? kinds : (Object.keys(SEARCH_TERMS) as OrgKind[])).slice(0, 4);

    const batches = await Promise.all(terms.map(async (kind) => {
      try {
        const res = await fetch("/api/places", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ query: SEARCH_TERMS[kind], lat: near.lat, lng: near.lng, radiusMeters }),
        });
        if (res.status === 501) { this._available = false; return []; }
        if (!res.ok) return [];
        const body = (await res.json()) as PlacesResponse;
        return (body.results ?? []).map((p): NearbyResource => ({
          id: p.id,
          name: p.name,
          kind,
          source: "live",
          address: p.address,
          location: p.location,
          distanceMeters: haversineMeters(near, p.location),
          openNow: p.openNow ?? null,
          placeId: p.placeId ?? null,
        }));
      } catch {
        return [];
      }
    }));

    return batches
      .flat()
      .sort((a, b) => (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0))
      .slice(0, limit);
  }

  async geocode(text: string) {
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(text)}`);
      if (res.status === 501) { this._available = false; return null; }
      if (!res.ok) return null;
      const body = (await res.json()) as { label?: string; location?: LatLng };
      return body.label && body.location ? { label: body.label, location: body.location } : null;
    } catch {
      return null;
    }
  }
}
