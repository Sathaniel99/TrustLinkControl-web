import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import './index.css';
import ProtectedRoute from './components/ProtectedRoute';
import AdminGuard from './components/admin/AdminGuard';
import AdminLayout from './components/admin/AdminLayout';
import DashboardLayout from './components/dashboard/DashboardLayout';
import { ActivitySection, DevicesSection, StorageSection, TimeSection, WebSection } from './components/dashboard/DashboardSections';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Dashboard from './pages/dashboard/Dashboard';
import Profile from './pages/dashboard/Profile';
import Device from './pages/dashboard/Device';
import AdminOverview from './pages/admin/AdminOverview';
import AdminUsers from './pages/admin/AdminUsers';
import AdminDevices from './pages/admin/AdminDevices';
import AdminSessions from './pages/admin/AdminSessions';
import AdminAudit from './pages/admin/AdminAudit';
import AdminConfig from './pages/admin/AdminConfig';
import AdminDatabase from './pages/admin/AdminDatabase';
import { initTheme } from './store/theme';

initTheme();

function LegacyDeviceRedirect() {
  const { id } = useParams<{ id: string }>();
  return <Navigate to={`/dashboard/device/${id}`} replace />;
}

ReactDOM.createRoot(document.getElementById('app')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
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
          <Route path="/profile" element={<Navigate to="/dashboard/profile" replace />} />
          <Route path="/device/:id" element={<LegacyDeviceRedirect />} />
          <Route path="/admin" element={<AdminGuard />}>
            <Route element={<AdminLayout />}>
              <Route index element={<AdminOverview />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="devices" element={<AdminDevices />} />
              <Route path="sessions" element={<AdminSessions />} />
              <Route path="audit" element={<AdminAudit />} />
              <Route path="config" element={<AdminConfig />} />
              <Route path="database" element={<AdminDatabase />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
