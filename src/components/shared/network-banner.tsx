import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

/** Makes offline demo behaviour explicit instead of letting users infer it from failed saves. */
export function NetworkBanner() {
  const [offline, setOffline] = useState(() => typeof navigator !== "undefined" && !navigator.onLine);

  useEffect(() => {
    const goOnline = () => setOffline(false);
    const goOffline = () => setOffline(true);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  if (!offline) return null;
  return <div role="status" className="border-b border-ember-500/15 bg-ember-50 px-4 py-2.5 text-center text-xs text-black/60"><span className="inline-flex items-center gap-2"><WifiOff size={14} className="text-ember-500"/> You’re offline. LegacyHub is showing its built-in demo; changes won’t be saved until you reconnect.</span></div>;
}
