import type { OrgKind } from "@/lib/use-portal";

/**
 * Where a resource came from. This is surfaced in the UI on every card, because
 * telling a grieving family "drive to this office" on invented data would be
 * worse than telling them nothing.
 */
export type ResourceSource =
  /** Returned by Google Places against a real query. */
  | "live"
  /** Built-in illustrative entry. Approximate, clearly labelled, never presented as verified. */
  | "demo";

export type LatLng = { lat: number; lng: number };

export type NearbyResource = {
  id: string;
  name: string;
  kind: OrgKind;
  source: ResourceSource;
  address: string;
  location: LatLng;
  /** Metres from the user, once a position is known. */
  distanceMeters?: number;
  phone?: string | null;
  /** Whether the place is open right now, when the provider can tell us. */
  openNow?: boolean | null;
  /** Google Place ID, for a directions deep link that resolves exactly. */
  placeId?: string | null;
  /** Why this resource is being shown ahead of others. */
  reason?: string;
};

export type ResourceQuery = {
  /** Anchor point for the search. */
  near: LatLng;
  /** Restrict to these institution types; empty means all. */
  kinds?: OrgKind[];
  radiusMeters?: number;
  limit?: number;
};

/**
 * A source of nearby resources. Implementations must never mix sources within a
 * single result — each entry carries its own `source` so the UI can badge it.
 */
export interface ResourceProvider {
  readonly id: string;
  /** False when the provider has no credentials and cannot serve live data. */
  readonly available: boolean;
  search(query: ResourceQuery): Promise<NearbyResource[]>;
  /** Resolve a free-text place ("Polokwane", "0700") to coordinates. */
  geocode(text: string): Promise<{ label: string; location: LatLng } | null>;
}

/** Great-circle distance. Good to well under a percent at city scale. */
export function haversineMeters(a: LatLng, b: LatLng): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

/** "2.8 km" / "450 m" — the precision a person can act on, not six decimals. */
export function formatDistance(meters?: number): string {
  if (meters == null) return "—";
  if (meters < 1000) return `${Math.round(meters / 10) * 10} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}
