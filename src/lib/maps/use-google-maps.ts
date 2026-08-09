import { useEffect, useState } from "react";

/**
 * Loads the Google Maps JavaScript API exactly once for the whole app.
 *
 * The key comes from /api/maps-config at runtime, so it is never in the bundle
 * and the server key is never exposed. If no key is configured, or the script
 * fails to load, the status becomes "unavailable" and the caller falls back to
 * the resource list — the map is an enhancement, never a dependency.
 *
 * The load is memoised in a module-level promise so React StrictMode's double
 * mount, or two map instances, can never inject the script twice.
 */

type MapsStatus = "loading" | "ready" | "unavailable";

type GoogleNS = typeof globalThis & { google?: { maps?: unknown } };

let loadPromise: Promise<boolean> | null = null;

async function loadMaps(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if ((window as GoogleNS).google?.maps) return true;

  let cfg: { configured?: boolean; key?: string; mapId?: string | null };
  try {
    const res = await fetch("/api/maps-config");
    cfg = (await res.json()) as typeof cfg;
  } catch {
    return false;
  }
  if (!cfg.configured || !cfg.key) return false;
  const key = cfg.key;

  return new Promise<boolean>((resolve) => {
    const existing = document.getElementById("google-maps-js");
    if (existing) {
      existing.addEventListener("load", () => resolve(true));
      existing.addEventListener("error", () => resolve(false));
      return;
    }

    const script = document.createElement("script");
    script.id = "google-maps-js";
    // `marker` is loaded for richer pins where a Map ID is available; the classic
    // Marker still works without one. `loading=async` is Google's recommended flag.
    const params = new URLSearchParams({ key, libraries: "marker", loading: "async", v: "weekly" });
    script.src = `https://maps.googleapis.com/maps/api/js?${params.toString()}`;
    script.async = true;
    script.onload = () => resolve(Boolean((window as GoogleNS).google?.maps));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

export function useGoogleMaps(): { status: MapsStatus } {
  const [status, setStatus] = useState<MapsStatus>(() =>
    (typeof window !== "undefined" && (window as GoogleNS).google?.maps) ? "ready" : "loading",
  );

  useEffect(() => {
    let cancelled = false;
    if (status === "ready") return;

    loadPromise ??= loadMaps();
    void loadPromise.then((ok) => {
      if (!cancelled) setStatus(ok ? "ready" : "unavailable");
    });

    return () => { cancelled = true; };
  }, [status]);

  return { status };
}

/** Test seam: lets a test reset the memoised loader between cases. */
export function __resetMapsLoaderForTests() {
  loadPromise = null;
}
