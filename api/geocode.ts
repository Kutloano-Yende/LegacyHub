/**
 * Geocoding proxy for the manual location fallback — used when a family denies
 * or cannot use browser location and types a suburb, city or postal code.
 *
 * Biased to South Africa, since every institution in this product is South
 * African and an unbiased search would happily return Durban, North Carolina.
 */
export const config = { runtime: "edge" };

export default async function handler(req: Request): Promise<Response> {
  const key = process.env.GOOGLE_MAPS_SERVER_KEY;
  if (!key) {
    return json({ error: "Geocoding is not configured on this deployment.", configured: false }, 501);
  }

  const q = new URL(req.url).searchParams.get("q")?.trim();
  if (!q) return json({ error: "q is required." }, 400);
  if (q.length > 120) return json({ error: "Search text is too long." }, 400);

  try {
    const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
    url.searchParams.set("address", q);
    url.searchParams.set("components", "country:ZA");
    url.searchParams.set("key", key);

    const res = await fetch(url);
    if (!res.ok) return json({ error: `Geocoding failed (${res.status}).` }, 502);

    // The Geocoding API answers 200 even when it refuses the request — the real
    // outcome is in `status`. Swallowing that turned "the API isn't enabled" into
    // a misleading "no match", which cost real diagnosis time.
    const data = (await res.json()) as {
      status?: string;
      error_message?: string;
      results?: { formatted_address?: string; geometry?: { location?: { lat: number; lng: number } } }[];
    };

    if (data.status && data.status !== "OK" && data.status !== "ZERO_RESULTS") {
      // Log and surface the provider's reason. Google's status names the fault
      // (REQUEST_DENIED, OVER_QUERY_LIMIT) and its error_message says precisely
      // why — "not authorized to use this API", "referer restrictions", etc. It
      // contains no key or personal data, and it turns "it's broken" into an
      // exact, actionable diagnosis.
      const detail = data.error_message?.slice(0, 200);
      console.log(JSON.stringify({ at: "api/geocode", outcome: "provider_refused", status: data.status, detail }));
      return json({
        error: "Location search is unavailable right now.",
        providerStatus: data.status,
        providerMessage: detail ?? null,
      }, 502);
    }

    const hit = data.results?.[0];
    if (!hit?.geometry?.location) return json({ error: "No match." }, 404);

    return json({
      label: hit.formatted_address ?? q,
      location: { lat: hit.geometry.location.lat, lng: hit.geometry.location.lng },
    });
  } catch {
    return json({ error: "Could not reach the geocoder." }, 502);
  }
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}
