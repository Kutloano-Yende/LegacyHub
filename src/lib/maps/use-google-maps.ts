import { useEffect, useState } from "react";

/**
 * Loads the Google Maps JavaScript API exactly once for the whole app.
 *
 * The key comes from /api/maps-config at runtime, so it is never in the bundle
 * and the server key is never exposed. If no key is configured, or the script
 * fails to load, the status becomes "unavailable" and the caller falls back to
 * the resource list — the map is an enhancement, never a dependency.
 *
 * Readiness is judged by whether google.maps.Map is actually a constructor, not
 * merely whether google.maps exists: with loading=async the constructors are
 * lazy and must be pulled in with importLibrary first. A failed attempt is not
 * cached permanently, so a transient hiccup on first load can't latch the whole
 * SPA session into the fallback.
 */

type MapsStatus = "loading" | "ready" | "unavailable";
type MapsNS = { importLibrary?: (n: string) => Promise<unknown>; Map?: unknown };
type GoogleWindow = typeof globalThis & { google?: { maps?: MapsNS } };

let loadPromise: Promise<boolean> | null = null;

function mapReady(): boolean {
  return typeof (window as GoogleWindow).google?.maps?.Map === "function";
}

async function ensureMaps(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (mapReady()) return true;

  let cfg: { configured?: boolean; key?: string };
  try {
    cfg = (await (await fetch("/api/maps-config")).json()) as typeof cfg;
  } catch {
    return false;
  }
  if (!cfg.configured || !cfg.key) return false;
  const key = cfg.key;

  // Inject the script once. If it is already present we don't wait on a load
  // event that may have fired already — we fall straight through to the
  // importLibrary + constructor check below.
  if (!document.getElementById("google-maps-js")) {
    await new Promise<void>((resolve) => {
      const script = document.createElement("script");
      script.id = "google-maps-js";
      const params = new URLSearchParams({ key, libraries: "marker", loading: "async", v: "weekly" });
      script.src = `https://maps.googleapis.com/maps/api/js?${params.toString()}`;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => resolve(); // resolve either way; the check below is the truth
      document.head.appendChild(script);
    });
  }

  // With loading=async, the bootstrap defines google.maps.importLibrary a beat
  // AFTER the script's load event fires, and google.maps.Map only exists once
  // that library is imported. Checking once at load time raced both of those and
  // wrongly reported failure. Poll (bounded) until the constructor is genuinely
  // usable, importing the libraries as soon as importLibrary appears.
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    if (mapReady()) return true;
    const g = (window as GoogleWindow).google;
    if (g?.maps?.importLibrary) {
      try {
        await g.maps.importLibrary("maps");
        await g.maps.importLibrary("marker");
      } catch {
        // transient; the loop will try again until the deadline
      }
      if (mapReady()) return true;
    }
    await new Promise((r) => setTimeout(r, 150));
  }

  return mapReady();
}

export function useGoogleMaps(): { status: MapsStatus } {
  const [status, setStatus] = useState<MapsStatus>(() => (mapReady() ? "ready" : "loading"));

  useEffect(() => {
    let cancelled = false;
    if (status === "ready") return;

    loadPromise ??= ensureMaps();
    void loadPromise.then((ok) => {
      if (cancelled) return;
      setStatus(ok ? "ready" : "unavailable");
      // Don't cache a failure for the life of the session: clearing it lets a
      // later mount (or a fixed config) try again instead of being stuck.
      if (!ok) loadPromise = null;
    });

    return () => { cancelled = true; };
  }, [status]);

  return { status };
}

/** Test seam: lets a test reset the memoised loader between cases. */
export function __resetMapsLoaderForTests() {
  loadPromise = null;
}
