import { Outlet, useLocation } from "react-router-dom";
import { Navbar } from "./navbar";
import { Brand } from "@/components/shared/brand";
import { NetworkBanner } from "@/components/shared/network-banner";
export function AppLayout() { const { pathname } = useLocation(); const home = pathname === "/"; const immersive = pathname === "/signin" || pathname === "/signup"; return <div className="min-h-screen">{!immersive && <><Navbar/><NetworkBanner/></>}<main><Outlet/></main>{home && <footer className="border-t border-black/[.06] py-10"><div className="page-shell flex flex-col items-center justify-between gap-5 sm:flex-row"><Brand/><p className="text-sm text-black/45">Everything after loss, organised and guided.</p><p className="text-xs text-black/35">© 2026 LegacyHub · Prototype</p></div></footer>}</div>; }
