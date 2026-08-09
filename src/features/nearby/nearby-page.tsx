import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import {
  Building2, Clock, Compass, ExternalLink, Info, LocateFixed, MapPin, Navigation, Search, ShieldCheck,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeading } from "@/components/shared/page-heading";
import { StatusBadge } from "@/components/shared/status-badge";
import { useJourney } from "@/lib/use-journey";
import { useGeolocation } from "@/lib/use-geolocation";
import { useGoogleMaps } from "@/lib/maps/use-google-maps";
import { ResourceMap } from "@/features/nearby/resource-map";
import {
  resourceService, rankForStage, directionsUrl, formatDistance, KIND_LABEL, kindsForStage,
  type NearbyResource,
} from "@/lib/resources";
import { journeyProgress } from "@/lib/progress";
import { cn } from "@/lib/utils";

export function NearbyPage() {
  const [params] = useSearchParams();
  const journey = useJourney(params.get("id"));
  const geo = useGeolocation();
  const maps = useGoogleMaps();

  const [resources, setResources] = useState<NearbyResource[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [searchError, setSearchError] = useState<string | null>(null);
  const [selected, setSelected] = useState<NearbyResource | null>(null);
  const [sourceUsed, setSourceUsed] = useState<"live" | "demo">("demo");

  const progress = journeyProgress(journey.steps);
  const currentStage = journey.steps[progress.currentIndex];
  const stageTitle = currentStage?.title ?? "";

  const load = useCallback(async (at: { lat: number; lng: number }) => {
    setLoading(true);
    const found = await resourceService.search({ near: at, kinds: kindsForStage(stageTitle), limit: 30 });
    const broad = found.length >= 6 ? [] : await resourceService.search({ near: at, limit: 20 });
    const merged = [...found];
    for (const r of broad) if (!merged.some((m) => m.id === r.id)) merged.push(r);
    setResources(merged);
    setSourceUsed(resourceService.lastSource);
    setSelected(null);
    setLoading(false);
  }, [stageTitle]);

  useEffect(() => {
    if (geo.position) void load(geo.position);
  }, [geo.position, load]);

  const { recommended, other } = useMemo(
    () => rankForStage(resources, stageTitle),
    [resources, stageTitle],
  );

  // The map needs a fast membership test for the highlight; keep it stable.
  const recommendedIds = useMemo(() => new Set(recommended.map((r) => r.id)), [recommended]);

  async function onManualSearch(e: FormEvent) {
    e.preventDefault();
    const q = searchText.trim();
    if (!q) { setSearchError("Type a suburb, city or postal code."); return; }
    setSearchError(null);
    setLoading(true);
    const hit = await resourceService.geocode(q);
    setLoading(false);
    if (!hit) {
      setSearchError("We couldn't find that place. Try a nearby city or a postal code.");
      return;
    }
    geo.setManual(hit.location, hit.label);
  }

  const hasPosition = Boolean(geo.position);
  const mapReady = maps.status === "ready";
  const mapUnavailable = maps.status === "unavailable";

  return (
    <div className="page-shell py-8 sm:py-12">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge tone="sage">LegacyHub Nearby</StatusBadge>
        {journey.isDemo && <StatusBadge tone="neutral">Example estate</StatusBadge>}
      </div>

      <div className="mt-4">
        <PageHeading
          eyebrow="Find help near you"
          title="The offices that matter for where you are now."
          description="We show what your current stage actually needs first, then everything else in range."
        />
      </div>

      {/* Map-first: map takes the main column on desktop, sits on top on mobile. */}
      <div className="mt-8 grid gap-5 lg:grid-cols-[1.7fr_1fr]">
        {/* ---------- Map (or its fallback) ---------- */}
        <div className="order-1 lg:sticky lg:top-24 lg:self-start">
          <Card className="relative overflow-hidden p-0">
            <div className="relative h-[46vh] min-h-[320px] w-full lg:h-[calc(100vh-11rem)]">
              {mapReady ? (
                <>
                  <ResourceMap
                    className="absolute inset-0 h-full w-full"
                    resources={resources}
                    userLocation={geo.position}
                    selectedId={selected?.id ?? null}
                    recommendedIds={recommendedIds}
                    onSelect={setSelected}
                  />

                  {/* Prompt overlay until a location is chosen. */}
                  {!hasPosition && (
                    <div className="absolute inset-0 grid place-items-center bg-cream/70 backdrop-blur-[2px]">
                      <div className="max-w-xs rounded-2xl bg-white p-6 text-center shadow-card">
                        <span className="mx-auto grid size-11 place-items-center rounded-2xl bg-harbor-50 text-harbor-600">
                          <MapPin size={20} />
                        </span>
                        <h2 className="mt-4 font-display text-lg font-semibold">Allow LegacyHub to use your location?</h2>
                        <p className="mt-2 text-[12.5px] leading-5 text-black/55">
                          Used once, in your browser, to place you on the map. Never saved to your case.
                        </p>
                        <Button className="mt-4 w-full" onClick={geo.request} disabled={geo.status === "prompting"}>
                          <Compass size={15} /> {geo.status === "prompting" ? "Asking…" : "Use my location"}
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Re-centre control. */}
                  {hasPosition && (
                    <button
                      onClick={geo.request}
                      aria-label="Re-centre on my location"
                      className="absolute bottom-4 right-4 grid size-10 place-items-center rounded-full bg-white text-harbor-600 shadow-lift transition hover:text-harbor-900"
                    >
                      <LocateFixed size={18} />
                    </button>
                  )}

                  {/* Selected place info panel. */}
                  {selected && (
                    <MapInfoPanel
                      r={selected}
                      from={geo.position}
                      recommended={recommendedIds.has(selected.id)}
                      onClose={() => setSelected(null)}
                    />
                  )}
                </>
              ) : (
                <div className="absolute inset-0 grid place-items-center p-8 text-center">
                  <div>
                    <span className="mx-auto grid size-11 place-items-center rounded-2xl bg-harbor-50 text-harbor-600">
                      <MapPin size={20} />
                    </span>
                    <p className="mt-4 text-sm font-semibold">
                      {mapUnavailable ? "Map unavailable right now" : "Loading the map…"}
                    </p>
                    <p className="mx-auto mt-1 max-w-xs text-[12.5px] leading-5 text-black/55">
                      {mapUnavailable
                        ? "You can still browse nearby resources below."
                        : "One moment while we bring up your area."}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* ---------- Controls + list ---------- */}
        <div className="order-2 space-y-4">
          <Card className="p-5">
            <p className="eyebrow">Your location</p>

            {!hasPosition ? (
              <>
                <p className="mt-2 text-[13px] leading-6 text-black/55">
                  Share your location or search a place to see the offices your current stage needs.
                </p>
                <Button className="mt-4 w-full" onClick={geo.request} disabled={geo.status === "prompting"}>
                  <Compass size={15} /> {geo.status === "prompting" ? "Asking your browser…" : "Use my location"}
                </Button>
              </>
            ) : (
              <div className="mt-2 flex items-start justify-between gap-3">
                <div>
                  <p className="text-[13px] font-semibold">{geo.label}</p>
                  <p className="record mt-0.5 text-[10.5px] text-black/45">
                    {geo.position!.lat.toFixed(3)}, {geo.position!.lng.toFixed(3)}
                  </p>
                </div>
                <button onClick={geo.clear} className="text-[12px] font-medium text-black/45 hover:text-ink">Change</button>
              </div>
            )}

            {geo.message && (
              <p className={cn(
                "mt-3 flex items-start gap-2 rounded-xl px-3 py-2.5 text-[12px] leading-5",
                geo.status === "denied" ? "bg-harbor-50 text-black/65" : "bg-ember-50 text-black/65",
              )}>
                <Info size={13} className="mt-0.5 shrink-0" /> {geo.message}
              </p>
            )}

            <form onSubmit={onManualSearch} className="mt-4 border-t border-black/[.06] pt-4">
              <label htmlFor="place" className="block text-[12.5px] font-bold text-ink">Or search by place</label>
              <div className="mt-2 flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-black/35" size={15} />
                  <Input
                    id="place" className="h-11 pl-10" placeholder="Polokwane, 0700, Sandton…"
                    value={searchText} onChange={(e) => setSearchText(e.target.value)}
                    aria-invalid={!!searchError}
                    aria-describedby={searchError ? "place-error" : undefined}
                  />
                </div>
                <Button type="submit" size="icon" className="h-11 w-11" aria-label="Search this place">
                  <Search size={16} />
                </Button>
              </div>
              {searchError && (
                <p id="place-error" role="alert" className="mt-2 text-[11.5px] font-medium text-[#b5544a]">{searchError}</p>
              )}
            </form>
          </Card>

          {hasPosition && (
            <Card className={cn("p-4", sourceUsed === "demo" ? "bg-ember-50 shadow-none" : "bg-fynbos-50 shadow-none")}>
              <p className="flex items-start gap-2 text-[12px] leading-5 text-black/65">
                <ShieldCheck size={13} className="mt-0.5 shrink-0" />
                {sourceUsed === "live"
                  ? "These are live Google Places results."
                  : "Illustrative locations, not verified branch records. Confirm the address with the institution before travelling."}
              </p>
            </Card>
          )}

          {hasPosition && !loading && (
            <>
              {recommended.length > 0 && (
                <section>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="font-display text-lg font-semibold">Recommended for your current stage</h2>
                    <p className="record text-[10.5px] text-black/45">{stageTitle}</p>
                  </div>
                  <div className="mt-3 space-y-3">
                    {recommended.slice(0, 5).map((r) => (
                      <ResourceRow key={r.id} r={r} from={geo.position!} selected={selected?.id === r.id} onSelect={setSelected} highlight />
                    ))}
                  </div>
                </section>
              )}

              {other.length > 0 && (
                <section>
                  <h2 className="font-display text-lg font-semibold">{recommended.length > 0 ? "Also nearby" : "Nearby"}</h2>
                  <div className="mt-3 space-y-3">
                    {other.slice(0, 8).map((r) => (
                      <ResourceRow key={r.id} r={r} from={geo.position!} selected={selected?.id === r.id} onSelect={setSelected} />
                    ))}
                  </div>
                </section>
              )}

              {resources.length === 0 && (
                <Card className="grid min-h-[14rem] place-items-center p-8 text-center">
                  <div>
                    <p className="text-sm font-semibold">Nothing found in range</p>
                    <p className="mt-1 text-[13px] text-black/55">Try a larger town nearby.</p>
                  </div>
                </Card>
              )}
            </>
          )}

          {hasPosition && loading && (
            <Card className="grid min-h-[10rem] place-items-center p-8 text-center">
              <p className="text-sm text-black/55">Looking for help near {geo.label}…</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

/** Compact info panel that floats over the map for the selected place. */
function MapInfoPanel({
  r, from, recommended, onClose,
}: {
  r: NearbyResource;
  from: { lat: number; lng: number } | null;
  recommended: boolean;
  onClose: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="absolute inset-x-3 bottom-3 rounded-2xl bg-white p-4 shadow-lift sm:inset-x-auto sm:left-3 sm:max-w-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[14px] font-semibold leading-5">{r.name}</p>
            {r.source === "demo" && <StatusBadge tone="neutral">Demo</StatusBadge>}
          </div>
          <p className="record mt-1 text-[10.5px] text-black/45">
            {KIND_LABEL[r.kind]} · {formatDistance(r.distanceMeters)} away
          </p>
        </div>
        <button onClick={onClose} aria-label="Close" className="shrink-0 text-[12px] font-medium text-black/40 hover:text-ink">Close</button>
      </div>

      {recommended && r.reason && (
        <p className="mt-2 rounded-lg bg-ember-50 px-2.5 py-1.5 text-[11.5px] leading-4 text-ember-600">{r.reason}</p>
      )}
      <p className="mt-2 text-[12.5px] leading-5 text-black/60">{r.address}</p>
      {r.openNow != null && (
        <p className="record mt-1.5 flex items-center gap-1.5 text-[10.5px] text-black/45">
          <Clock size={11} /> {r.openNow ? "Open now" : "Closed now"}
        </p>
      )}

      <a
        href={directionsUrl(r, from ?? undefined)}
        target="_blank" rel="noreferrer noopener"
        className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-harbor-600 px-3.5 py-2 text-[12.5px] font-semibold text-white transition hover:bg-harbor-900"
      >
        <Navigation size={13} /> Directions
      </a>
    </motion.div>
  );
}

function ResourceRow({
  r, from, selected, onSelect, highlight,
}: {
  r: NearbyResource;
  from: { lat: number; lng: number };
  selected: boolean;
  onSelect: (r: NearbyResource) => void;
  highlight?: boolean;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <Card className={cn(
        "p-4 transition duration-200 ease-settle",
        selected && "border-harbor-600 shadow-lift",
        highlight && !selected && "border-ember-500/25",
      )}>
        <div className="flex flex-wrap items-start gap-3">
          <span className={cn(
            "grid size-10 shrink-0 place-items-center rounded-2xl",
            highlight ? "bg-ember-50 text-ember-600" : "bg-harbor-50 text-harbor-600",
          )}>
            <Building2 size={17} />
          </span>

          <button
            onClick={() => onSelect(r)}
            className="min-w-0 flex-1 text-left"
            aria-pressed={selected}
            aria-label={`${r.name}, ${formatDistance(r.distanceMeters)} away. Show on map.`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[14px] font-semibold leading-5">{r.name}</p>
              {r.source === "demo" && <StatusBadge tone="neutral">Demo</StatusBadge>}
            </div>
            <p className="record mt-1 text-[10.5px] text-black/45">
              {KIND_LABEL[r.kind]} · {formatDistance(r.distanceMeters)} away
            </p>
            {r.reason && <p className="mt-1 text-[11.5px] leading-4 text-ember-600">{r.reason}</p>}
          </button>

          <a
            href={directionsUrl(r, from)}
            target="_blank" rel="noreferrer noopener"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-harbor-600 px-3.5 py-2 text-[12px] font-semibold text-white transition hover:bg-harbor-900"
          >
            <Navigation size={13} /> Directions
          </a>
        </div>

        {selected && (
          <motion.div
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
            className="mt-3 overflow-hidden border-t border-black/[.06] pt-3"
          >
            <p className="text-[12.5px] leading-5 text-black/60">{r.address}</p>
            <div className="record mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10.5px] text-black/45">
              <span className="flex items-center gap-1.5"><MapPin size={11} /> {formatDistance(r.distanceMeters)}</span>
              {r.openNow != null && (
                <span className="flex items-center gap-1.5">
                  <Clock size={11} /> {r.openNow ? "Open now" : "Closed now"}
                </span>
              )}
              {r.phone && <span>{r.phone}</span>}
            </div>
            {r.source === "demo" && (
              <p className="mt-2 text-[11px] leading-4 text-black/45">
                This is an illustrative entry. Confirm the address and hours with the institution before travelling.
              </p>
            )}
            <a
              href={directionsUrl(r, from)} target="_blank" rel="noreferrer noopener"
              className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-semibold text-harbor-600 hover:underline"
            >
              Open in Google Maps <ExternalLink size={12} />
            </a>
          </motion.div>
        )}
      </Card>
    </motion.div>
  );
}
