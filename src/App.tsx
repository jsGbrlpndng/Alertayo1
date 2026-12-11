import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import { PublicHomePage } from './pages/resident/PublicHomePage';
import { SafeMapPage } from './pages/resident/SafeMapPage';
import { ReportEmergencyPage } from './pages/resident/ReportEmergencyPage';
import { TrackReportPage } from './pages/resident/TrackReportPage';
import { PreparednessPage } from './pages/resident/PreparednessPage';
import { RoleRouteGuard } from './components/auth/RoleRouteGuard';
import { useAlertayoStore } from './store/useAlertayoStore';

/* Code-split Batch 2 (Barangay Tanod) so Public Resident PWA shell stays <=150 KB gzipped */
const StaffLoginPage = lazy(() =>
  import('./pages/auth/StaffLoginPage').then((m) => ({ default: m.StaffLoginPage })),
);
const CommandQueuePage = lazy(() =>
  import('./pages/tanod/CommandQueuePage').then((m) => ({ default: m.CommandQueuePage })),
);
const IncidentTriagePage = lazy(() =>
  import('./pages/tanod/IncidentTriagePage').then((m) => ({
    default: m.IncidentTriagePage,
  })),
);
const AssistedIntakePage = lazy(() =>
  import('./pages/tanod/AssistedIntakePage').then((m) => ({
    default: m.AssistedIntakePage,
  })),
);
const SheltersReliefPage = lazy(() =>
  import('./pages/tanod/SheltersReliefPage').then((m) => ({
    default: m.SheltersReliefPage,
  })),
);
const ResponderMapPage = lazy(() =>
  import('./pages/tanod/ResponderMapPage').then((m) => ({ default: m.ResponderMapPage })),
);
/* Code-split Batch 3 (Barangay Admin — BDRRMC) */
const BarangayAdvisoriesPage = lazy(() =>
  import('./pages/admin/BarangayAdvisoriesPage').then((m) => ({
    default: m.BarangayAdvisoriesPage,
  })),
);
/* Code-split Batch 4 (San Pedro CDRRMO) */
const CdrrmoDashboardPage = lazy(() =>
  import('./pages/cdrrmo/CdrrmoDashboardPage').then((m) => ({
    default: m.CdrrmoDashboardPage,
  })),
);
const CdrrmoAdvisoriesPage = lazy(() =>
  import('./pages/cdrrmo/CdrrmoAdvisoriesPage').then((m) => ({
    default: m.CdrrmoAdvisoriesPage,
  })),
);
const CdrrmoSitRepPage = lazy(() =>
  import('./pages/cdrrmo/CdrrmoSitRepPage').then((m) => ({
    default: m.CdrrmoSitRepPage,
  })),
);
const CdrrmoMapPage = lazy(() =>
  import('./pages/cdrrmo/CdrrmoMapPage').then((m) => ({
    default: m.CdrrmoMapPage,
  })),
);
/* Code-split Batch 5 (System Administrator — Governance & RA 10173 Audit) */
const SystemAdminPage = lazy(() =>
  import('./pages/sysadmin/SystemAdminPage').then((m) => ({
    default: m.SystemAdminPage,
  })),
);

const RouteFallback = (
  <div className="flex min-h-screen items-center justify-center bg-[var(--color-canvas)] text-[13px] font-medium text-[var(--color-text-muted)]">
    Loading ALERTAYO portal…
  </div>
);

