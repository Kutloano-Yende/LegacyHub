import { useEffect, useRef } from "react";
import type { NearbyResource } from "@/lib/resources";
import { markerColor, pinSvg, userDotSvg } from "@/lib/maps/marker-style";

/// <reference types="google.maps" />

type LatLng = { lat: number; lng: number };

/**
 * The interactive map surface.
 *
 * One map instance for the life of the page. Markers are diffed against the
 * resource list rather than rebuilt, the user's own position gets a distinct
 * dot, and selection is two-way: clicking a marker calls onSelect, and a change
 * to `selectedId` from the list pans and opens the matching marker. Resources
 * without valid coordinates are never given a marker.
 *
 * This component assumes google.maps is already loaded — the parent gates on
 * that and shows the list-only fallback otherwise.
 */
export function ResourceMap({
  resources,
  userLocation,
  selectedId,
  recommendedIds,
  onSelect,
  className,
}: {
  resources: NearbyResource[];
  userLocation: LatLng | null;
  selectedId: string | null;
  recommendedIds: Set<string>;
  onSelect: (r: NearbyResource) => void;
  className?: string;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);
  const markers = useRef<Map<string, google.maps.Marker>>(new Map());
  const userMarker = useRef<google.maps.Marker | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  const hasCoords = (r: NearbyResource) =>
    Number.isFinite(r.location?.lat) && Number.isFinite(r.location?.lng);

  // --- Create the map once ---
  useEffect(() => {
    if (!el.current || map.current) return;
    // Safety net: a Google Maps failure must degrade, never blank the page. If
    // map creation throws, we leave map.current null and the surrounding page
    // keeps working (the list is a full peer, not a fallback).
    try {
    map.current = new google.maps.Map(el.current, {
      center: userLocation ?? { lat: -29.0, lng: 25.0 }, // roughly centre of SA
      zoom: userLocation ? 12 : 5,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
      clickableIcons: false,
      // A restrained, warm map style so it reads as part of LegacyHub.
      styles: [
        { elementType: "geometry", stylers: [{ color: "#f4f1ea" }] },
        { elementType: "labels.text.fill", stylers: [{ color: "#5c6355" }] },
        { elementType: "labels.text.stroke", stylers: [{ color: "#faf8f4" }] },
        { featureType: "water", elementType: "geometry", stylers: [{ color: "#cdd9dd" }] },
        { featureType: "road", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
        { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
        { featureType: "transit", stylers: [{ visibility: "off" }] },
      ],
    });
    } catch {
      map.current = null;
    }
  }, [userLocation]);

  // --- User location marker ---
  useEffect(() => {
    if (!map.current) return;
    if (!userLocation) {
      userMarker.current?.setMap(null);
      userMarker.current = null;
      return;
    }
    if (!userMarker.current) {
      userMarker.current = new google.maps.Marker({
        map: map.current,
        title: "Your location",
        zIndex: 1000,
        icon: { url: userDotSvg(), scaledSize: new google.maps.Size(22, 22), anchor: new google.maps.Point(11, 11) },
      });
    }
    userMarker.current.setPosition(userLocation);
  }, [userLocation]);

  // --- Resource markers, diffed against the current list ---
  useEffect(() => {
    if (!map.current) return;
    const live = new Set<string>();

    for (const r of resources) {
      if (!hasCoords(r)) continue;
      live.add(r.id);
      const recommended = recommendedIds.has(r.id);
      const selected = selectedId === r.id;
      const color = markerColor(r.kind, recommended);
      const size = selected ? 44 : 34;

      let marker = markers.current.get(r.id);
      if (!marker) {
        marker = new google.maps.Marker({
          map: map.current,
          position: r.location,
          title: r.name,
        });
        marker.addListener("click", () => onSelectRef.current(r));
        markers.current.set(r.id, marker);
      }
      marker.setIcon({
        url: pinSvg(color, selected),
        scaledSize: new google.maps.Size(size, size * 1.31),
        anchor: new google.maps.Point(size / 2, size * 1.31),
      });
      marker.setZIndex(selected ? 999 : recommended ? 500 : 100);
    }

    // Drop markers for resources no longer in the list.
    for (const [id, marker] of markers.current) {
      if (!live.has(id)) { marker.setMap(null); markers.current.delete(id); }
    }
  }, [resources, selectedId, recommendedIds]);

  // Fit bounds only when the *set* of places changes, not on every render — a
  // re-fetch of the same places shouldn't yank the map from under the user. The
  // id signature is the honest dependency here, extracted so the linter can see it.
  const idSignature = resources.map((r) => r.id).join(",");
  useEffect(() => {
    if (!map.current) return;
    const points = resources.filter(hasCoords);
    if (points.length === 0) return;

    const bounds = new google.maps.LatLngBounds();
    for (const r of points) bounds.extend(r.location);
    if (userLocation) bounds.extend(userLocation);

    if (points.length === 1 && !userLocation) {
      map.current.setCenter(points[0].location);
      map.current.setZoom(14);
    } else {
      map.current.fitBounds(bounds, 64);
      // fitBounds over-zooms on a tight cluster — a few offices in one suburb
      // can jump to street level. Cap it once the fit settles so the family
      // always sees the surrounding area, not a single rooftop.
      const m = map.current;
      const once = google.maps.event.addListenerOnce(m, "idle", () => {
        if ((m.getZoom() ?? 0) > 14) m.setZoom(14);
      });
      void once;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on idSignature, not object identity, by design
  }, [idSignature, userLocation]);

  // --- Pan to the selected resource from the list ---
  useEffect(() => {
    if (!map.current || !selectedId) return;
    const r = resources.find((x) => x.id === selectedId);
    if (!r || !hasCoords(r)) return;
    map.current.panTo(r.location);
    if ((map.current.getZoom() ?? 0) < 13) map.current.setZoom(14);
  }, [selectedId, resources]);

  return (
    <div
      ref={el}
      className={className}
      role="application"
      aria-label="Map of nearby institutions"
    />
  );
}
