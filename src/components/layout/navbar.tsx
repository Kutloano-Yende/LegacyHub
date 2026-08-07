import { FolderLock, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Brand } from "@/components/shared/brand";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";

/** Marketing nav jumps within the landing page; app nav switches surfaces. */
const marketingLinks = [
  { to: "/#how", label: "How it works" },
  { to: "/#journey-preview", label: "The Journey" },
  { to: "/#features", label: "Features" },
  { to: "/#stories", label: "Stories" },
];

const appLinks = [
  { to: "/journey", label: "Recovery Journey" },
  { to: "/dashboard", label: "Dashboard" },
  { to: "/guide", label: "Family Guide" },
  { to: "/documents", label: "Documents" },
  { to: "/benefits", label: "Benefits" },
  { to: "/resources", label: "Resources" },
];

export function Navbar() {
  const { pathname } = useLocation();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const marketing = pathname === "/";
  const [open, setOpen] = useState(false);

  // A route change should never leave the mobile sheet hanging open.
  useEffect(() => setOpen(false), [pathname]);

  async function handleSignOut() {
    const result = await signOut();
    if (!result.error) navigate("/", { replace: true });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-black/[.06] bg-cream/85 backdrop-blur-xl">
      <div className="page-shell flex h-[4.5rem] items-center justify-between gap-6">
        <Brand />

        {marketing ? (
          <nav className="hidden items-center gap-7 lg:flex">
            {marketingLinks.map((link) => (
              <a
                key={link.to}
                href={link.to}
                className="whitespace-nowrap text-sm font-medium text-black/55 transition hover:text-harbor-600"
              >
                {link.label}
              </a>
            ))}
          </nav>
        ) : (
          <nav className="hidden items-center gap-1 lg:flex">
            {appLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  cn(
                    "whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium text-black/55 transition hover:text-ink",
                    isActive && "bg-white text-harbor-600 shadow-sm",
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        )}

        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <>
              <Button variant="ghost" asChild><Link to="/profile">Profile</Link></Button>
              <Button variant="outline" onClick={handleSignOut}>Sign out</Button>
            </>
          ) : (
            <>
              <Button variant="ghost" asChild><Link to="/signin">Sign in</Link></Button>
              <Button asChild><Link to="/start">Start a Journey</Link></Button>
            </>
          )}
        </div>

        <button
          className="grid size-10 place-items-center rounded-full text-ink lg:hidden"
          onClick={() => setOpen(!open)}
          aria-label="Toggle navigation"
          aria-expanded={open}
          aria-controls="mobile-navigation"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {open && (
        <nav id="mobile-navigation" className="border-t border-black/[.06] bg-cream px-4 py-3 lg:hidden">
          {(marketing ? marketingLinks : appLinks).map((link) =>
            marketing ? (
              <a key={link.to} href={link.to} onClick={() => setOpen(false)} className="block rounded-xl px-4 py-3 text-sm font-medium">
                {link.label}
              </a>
            ) : (
              <NavLink key={link.to} to={link.to} className="block rounded-xl px-4 py-3 text-sm font-medium">
                {link.label}
              </NavLink>
            ),
          )}
          {user ? (
            <><Link to="/profile" className="block rounded-xl px-4 py-3 text-sm font-medium">Profile</Link><Button className="mt-2 w-full" variant="outline" onClick={handleSignOut}>Sign out</Button></>
          ) : (
            <Button className="mt-2 w-full" asChild><Link to="/start">Start a Journey</Link></Button>
          )}
          {!user && !marketing && <Link to="/profile?demo=1" className="mt-2 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium"><FolderLock size={15}/> Demo profile</Link>}
        </nav>
      )}
    </header>
  );
}
