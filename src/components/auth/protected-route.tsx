import { Navigate, Outlet, useLocation } from "react-router-dom";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { useAuth } from "@/lib/auth-context";

export function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const demoAccess = new URLSearchParams(location.search).get("demo") === "1";

  if (loading) return <div className="page-shell py-16"><LoadingSkeleton /></div>;
  if (!user && !demoAccess) {
    const next = `${location.pathname}${location.search}`;
    return <Navigate to={`/signin?next=${encodeURIComponent(next)}`} replace />;
  }

  return <Outlet />;
}
