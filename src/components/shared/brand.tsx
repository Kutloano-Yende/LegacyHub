import { Heart } from "lucide-react";
import { Link } from "react-router-dom";
export function Brand() { return <Link to="/" className="flex items-center gap-2.5 font-display text-lg font-bold tracking-[-.04em]"><span className="grid size-9 place-items-center rounded-xl bg-sage-900 text-white"><Heart size={17} fill="currentColor"/></span>LegacyHub</Link>; }
