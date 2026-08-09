import type { OrgKind } from "@/lib/use-portal";

/**
 * Marker colour per institution type.
 *
 * Kept to a small, harmonious set drawn from the LegacyHub palette rather than a
 * zoo of custom icons — the map should read as calm, not busy. Recommended and
 * selected states are handled separately (see pinSvg), so these are the resting
 * colours only.
 */
const KIND_COLOR: Record<OrgKind, string> = {
  home_affairs: "#1d3e52",     // harbor
  masters_office: "#2a5570",   // harbor-500
  bank: "#3e7186",             // harbor-400
  retirement_fund: "#5c7a52",  // fynbos
  insurer: "#4a6442",          // fynbos-600
  employer: "#7e9a72",         // fynbos-400
  funeral_provider: "#8a6c44", // warm brown
  conveyancer: "#a15d39",      // ember-600
  attorney: "#bc7047",         // ember
};

const RECOMMENDED_COLOR = "#bc7047"; // ember — matches the list highlight
const SELECTED_STROKE = "#ffffff";

export function markerColor(kind: OrgKind, recommended: boolean): string {
  return recommended ? RECOMMENDED_COLOR : KIND_COLOR[kind];
}

/**
 * A teardrop pin as an SVG data URI. Selected pins are larger with a white ring,
 * so the focused resource is obvious without animation the whole time.
 */
export function pinSvg(color: string, selected: boolean): string {
  const stroke = selected ? SELECTED_STROKE : "rgba(0,0,0,0.15)";
  const strokeWidth = selected ? 2.5 : 1;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="42" viewBox="0 0 32 42">
    <path d="M16 1C8.3 1 2 7.1 2 14.6 2 24.5 16 41 16 41s14-16.5 14-26.4C30 7.1 23.7 1 16 1z"
      fill="${color}" stroke="${stroke}" stroke-width="${strokeWidth}"/>
    <circle cx="16" cy="14.5" r="5" fill="#ffffff"/>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

/** The user's own position — a blue dot, deliberately unlike the institution pins. */
export function userDotSvg(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22">
    <circle cx="11" cy="11" r="9" fill="#2C6FEA" fill-opacity="0.18"/>
    <circle cx="11" cy="11" r="5" fill="#2C6FEA" stroke="#ffffff" stroke-width="2"/>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}
