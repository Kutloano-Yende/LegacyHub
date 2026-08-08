import { useState } from "react";
import { Compass, MapPin, Navigation, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { useGeolocation } from "@/lib/use-geolocation";
import {
  resourceService, rankForStage, directionsUrl, formatDistance, kindsForStage,
  type NearbyResource,
} from "@/lib/resources";

/**
 * The Dashboard's compact "find help near you" card.
 *
 * Deliberately shows at most two resources and hands off to /nearby for the
 * full map. A dashboard that turns into a map application stops being a
 * dashboard, and this page is the one place a family should be able to glance
 * at and understand in five seconds.
 */
export function NearbyCard({ stageTitle, className }: { stageTitle: string; className?: string }) {
  const geo = useGeolocation();
  const [resources, setResources] = useState<NearbyResource[]>([]);
  const [loading, setLoading] = useState(false);

  async function findNearby() {
    geo.request();
  }

  // Load as soon as a position arrives, without a second click.
  if (geo.position && resources.length === 0 && !loading) {
    setLoading(true);
    void resourceService
      .search({ near: geo.position, kinds: kindsForStage(stageTitle), limit: 10 })
      .then((found) => { setResources(found); setLoading(false); });
  }

  const { recommended, other } = rankForStage(resources, stageTitle);
  const top = [...recommended, ...other].slice(0, 2);

  return (
    <Card className={className}>
      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow">Find help near you</p>
          {resources.length > 0 && resources[0].source === "demo" && (
            <StatusBadge tone="neutral">Demo</StatusBadge>
          )}
        </div>

        {!geo.position ? (
          <>
            <p className="mt-2 text-[12.5px] leading-5 text-black/55">
              We'll show the offices your current stage needs, nearest first.
            </p>
            <Button size="sm" className="mt-4 w-full" onClick={findNearby} disabled={geo.status === "prompting"}>
              <Compass size={14} /> {geo.status === "prompting" ? "Asking…" : "Use my location"}
            </Button>
            {geo.message && (
              <p className="mt-2.5 text-[11.5px] leading-4 text-black/50">
                {geo.message}{" "}
                <Link to="/nearby" className="font-semibold text-harbor-600 hover:underline">Search by place</Link>
              </p>
            )}
          </>
        ) : loading ? (
          <p className="mt-3 text-[12.5px] text-black/50">Looking near {geo.label}…</p>
        ) : top.length === 0 ? (
          <p className="mt-3 text-[12.5px] text-black/50">
            Nothing found in range.{" "}
            <Link to="/nearby" className="font-semibold text-harbor-600 hover:underline">Try another place</Link>
          </p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {top.map((r) => (
              <div key={r.id} className="rounded-2xl border border-black/[.07] p-3">
                <p className="text-[13px] font-semibold leading-5">{r.name}</p>
                <p className="record mt-0.5 text-[10.5px] text-black/45">
                  <MapPin size={10} className="mr-1 inline" />{formatDistance(r.distanceMeters)} away
                </p>
                <div className="mt-2.5 flex gap-2">
                  <Button size="sm" variant="outline" className="flex-1" asChild>
                    <Link to="/nearby">View map</Link>
                  </Button>
                  <a
                    href={directionsUrl(r, geo.position!)}
                    target="_blank" rel="noreferrer noopener"
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-harbor-600 px-3 py-2 text-[12px] font-semibold text-white transition hover:bg-harbor-900"
                  >
                    <Navigation size={12} /> Directions
                  </a>
                </div>
              </div>
            ))}
            <Link to="/nearby" className="block pt-1 text-center text-[12px] font-semibold text-harbor-600 hover:underline">
              See everything nearby
            </Link>
          </div>
        )}
      </div>
    </Card>
  );
}

/** Compact prompt into the Family Guide, with voice offered up front. */
export function AskCard({ className }: { className?: string }) {
  return (
    <Card className={className}>
      <div className="p-5">
        <p className="eyebrow">Ask LegacyHub</p>
        <p className="mt-2 font-display text-[15px] font-semibold leading-6">
          How can I help with your next step?
        </p>
        <p className="mt-1.5 text-[12.5px] leading-5 text-black/55">
          Ask about documents, timing, or what an institution's reply means.
        </p>
        <div className="mt-4 flex gap-2">
          <Button size="sm" variant="outline" className="flex-1" asChild>
            <Link to="/guide?voice=1">🎙 Speak</Link>
          </Button>
          <Button size="sm" className="flex-1" asChild>
            <Link to="/guide"><Sparkles size={13} /> Ask</Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}
