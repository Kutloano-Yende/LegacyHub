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

/**
 * Rough anchors so a typed place resolves without a Geocoding key.
 *
 * Postal codes are matched by NUMERIC RANGE rather than by regex. The earlier
 * pattern-based version failed on perfectly ordinary codes — 1632 (Ekurhuleni)
 * matched nothing at all and the family was told "we couldn't find that place"
 * for a valid Gauteng address. Ranges follow the South African allocation, so
 * every four-digit code in the country now lands somewhere sensible.
 */
type Anchor = { label: string; at: LatLng };

const CITIES: { names: RegExp; anchor: Anchor }[] = [
  { names: /polokwane|pietersburg|seshego/i, anchor: { label: "Polokwane, Limpopo", at: { lat: -23.9045, lng: 29.4689 } } },
  { names: /johannesburg|joburg|jhb|sandton|soweto|randburg|midrand|rosebank/i, anchor: { label: "Johannesburg, Gauteng", at: { lat: -26.2041, lng: 28.0473 } } },
  { names: /pretoria|tshwane|centurion|hatfield|menlyn/i, anchor: { label: "Pretoria, Gauteng", at: { lat: -25.7479, lng: 28.2293 } } },
  { names: /germiston|boksburg|benoni|springs|kempton|edenvale|ekurhuleni|alberton|brakpan/i, anchor: { label: "Ekurhuleni, Gauteng", at: { lat: -26.2200, lng: 28.2400 } } },
  { names: /roodepoort|krugersdorp|randfontein|mogale/i, anchor: { label: "West Rand, Gauteng", at: { lat: -26.1625, lng: 27.8725 } } },
  { names: /cape town|kaapstad|bellville|claremont|wynberg|khayelitsha/i, anchor: { label: "Cape Town, Western Cape", at: { lat: -33.9249, lng: 18.4241 } } },
  { names: /durban|ethekwini|pinetown|umlazi|chatsworth/i, anchor: { label: "Durban, KwaZulu-Natal", at: { lat: -29.8587, lng: 31.0218 } } },
  { names: /bloemfontein|mangaung/i, anchor: { label: "Bloemfontein, Free State", at: { lat: -29.0852, lng: 26.1596 } } },
  { names: /gqeberha|port elizabeth|nelson mandela bay/i, anchor: { label: "Gqeberha, Eastern Cape", at: { lat: -33.9608, lng: 25.6022 } } },
  { names: /east london|buffalo city/i, anchor: { label: "East London, Eastern Cape", at: { lat: -33.0153, lng: 27.9116 } } },
  { names: /nelspruit|mbombela/i, anchor: { label: "Mbombela, Mpumalanga", at: { lat: -25.4753, lng: 30.9694 } } },
  { names: /kimberley|sol plaatje/i, anchor: { label: "Kimberley, Northern Cape", at: { lat: -28.7282, lng: 24.7499 } } },
  { names: /mahikeng|mafikeng|rustenburg|potchefstroom/i, anchor: { label: "North West", at: { lat: -25.8560, lng: 25.6403 } } },
];

/** South African postal-code allocation, low-high inclusive. */
const POSTAL_RANGES: { from: number; to: number; anchor: Anchor }[] = [
  { from: 1,    to: 299,  anchor: { label: "Pretoria, Gauteng",        at: { lat: -25.7479, lng: 28.2293 } } },
  { from: 300,  to: 499,  anchor: { label: "North West",               at: { lat: -25.8560, lng: 25.6403 } } },
  { from: 500,  to: 699,  anchor: { label: "Limpopo",                  at: { lat: -23.9045, lng: 29.4689 } } },
  { from: 700,  to: 999,  anchor: { label: "Polokwane, Limpopo",       at: { lat: -23.9045, lng: 29.4689 } } },
  { from: 1000, to: 1399, anchor: { label: "Mpumalanga",               at: { lat: -25.4753, lng: 30.9694 } } },
  { from: 1400, to: 1699, anchor: { label: "Ekurhuleni, Gauteng",      at: { lat: -26.2200, lng: 28.2400 } } },
  { from: 1700, to: 1999, anchor: { label: "West Rand, Gauteng",       at: { lat: -26.1625, lng: 27.8725 } } },
  { from: 2000, to: 2199, anchor: { label: "Johannesburg, Gauteng",    at: { lat: -26.2041, lng: 28.0473 } } },
  { from: 2200, to: 2999, anchor: { label: "North West",               at: { lat: -25.8560, lng: 25.6403 } } },
  { from: 3000, to: 3999, anchor: { label: "KwaZulu-Natal",            at: { lat: -29.8587, lng: 31.0218 } } },
  { from: 4000, to: 4099, anchor: { label: "Durban, KwaZulu-Natal",    at: { lat: -29.8587, lng: 31.0218 } } },
  { from: 4100, to: 4999, anchor: { label: "KwaZulu-Natal",            at: { lat: -29.8587, lng: 31.0218 } } },
  { from: 5000, to: 5999, anchor: { label: "Eastern Cape",             at: { lat: -33.0153, lng: 27.9116 } } },
  { from: 6000, to: 6499, anchor: { label: "Gqeberha, Eastern Cape",   at: { lat: -33.9608, lng: 25.6022 } } },
  { from: 6500, to: 6999, anchor: { label: "Western Cape",             at: { lat: -33.9249, lng: 18.4241 } } },
  { from: 7000, to: 7999, anchor: { label: "Cape Town, Western Cape",  at: { lat: -33.9249, lng: 18.4241 } } },
  { from: 8000, to: 8099, anchor: { label: "Cape Town, Western Cape",  at: { lat: -33.9249, lng: 18.4241 } } },
  { from: 8100, to: 8999, anchor: { label: "Northern Cape",            at: { lat: -28.7282, lng: 24.7499 } } },
  { from: 9000, to: 9999, anchor: { label: "Free State",               at: { lat: -29.0852, lng: 26.1596 } } },
];

function postalAnchor(text: string): Anchor | null {
  const code = text.match(/\b(\d{4})\b/)?.[1];
  if (!code) return null;
  const n = Number(code);
  return POSTAL_RANGES.find((r) => n >= r.from && n <= r.to)?.anchor ?? null;
}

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

    // A named place is more specific than a postal range, so try it first.
    const byName = CITIES.find((c) => c.names.test(q));
    if (byName) return { label: byName.anchor.label, location: byName.anchor.at };

    const byCode = postalAnchor(q);
    if (byCode) return { label: byCode.label, location: byCode.at };

    return null;
  }
}
