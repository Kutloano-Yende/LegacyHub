/**
 * Google Places proxy.
 *
 * The Places key stays in the server environment. The browser calls this
 * same-origin endpoint, so no key ever reaches the client bundle — which is
 * checked by a test that greps the built assets.
 *
 * Returns 501 when unconfigured so the client can fall back to demo data
 * cleanly, rather than showing an error for something the user cannot fix.
 */
export const config = { runtime: "edge" };

type Body = { query?: string; lat?: number; lng?: number; radiusMeters?: number };

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== "POST") {
    return json({ error: "Use POST." }, 405);
  }

  const key = process.env.GOOGLE_MAPS_SERVER_KEY;
  if (!key) {
    return json({ error: "Places is not configured on this deployment.", configured: false }, 501);
  }

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return json({ error: "Invalid JSON body." }, 400);
  }

  const { query, lat, lng, radiusMeters = 25_000 } = body;
  if (!query || typeof lat !== "number" || typeof lng !== "number") {
    return json({ error: "query, lat and lng are required." }, 400);
  }
  // Guard against a malformed client sending nonsense coordinates.
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return json({ error: "Coordinates out of range." }, 400);
  }

  try {
    const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "X-Goog-Api-Key": key,
        // Field mask keeps the response — and the bill — to what we render.
        "X-Goog-FieldMask": [
          "places.id",
          "places.displayName",
          "places.formattedAddress",
          "places.location",
          "places.currentOpeningHours.openNow",
        ].join(","),
      },
      body: JSON.stringify({
        textQuery: query,
        maxResultCount: 10,
        locationBias: {
          circle: { center: { latitude: lat, longitude: lng }, radius: Math.min(radiusMeters, 50_000) },
        },
      }),
    });

    if (!res.ok) {
      return json({ error: `Places request failed (${res.status}).`, results: [] }, 502);
    }

    const data = (await res.json()) as {
      places?: {
        id: string;
        displayName?: { text?: string };
        formattedAddress?: string;
        location?: { latitude: number; longitude: number };
        currentOpeningHours?: { openNow?: boolean };
      }[];
    };

    const results = (data.places ?? [])
      .filter((p) => p.location)
      .map((p) => ({
        id: p.id,
        name: p.displayName?.text ?? "Unnamed place",
        address: p.formattedAddress ?? "",
        location: { lat: p.location!.latitude, lng: p.location!.longitude },
        openNow: p.currentOpeningHours?.openNow ?? null,
        placeId: p.id,
      }));

    return json({ results });
  } catch {
    return json({ error: "Could not reach Places.", results: [] }, 502);
  }
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}
