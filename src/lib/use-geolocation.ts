import { useCallback, useState } from "react";
import type { LatLng } from "@/lib/resources/types";

export type GeoStatus = "idle" | "prompting" | "granted" | "denied" | "unavailable" | "error";

export type GeoState = {
  status: GeoStatus;
  position: LatLng | null;
  /** Human label — either "Your location" or whatever the family typed. */
  label: string | null;
  message: string | null;
};

/**
 * Browser geolocation, with the denied path treated as a first-class outcome
 * rather than an error.
 *
 * A family that declines to share their location has done nothing wrong, and
 * plenty of people are on a borrowed phone or a desktop with no GPS. The manual
 * search is the equal alternative, not a consolation prize — so `denied` carries
 * a message that points at it instead of asking them to reconsider.
 *
 * Coordinates are held in component state only. Nothing here writes to Supabase.
 */
export function useGeolocation() {
  const [state, setState] = useState<GeoState>({
    status: "idle", position: null, label: null, message: null,
  });

  const request = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setState({
        status: "unavailable", position: null, label: null,
        message: "This browser can't share a location. Search by suburb or city instead.",
      });
      return;
    }

    setState((s) => ({ ...s, status: "prompting", message: null }));

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setState({
          status: "granted",
          position: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          label: "Your location",
          message: null,
        });
      },
      (err) => {
        // 1 PERMISSION_DENIED, 2 POSITION_UNAVAILABLE, 3 TIMEOUT
        if (err.code === 1) {
          setState({
            status: "denied", position: null, label: null,
            message: "No problem — you can search by suburb, city or postal code instead.",
          });
          return;
        }
        setState({
          status: err.code === 3 ? "error" : "unavailable",
          position: null, label: null,
          message: err.code === 3
            ? "Finding your location took too long. Try again, or search by suburb."
            : "We couldn't work out where you are. Search by suburb, city or postal code instead.",
        });
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  }, []);

  /** Manual fallback: adopt a geocoded place as the anchor. */
  const setManual = useCallback((location: LatLng, label: string) => {
    setState({ status: "granted", position: location, label, message: null });
  }, []);

  const clear = useCallback(() => {
    setState({ status: "idle", position: null, label: null, message: null });
  }, []);

  return { ...state, request, setManual, clear };
}
