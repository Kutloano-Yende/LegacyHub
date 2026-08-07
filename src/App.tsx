import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "@/components/layout/app-layout";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";

const LandingPage = lazy(() => import("@/features/home/landing-page").then(module => ({ default: module.LandingPage })));
const DashboardPage = lazy(() => import("@/features/dashboard/dashboard-page").then(module => ({ default: module.DashboardPage })));
const JourneyPage = lazy(() => import("@/features/journey/journey-page").then(module => ({ default: module.JourneyPage })));
const GuidePage = lazy(() => import("@/features/guide/guide-page").then(module => ({ default: module.GuidePage })));
const ResourcesPage = lazy(() => import("@/features/resources/resources-page").then(module => ({ default: module.ResourcesPage })));
const ProfilePage = lazy(() => import("@/features/profile/profile-page").then(module => ({ default: module.ProfilePage })));

export default function App(){return <Suspense fallback={<div className="page-shell py-16"><LoadingSkeleton/></div>}><Routes><Route element={<AppLayout/>}><Route index element={<LandingPage/>}/><Route path="dashboard" element={<DashboardPage/>}/><Route path="journey" element={<JourneyPage/>}/><Route path="guide" element={<GuidePage/>}/><Route path="resources" element={<ResourcesPage/>}/><Route path="profile" element={<ProfilePage/>}/><Route path="*" element={<Navigate to="/" replace/>}/></Route></Routes></Suspense>}
