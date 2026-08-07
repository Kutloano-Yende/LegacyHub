import { Heart } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export function Brand({ light = false }: { light?: boolean }) {
  return <Link to="/" className={cn("flex items-center gap-2.5 font-display text-lg font-bold tracking-[-.04em]", light && "text-white")}><span className={cn("grid size-9 place-items-center rounded-xl text-white", light ? "bg-white/15 ring-1 ring-white/20" : "bg-sage-900")}><Heart size={17} fill="currentColor"/></span>LegacyHub</Link>;
}
