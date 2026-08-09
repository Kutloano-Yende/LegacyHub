/**
 * Serves the browser Google Maps key at runtime.
 *
 * The interactive map needs a key that runs in the browser — a DIFFERENT key
 * from GOOGLE_MAPS_SERVER_KEY, restricted by HTTP referrer rather than by API.
 * A browser Maps key is public by design (it is visible in every Google Map on
 * the web), so returning it here is safe; the referrer restriction is what
 * protects it.
 *
 * Reading it at runtime rather than as a VITE_ variable means it is never baked
 * into the client bundle and the server key is never anywhere near the browser.
 * When it is not set, the map degrades to the resource list — the endpoint says
 * so plainly instead of erroring.
 */
export const config = { runtime: "edge" };

export default async function handler(): Promise<Response> {
  const key = process.env.GOOGLE_MAPS_BROWSER_KEY;

  const body = key
    ? { configured: true, key, mapId: process.env.GOOGLE_MAPS_MAP_ID ?? null }
    : { configured: false };

  return new Response(JSON.stringify(body), {
    status: 200,
    headers: {
      "content-type": "application/json",
      // The key rotates rarely and is public; a short cache spares repeat calls
      // without pinning a stale value for long.
      "cache-control": "public, max-age=300",
    },
  });
}
