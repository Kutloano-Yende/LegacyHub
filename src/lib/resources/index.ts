import { DemoResourceProvider } from "@/lib/resources/demo-provider";
import { LiveResourceProvider } from "@/lib/resources/live-provider";
import type { NearbyResource, ResourceProvider, ResourceQuery } from "@/lib/resources/types";

export * from "@/lib/resources/types";
export * from "@/lib/resources/ranking";

/**
 * Tries live data first and falls back to demo, never mixing silently: each
 * resource carries its own `source`, and the caller reports which was used so
 * the UI can say so out loud.
 */
export class ResourceService {
  private live = new LiveResourceProvider();
  private demo = new DemoResourceProvider();

  /** Which provider answered last — drives the "Demo data" badge. */
  lastSource: "live" | "demo" = "demo";

  async search(query: ResourceQuery): Promise<NearbyResource[]> {
    if (this.live.available) {
      const results = await this.live.search(query);
      if (results.length > 0) { this.lastSource = "live"; return results; }
    }
    this.lastSource = "demo";
    return this.demo.search(query);
  }

  async geocode(text: string) {
    if (this.live.available) {
      const hit = await this.live.geocode(text);
      if (hit) { this.lastSource = "live"; return hit; }
    }
    this.lastSource = "demo";
    return this.demo.geocode(text);
  }

  get liveAvailable() { return this.live.available; }
}

export const resourceService = new ResourceService();
export type { ResourceProvider };
