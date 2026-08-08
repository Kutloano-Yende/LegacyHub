import type { OrgKind } from "@/lib/use-portal";
import {
  haversineMeters, type LatLng, type NearbyResource, type ResourceProvider, type ResourceQuery,
} from "@/lib/resources/types";

/**
 * Illustrative resources for when no Places key is configured.
 *
 * These are NOT real branch records. Every entry is marked `source: "demo"` and
 * the UI badges it, because sending a grieving family to an address we invented
 * is worse than showing them nothing. Coordinates are city-centre anchors, not
 * claimed office locations — enough to demonstrate distance and ranking without
 * asserting "this office is here".
 *
 * The institution names are the genuine bodies a South African estate involves;
 * what is illustrative is the location, not the existence of the institution.
 */
type DemoSeed = { name: string; kind: OrgKind; city: string; at: LatLng };

const CITY_ANCHORS: DemoSeed[] = [
  { name: "Department of Home Affairs", kind: "home_affairs", city: "Polokwane", at: { lat: -23.9045, lng: 29.4689 } },
  { name: "Department of Home Affairs", kind: "home_affairs", city: "Johannesburg", at: { lat: -26.2041, lng: 28.0473 } },
  { name: "Department of Home Affairs", kind: "home_affairs", city: "Pretoria", at: { lat: -25.7479, lng: 28.2293 } },
  { name: "Department of Home Affairs", kind: "home_affairs", city: "Cape Town", at: { lat: -33.9249, lng: 18.4241 } },
  { name: "Department of Home Affairs", kind: "home_affairs", city: "Durban", at: { lat: -29.8587, lng: 31.0218 } },

  { name: "Master of the High Court", kind: "masters_office", city: "Polokwane", at: { lat: -23.8962, lng: 29.4486 } },
  { name: "Master of the High Court", kind: "masters_office", city: "Johannesburg", at: { lat: -26.2023, lng: 28.0436 } },
  { name: "Master of the High Court", kind: "masters_office", city: "Pretoria", at: { lat: -25.7454, lng: 28.1881 } },
  { name: "Master of the High Court", kind: "masters_office", city: "Cape Town", at: { lat: -33.9270, lng: 18.4173 } },

  { name: "SARS branch", kind: "bank", city: "Polokwane", at: { lat: -23.9010, lng: 29.4520 } },
  { name: "Estate banking desk", kind: "bank", city: "Johannesburg", at: { lat: -26.1476, lng: 28.0436 } },
  { name: "Estate banking desk", kind: "bank", city: "Polokwane", at: { lat: -23.9120, lng: 29.4560 } },

  { name: "Life insurer claims office", kind: "insurer", city: "Polokwane", at: { lat: -23.8950, lng: 29.4610 } },
  { name: "Life insurer claims office", kind: "insurer", city: "Johannesburg", at: { lat: -26.1052, lng: 28.0560 } },

  { name: "Retirement fund walk-in centre", kind: "retirement_fund", city: "Pretoria", at: { lat: -25.7566, lng: 28.1914 } },
  { name: "Retirement fund walk-in centre", kind: "retirement_fund", city: "Polokwane", at: { lat: -23.9080, lng: 29.4700 } },

  { name: "Funeral services provider", kind: "funeral_provider", city: "Polokwane", at: { lat: -23.9100, lng: 29.4630 } },
  { name: "Conveyancing attorneys", kind: "conveyancer", city: "Polokwane", at: { lat: -23.8990, lng: 29.4570 } },
  { name: "Legal Aid South Africa", kind: "attorney", city: "Polokwane", at: { lat: -23.9030, lng: 29.4650 } },
];

/** Rough anchors so a typed suburb resolves without a Geocoding key. */
const KNOWN_PLACES: { match: RegExp; label: string; at: LatLng }[] = [
  { match: /polokwane|pietersburg|0699|070\d/i, label: "Polokwane, Limpopo", at: { lat: -23.9045, lng: 29.4689 } },
  { match: /johannesburg|joburg|jhb|sandton|soweto|20\d\d/i, label: "Johannesburg, Gauteng", at: { lat: -26.2041, lng: 28.0473 } },
  { match: /pretoria|tshwane|centurion|00\d\d/i, label: "Pretoria, Gauteng", at: { lat: -25.7479, lng: 28.2293 } },
  { match: /cape town|kaapstad|bellville|80\d\d/i, label: "Cape Town, Western Cape", at: { lat: -33.9249, lng: 18.4241 } },
  { match: /durban|ethekwini|pinetown|40\d\d/i, label: "Durban, KwaZulu-Natal", at: { lat: -29.8587, lng: 31.0218 } },
  { match: /bloemfontein|mangaung|93\d\d/i, label: "Bloemfontein, Free State", at: { lat: -29.0852, lng: 26.1596 } },
  { match: /gqeberha|port elizabeth|60\d\d/i, label: "Gqeberha, Eastern Cape", at: { lat: -33.9608, lng: 25.6022 } },
  { match: /nelspruit|mbombela|12\d\d/i, label: "Mbombela, Mpumalanga", at: { lat: -25.4753, lng: 30.9694 } },
  { match: /kimberley|83\d\d/i, label: "Kimberley, Northern Cape", at: { lat: -28.7282, lng: 24.7499 } },
  { match: /mahikeng|mafikeng|27\d\d/i, label: "Mahikeng, North West", at: { lat: -25.8560, lng: 25.6403 } },
];

export class DemoResourceProvider implements ResourceProvider {
  readonly id = "demo";
  /** Always available: this is the fallback that keeps the feature usable. */
  readonly available = true;

  async search({ near, kinds, limit = 20, radiusMeters }: ResourceQuery): Promise<NearbyResource[]> {
    const results = CITY_ANCHORS
      .filter((s) => !kinds?.length || kinds.includes(s.kind))
      .map((s, i): NearbyResource => ({
        id: `demo-${i}-${s.kind}`,
        name: `${s.name} — ${s.city}`,
        kind: s.kind,
        source: "demo",
        address: `${s.city}, South Africa`,
        location: s.at,
        distanceMeters: haversineMeters(near, s.at),
        openNow: null,
        placeId: null,
      }))
      .filter((r) => radiusMeters == null || (r.distanceMeters ?? 0) <= radiusMeters)
      .sort((a, b) => (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0));

    return results.slice(0, limit);
  }

  async geocode(text: string) {
    const q = text.trim();
    if (!q) return null;
    const hit = KNOWN_PLACES.find((p) => p.match.test(q));
    return hit ? { label: hit.label, location: hit.at } : null;
  }
}
