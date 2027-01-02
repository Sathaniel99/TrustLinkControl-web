import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from '@/app/guards/ProtectedRoute';
import AdminGuard from '@/app/guards/AdminGuard';
import LegacyDeviceRedirect from '@/app/guards/LegacyDeviceRedirect';
import AdminLayout from '@/pages/admin/layout/AdminLayout';
import DashboardLayout from '@/pages/dashboard/layout/DashboardLayout';
import { ActivitySection } from '@/pages/dashboard/pages/Activity';
import { DevicesSection } from '@/pages/dashboard/pages/Devices';
import { StorageSection } from '@/pages/dashboard/pages/Storage';
import { TimeSection } from '@/pages/dashboard/pages/Time';
import { WebSection } from '@/pages/dashboard/pages/Web';
import Login from '@/pages/auth/Login';
import Register from '@/pages/auth/Register';
import LandingPage from '@/pages/landing/LandingPage';
import TermsPage from '@/pages/legal/TermsPage';
import { Spinner } from '@/components/ui/spinner';
import { DASHBOARD_SECTION_PATHS, ROUTES } from './route-paths';
import { ForgotPassowrd } from '@/pages/auth';

const Dashboard = lazy(() => import('@/pages/dashboard/pages/Dashboard'));
const Profile = lazy(() => import('@/pages/dashboard/pages/Profile'));
const Device = lazy(() => import('@/pages/dashboard/Device'));
const AdminOverview = lazy(() => import('@/pages/admin/pages/AdminOverview'));
const AdminUsers = lazy(() => import('@/pages/admin/pages/AdminUsers'));
const AdminComments = lazy(() => import('@/pages/admin/pages/AdminComments'));
const AdminDevices = lazy(() => import('@/pages/admin/pages/AdminDevices'));
const AdminSessions = lazy(() => import('@/pages/admin/pages/AdminSessions'));
const AdminAudit = lazy(() => import('@/pages/admin/pages/AdminAudit'));
const AdminConfig = lazy(() => import('@/pages/admin/pages/AdminConfig'));
const AdminDatabase = lazy(() => import('@/pages/admin/pages/AdminDatabase'));

function RouteFallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center text-muted-foreground">
      <Spinner />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassowrd />} />
        <Route path={ROUTES.termsConditions} element={<TermsPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="devices" element={<DevicesSection />} />
            <Route path="time" element={<TimeSection />} />
            <Route path="web" element={<WebSection />} />
            <Route path="storage" element={<StorageSection />} />
            <Route path="activity" element={<ActivitySection />} />
            <Route path="profile" element={<Profile />} />
            <Route path="device/:id" element={<Device />} />
          </Route>
          <Route path="/profile" element={<Navigate to={DASHBOARD_SECTION_PATHS.profile} replace />} />
          <Route path="/device/:id" element={<LegacyDeviceRedirect />} />
          <Route path="/admin" element={<AdminGuard />}>
            <Route element={<AdminLayout />}>
              <Route index element={<AdminOverview />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="comments" element={<AdminComments />} />
              <Route path="devices" element={<AdminDevices />} />
              <Route path="sessions" element={<AdminSessions />} />
              <Route path="audit" element={<AdminAudit />} />
              <Route path="config" element={<AdminConfig />} />
              <Route path="database" element={<AdminDatabase />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to={DASHBOARD_SECTION_PATHS.overview} replace />} />
      </Routes>
    </Suspense>
  );
}

export default AppRoutes;
