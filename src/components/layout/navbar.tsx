import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Brand } from "@/components/shared/brand";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const links = [{ to: "/journey", label: "Recovery Journey" }, { to: "/dashboard", label: "Dashboard" }, { to: "/guide", label: "Family Guide" }, { to: "/resources", label: "Resources" }];
export function Navbar() {
  const [open, setOpen] = useState(false);
  return <header className="sticky top-0 z-40 border-b border-black/[.06] bg-cream/85 backdrop-blur-xl"><div className="page-shell flex h-18 items-center justify-between"><Brand/><nav className="hidden items-center gap-1 md:flex">{links.map(link => <NavLink key={link.to} to={link.to} className={({isActive}) => cn("rounded-full px-3 py-2 text-sm font-medium text-black/55 transition hover:text-ink", isActive && "bg-white text-ink shadow-sm")}>{link.label}</NavLink>)}</nav><div className="hidden items-center gap-2 md:flex"><Button variant="ghost" asChild><Link to="/profile">Profile</Link></Button><Button asChild><Link to="/dashboard">Open recovery case</Link></Button></div><button className="grid size-10 place-items-center rounded-full md:hidden" onClick={() => setOpen(!open)} aria-label="Toggle navigation">{open ? <X/> : <Menu/>}</button></div>{open && <nav className="border-t border-black/[.06] bg-cream px-4 py-4 md:hidden">{links.map(link => <NavLink key={link.to} to={link.to} onClick={() => setOpen(false)} className="block rounded-xl px-4 py-3 text-sm font-medium">{link.label}</NavLink>)}<NavLink to="/profile" className="block rounded-xl px-4 py-3 text-sm font-medium">Profile</NavLink></nav>}</header>;
}
