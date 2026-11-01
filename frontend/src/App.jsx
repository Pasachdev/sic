import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { useAuth } from './hooks/useAuth';
import Spinner from './components/ui/Spinner';

// Lazy-loaded pages
const Landing = lazy(() => import('./pages/Landing').then(m => ({ default: m.Landing || m.default })));
const Login = lazy(() => import('./pages/Login').then(m => ({ default: m.Login || m.default })));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword').then(m => ({ default: m.ForgotPassword || m.default })));
const Register = lazy(() => import('./pages/Register').then(m => ({ default: m.Register || m.default })));
const NotFound = lazy(() => import('./pages/NotFound').then(m => ({ default: m.NotFound || m.default })));

// Citizen
const CitizenDashboard = lazy(() => import('./pages/citizen/CitizenDashboard').then(m => ({ default: m.CitizenDashboard || m.default })));
const MyComplaints = lazy(() => import('./pages/citizen/MyComplaints').then(m => ({ default: m.MyComplaints || m.default })));
const SubmitComplaint = lazy(() => import('./pages/citizen/SubmitComplaint').then(m => ({ default: m.SubmitComplaint || m.default })));
const ComplaintDetail = lazy(() => import('./pages/citizen/ComplaintDetail').then(m => ({ default: m.ComplaintDetail || m.default })));

// Officer
const OfficerDashboard = lazy(() => import('./pages/officer/OfficerDashboard').then(m => ({ default: m.OfficerDashboard || m.default })));
const AssignedComplaints = lazy(() => import('./pages/officer/AssignedComplaints').then(m => ({ default: m.AssignedComplaints || m.default })));
const ComplaintWorkspace = lazy(() => import('./pages/officer/ComplaintWorkspace').then(m => ({ default: m.ComplaintWorkspace || m.default })));

// Admin
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard').then(m => ({ default: m.AdminDashboard || m.default })));
const ManageComplaints = lazy(() => import('./pages/admin/ManageComplaints').then(m => ({ default: m.ManageComplaints || m.default })));
const ManageUsers = lazy(() => import('./pages/admin/ManageUsers').then(m => ({ default: m.ManageUsers || m.default })));
const ManageDepartments = lazy(() => import('./pages/admin/ManageDepartments').then(m => ({ default: m.ManageDepartments || m.default })));
const ManageCategories = lazy(() => import('./pages/admin/ManageCategories').then(m => ({ default: m.ManageCategories || m.default })));
const AnalyticsPage = lazy(() => import('./pages/admin/AnalyticsPage').then(m => ({ default: m.AnalyticsPage || m.default })));
const ReportsPage = lazy(() => import('./pages/admin/ReportsPage').then(m => ({ default: m.ReportsPage || m.default })));

const LoadingFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50">
    <Spinner centered label="Loading..." />
  </div>
);

// Protected route component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <LoadingFallback />;

  if (!isAuthenticated) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role?.toLowerCase())) {
    const role = user?.role?.toLowerCase();
    if (role === 'admin') return <Navigate to="/admin/dashboard" replace />;
    if (role === 'officer') return <Navigate to="/officer/dashboard" replace />;
    return <Navigate to="/citizen/dashboard" replace />;
  }

  return children;
};

// Root route - redirect based on auth state
const RootRoute = () => {
  const { isAuthenticated, user, isLoading } = useAuth();
  if (isLoading) return <LoadingFallback />;
  if (!isAuthenticated) return <Landing />;
  const role = user?.role?.toLowerCase();
  if (role === 'admin') return <Navigate to="/admin/dashboard" replace />;
  if (role === 'officer') return <Navigate to="/officer/dashboard" replace />;
  return <Navigate to="/citizen/dashboard" replace />;
};

const AppRoutes = () => (
  <Suspense fallback={<LoadingFallback />}>
    <Routes>
      <Route path="/" element={<RootRoute />} />
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/register" element={<Register />} />

      {/* Citizen routes */}
      <Route path="/citizen/dashboard" element={
        <ProtectedRoute allowedRoles={['citizen', 'admin']}>
          <CitizenDashboard />
        </ProtectedRoute>
      } />
      <Route path="/citizen/complaints" element={
        <ProtectedRoute allowedRoles={['citizen', 'admin']}>
          <MyComplaints />
        </ProtectedRoute>
      } />
      <Route path="/citizen/submit" element={
        <ProtectedRoute allowedRoles={['citizen']}>
          <SubmitComplaint />
        </ProtectedRoute>
      } />
      <Route path="/citizen/complaints/:id" element={
        <ProtectedRoute allowedRoles={['citizen', 'officer', 'admin']}>
          <ComplaintDetail />
        </ProtectedRoute>
      } />

      {/* Officer routes */}
      <Route path="/officer/dashboard" element={
        <ProtectedRoute allowedRoles={['officer', 'admin']}>
          <OfficerDashboard />
        </ProtectedRoute>
      } />
      <Route path="/officer/complaints" element={
        <ProtectedRoute allowedRoles={['officer', 'admin']}>
          <AssignedComplaints />
        </ProtectedRoute>
      } />
      <Route path="/officer/complaints/:id" element={
        <ProtectedRoute allowedRoles={['officer', 'admin']}>
          <ComplaintWorkspace />
        </ProtectedRoute>
      } />

      {/* Admin routes */}
      <Route path="/admin/dashboard" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AdminDashboard />
        </ProtectedRoute>
      } />
      <Route path="/admin/complaints" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <ManageComplaints />
        </ProtectedRoute>
      } />
      <Route path="/admin/users" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <ManageUsers />
        </ProtectedRoute>
      } />
      <Route path="/admin/departments" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <ManageDepartments />
        </ProtectedRoute>
      } />
      <Route path="/admin/categories" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <ManageCategories />
        </ProtectedRoute>
      } />
      <Route path="/admin/analytics" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AnalyticsPage />
        </ProtectedRoute>
      } />
      <Route path="/admin/reports" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <ReportsPage />
        </ProtectedRoute>
      } />

      <Route path="*" element={<NotFound />} />
    </Routes>
  </Suspense>
);

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <AppRoutes />
      </NotificationProvider>
    </AuthProvider>
  );
}
