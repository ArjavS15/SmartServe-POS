import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import { Toaster } from './components/ui/toaster';
import { canAccessRole, getDefaultRouteForRole, ROLES } from './lib/rbac';
import './App.css';

const HomePage = lazy(() => import('./pages/HomePage'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const TablesPage = lazy(() => import('./pages/TablesPage'));
const OrderPage = lazy(() => import('./pages/OrderPage'));
const OrdersListPage = lazy(() => import('./pages/OrdersListPage'));
const KitchenDisplay = lazy(() => import('./pages/KitchenDisplay'));
const OnlineOrdersPage = lazy(() => import('./pages/OnlineOrdersPage'));
const PaymentPage = lazy(() => import('./pages/PaymentPage'));
const CustomerDisplay = lazy(() => import('./pages/CustomerDisplay'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#2563EB]"></div>
  </div>
);

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#2563EB]"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!canAccessRole(user.role, allowedRoles)) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }

  return <Layout>{children}</Layout>;
};

const PublicRoute = ({ children }) => {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#2563EB]"></div>
      </div>
    );
  }

  return children;
};

function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<PublicRoute><AuthPage /></PublicRoute>} />
      
      {/* Customer Display (public, no auth required) */}
      <Route path="/customer-display" element={<CustomerDisplay />} />
      
      {/* Protected Routes */}
      <Route path="/dashboard" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]}><Dashboard /></ProtectedRoute>} />
      <Route path="/tables" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.WAITER]}><TablesPage /></ProtectedRoute>} />
      <Route path="/orders" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.WAITER]}><OrdersListPage /></ProtectedRoute>} />
      <Route path="/orders/new" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.WAITER]}><OrderPage /></ProtectedRoute>} />
      <Route path="/orders/:orderId" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.WAITER]}><OrderPage /></ProtectedRoute>} />
      <Route path="/kitchen" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.CHEF]}><KitchenDisplay /></ProtectedRoute>} />
      <Route path="/online-orders" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]}><OnlineOrdersPage /></ProtectedRoute>} />
      <Route path="/payment/:orderId" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.WAITER, ROLES.CUSTOMER]}><PaymentPage /></ProtectedRoute>} />
      <Route path="/payment/success" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.WAITER, ROLES.CUSTOMER]}><PaymentPage /></ProtectedRoute>} />
      <Route path="/payment/cancel" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.WAITER, ROLES.CUSTOMER]}><PaymentPage /></ProtectedRoute>} />
      <Route path="/reports" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]}><ReportsPage /></ProtectedRoute>} />
      
      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <MotionConfig reducedMotion="always">
          <Suspense fallback={<PageLoader />}>
            <AppRoutes />
            <Toaster />
          </Suspense>
        </MotionConfig>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
