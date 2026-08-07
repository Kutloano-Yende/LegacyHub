import { ArrowRight, Eye } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

/**
 * Signed-out visitors see a fully populated example estate rather than empty
 * shells. This says so plainly — a demo that pretends to be real data is worse
 * than no demo at all.
 */
export function DemoBanner({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-4 rounded-2xl border border-harbor-600/15 bg-harbor-50 px-5 py-4", className)}>
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-harbor-600">
        <Eye size={16} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-harbor-900">You're viewing an example estate</p>
        <p className="mt-0.5 text-[12px] leading-5 text-black/50">
          Every stage, document and timeline here is demonstration data. Start your own journey to work with real details.
        </p>
      </div>
      <Link
        to="/start"
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-harbor-600 px-4 py-2 text-[12.5px] font-semibold text-white transition hover:bg-harbor-900"
      >
        Start a Journey <ArrowRight size={14} />
      </Link>
    </div>
  );
}
