import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "@/components/layout/app-layout";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { AuthProvider } from "@/lib/auth-provider";
import { ProtectedRoute } from "@/components/auth/protected-route";

const LandingPage = lazy(() => import("@/features/home/landing-page").then(m => ({ default: m.LandingPage })));
const DashboardPage = lazy(() => import("@/features/dashboard/dashboard-page").then(m => ({ default: m.DashboardPage })));
const JourneyPage = lazy(() => import("@/features/journey/journey-page").then(m => ({ default: m.JourneyPage })));
const StartPage = lazy(() => import("@/features/journey/start-page").then(m => ({ default: m.StartPage })));
const GuidePage = lazy(() => import("@/features/guide/guide-page").then(m => ({ default: m.GuidePage })));
const ResourcesPage = lazy(() => import("@/features/resources/resources-page").then(m => ({ default: m.ResourcesPage })));
const ProfilePage = lazy(() => import("@/features/profile/profile-page").then(m => ({ default: m.ProfilePage })));
const DocumentsPage = lazy(() => import("@/features/documents/documents-page").then(m => ({ default: m.DocumentsPage })));
const BenefitsPage = lazy(() => import("@/features/benefits/benefits-page").then(m => ({ default: m.BenefitsPage })));
const InstitutionPage = lazy(() => import("@/features/institution/institution-page").then(m => ({ default: m.InstitutionPage })));
const NearbyPage = lazy(() => import("@/features/nearby/nearby-page").then(m => ({ default: m.NearbyPage })));
const AuthPage = lazy(() => import("@/features/auth/auth-page").then(m => ({ default: m.AuthPage })));

export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<div className="page-shell py-16"><LoadingSkeleton /></div>}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<LandingPage />} />
            <Route path="signin" element={<AuthPage mode="signin" />} />
            <Route path="signup" element={<AuthPage mode="signup" />} />
            <Route path="start" element={<StartPage />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="journey" element={<JourneyPage />} />
            <Route path="guide" element={<GuidePage />} />
            <Route path="documents" element={<DocumentsPage />} />
            <Route path="benefits" element={<BenefitsPage />} />
            <Route path="nearby" element={<NearbyPage />} />
            <Route path="resources" element={<ResourcesPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="institution" element={<InstitutionPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}