export const App: React.FC = () => {
  const hydrate = useAlertayoStore((s) => s.hydrate);
  const setOffline = useAlertayoStore((s) => s.setOffline);
  /* Remount pages when the barangay changes so per-page form state resets. */
  const activeBarangayId = useAlertayoStore((s) => s.activeBarangayId);

  useEffect(() => {
    void hydrate();

    const handleOnline = () => setOffline(false);
    const handleOffline = () => setOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [hydrate, setOffline]);

  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <Suspense fallback={RouteFallback}>
            <Routes key={activeBarangayId}>
              {/* Batch 1: Public Resident (Zero-Login Offline-First) */}
              <Route path="/" element={<PublicHomePage />} />
              <Route path="/map" element={<SafeMapPage />} />
              <Route path="/report" element={<ReportEmergencyPage />} />
              <Route path="/track" element={<TrackReportPage />} />
              <Route path="/preparedness" element={<PreparednessPage />} />

              {/* Staff Authentication Portal */}
              <Route path="/login" element={<StaffLoginPage />} />

              {/* Batch 2: Barangay Tanod (Exclusive /barangay/* Namespace) */}
              <Route
                path="/barangay/dashboard"
                element={
                  <RoleRouteGuard allowedRole="tanod">
                    <CommandQueuePage />
                  </RoleRouteGuard>
                }
              />
              <Route
                path="/barangay/incidents/:id"
                element={
                  <RoleRouteGuard allowedRole="tanod">
                    <IncidentTriagePage />
                  </RoleRouteGuard>
                }
              />
              <Route
                path="/barangay/assisted-intake"
                element={
                  <RoleRouteGuard allowedRole="tanod">
                    <AssistedIntakePage />
                  </RoleRouteGuard>
                }
              />
              <Route
                path="/barangay/shelters"
                element={
                  <RoleRouteGuard allowedRole="tanod">
                    <SheltersReliefPage />
                  </RoleRouteGuard>
                }
              />
              <Route
                path="/barangay/map"
                element={
                  <RoleRouteGuard allowedRole="tanod">
                    <ResponderMapPage />
                  </RoleRouteGuard>
                }
              />

              {/* Batch 3: Barangay Admin — BDRRMC (Exclusive /bdrrmc/* Namespace) */}
              <Route
                path="/bdrrmc/dashboard"
                element={
                  <RoleRouteGuard allowedRole="barangay_admin">
                    <CommandQueuePage />
                  </RoleRouteGuard>
                }
              />
              <Route
                path="/bdrrmc/incidents/:id"
                element={
                  <RoleRouteGuard allowedRole="barangay_admin">
                    <IncidentTriagePage />
                  </RoleRouteGuard>
                }
              />
              <Route
                path="/bdrrmc/assisted-intake"
                element={
                  <RoleRouteGuard allowedRole="barangay_admin">
                    <AssistedIntakePage />
                  </RoleRouteGuard>
                }
              />
              <Route
                path="/bdrrmc/shelters"
                element={
                  <RoleRouteGuard allowedRole="barangay_admin">
                    <SheltersReliefPage />
                  </RoleRouteGuard>
                }
              />
              <Route
                path="/bdrrmc/advisories"
                element={
                  <RoleRouteGuard allowedRole="barangay_admin">
                    <BarangayAdvisoriesPage />
                  </RoleRouteGuard>
                }
              />
              <Route
                path="/bdrrmc/map"
                element={
                  <RoleRouteGuard allowedRole="barangay_admin">
                    <ResponderMapPage />
                  </RoleRouteGuard>
                }
              />
              {/* Legacy bookmark redirect guarded strictly for BDRRMC Admin */}
              <Route
                path="/barangay/advisories"
                element={
                  <RoleRouteGuard allowedRole="barangay_admin">
                    <Navigate to="/bdrrmc/advisories" replace />
                  </RoleRouteGuard>
                }
              />

              {/* Batch 4: San Pedro CDRRMO (Exclusive /cdrrmo/* Namespace) */}
              <Route
                path="/cdrrmo/dashboard"
                element={
                  <RoleRouteGuard allowedRole="cdrrmo">
                    <CdrrmoDashboardPage defaultTab="situation" />
                  </RoleRouteGuard>
                }
              />
              <Route
                path="/cdrrmo/requests"
                element={
                  <RoleRouteGuard allowedRole="cdrrmo">
                    <CdrrmoDashboardPage defaultTab="requests" />
                  </RoleRouteGuard>
                }
              />
              <Route
                path="/cdrrmo/advisories"
                element={
                  <RoleRouteGuard allowedRole="cdrrmo">
                    <CdrrmoAdvisoriesPage />
                  </RoleRouteGuard>
                }
              />
              <Route
                path="/cdrrmo/sitrep"
                element={
                  <RoleRouteGuard allowedRole="cdrrmo">
                    <CdrrmoSitRepPage />
                  </RoleRouteGuard>
                }
              />
              <Route
                path="/cdrrmo/map"
                element={
                  <RoleRouteGuard allowedRole="cdrrmo">
                    <CdrrmoMapPage />
                  </RoleRouteGuard>
                }
              />

              {/* Batch 5: System Administrator (Exclusive /admin/* Namespace) */}
              <Route
                path="/admin/system"
                element={
                  <RoleRouteGuard allowedRole="system_admin">
                    <SystemAdminPage section="users" />
                  </RoleRouteGuard>
                }
              />
              <Route
                path="/admin/master"
                element={
                  <RoleRouteGuard allowedRole="system_admin">
                    <SystemAdminPage section="master" />
                  </RoleRouteGuard>
                }
              />
              <Route
                path="/admin/audit"
                element={
                  <RoleRouteGuard allowedRole="system_admin">
                    <SystemAdminPage section="audit" />
                  </RoleRouteGuard>
                }
              />
              <Route
                path="/admin/health"
                element={
                  <RoleRouteGuard allowedRole="system_admin">
                    <SystemAdminPage section="health" />
                  </RoleRouteGuard>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </MotionConfig>
    </LazyMotion>
  );
};

export default App;
