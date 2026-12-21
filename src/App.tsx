import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';
import { type ReactNode } from 'react';

import { AuthProvider, useAuth } from '@/context/AuthContext';
import { RidePoolProvider, useRidePool } from '@/context/RidePoolContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { Spinner } from '@/components/ui/Common';

import { Login } from '@/screens/auth/Login';
import { Register } from '@/screens/auth/Register';

import { DriverDashboard } from '@/screens/driver/DriverDashboard';
import { DriverProfile } from '@/screens/driver/DriverProfile';
import { DriverHistory } from '@/screens/driver/DriverHistory';
import { DriverEarnings } from '@/screens/driver/DriverEarnings';
import { StartRide } from '@/screens/driver/StartRide';
import { ActiveRide } from '@/screens/driver/ActiveRide';

import { PassengerDashboard } from '@/screens/passenger/PassengerDashboard';
import { PassengerHistory } from '@/screens/passenger/PassengerHistory';
import { PassengerPayments } from '@/screens/passenger/PassengerPayments';
import { PassengerProfile } from '@/screens/passenger/PassengerProfile';
import { PassengerRide } from '@/screens/passenger/PassengerRide';

import { AdminPanel } from '@/screens/admin/AdminPanel';

function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
      <Spinner size="lg" />
    </div>
  );
}

function ProtectedRoute({
  children,
  allowedRole,
}: {
  children: ReactNode;
  allowedRole?: 'driver' | 'passenger' | 'admin';
}) {
  const { session, profile, loading } = useAuth();
  const { demoSession } = useRidePool();

  if (loading && !demoSession) {
    return <LoadingScreen />;
  }

  // Admin strictly requires authenticated Supabase admin profile
  if (allowedRole === 'admin') {
    if (!session || !profile || profile.role !== 'admin') {
      return <Navigate to="/" replace />;
    }
    return <>{children}</>;
  }

  // Allow either real Supabase session OR demo OTP session
  const hasAccess = Boolean((session && profile) || demoSession);
  if (!hasAccess) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function HomeRoute() {
  const { session, profile, loading } = useAuth();
  const { demoSession, selectedRole } = useRidePool();

  if (loading && !demoSession) {
    return <LoadingScreen />;
  }

  if (session && profile) {
    if (profile.role === 'admin') {
      return <Navigate to="/admin" replace />;
    }
    return (
      <Navigate
        to={selectedRole === 'driver' ? '/driver' : '/passenger'}
        replace
      />
    );
  }

  if (demoSession) {
    return (
      <Navigate
        to={
          (selectedRole || demoSession.role) === 'driver'
            ? '/driver'
            : '/passenger'
        }
        replace
      />
    );
  }

  return <Login />;
}

function AuthRoute({
  children,
}: {
  children: ReactNode;
}) {
  const { session, profile, loading } = useAuth();
  const { demoSession, selectedRole } = useRidePool();

  if (loading && !demoSession) {
    return <LoadingScreen />;
  }

  // Only auto-redirect if demoSession is already finalized (profile setup completed)
  if (demoSession) {
    const targetRole = selectedRole || demoSession.role;
    return (
      <Navigate
        to={targetRole === 'driver' ? '/driver' : '/passenger'}
        replace
      />
    );
  }

  if (session && profile && profile.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      {/* HOME / ROLE SELECTION */}
      <Route path="/" element={<HomeRoute />} />

      {/* AUTH */}
      <Route
        path="/login"
        element={
          <AuthRoute>
            <Login />
          </AuthRoute>
        }
      />

      <Route path="/register" element={<Register />} />

      {/* DRIVER */}
      <Route
        path="/driver"
        element={
          <ProtectedRoute allowedRole="driver">
            <DriverDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/driver/profile"
        element={
          <ProtectedRoute allowedRole="driver">
            <DriverProfile />
          </ProtectedRoute>
        }
      />

      <Route
        path="/driver/history"
        element={
          <ProtectedRoute allowedRole="driver">
            <DriverHistory />
          </ProtectedRoute>
        }
      />

      <Route
        path="/driver/earnings"
        element={
          <ProtectedRoute allowedRole="driver">
            <DriverEarnings />
          </ProtectedRoute>
        }
      />

      <Route
        path="/driver/start-ride"
        element={
          <ProtectedRoute allowedRole="driver">
            <StartRide />
          </ProtectedRoute>
        }
      />

      <Route
        path="/driver/ride/:rideId"
        element={
          <ProtectedRoute allowedRole="driver">
            <ActiveRide />
          </ProtectedRoute>
        }
      />

      {/* PASSENGER */}
      <Route
        path="/passenger"
        element={
          <ProtectedRoute allowedRole="passenger">
            <PassengerDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/passenger/history"
        element={
          <ProtectedRoute allowedRole="passenger">
            <PassengerHistory />
          </ProtectedRoute>
        }
      />

      <Route
        path="/passenger/payments"
        element={
          <ProtectedRoute allowedRole="passenger">
            <PassengerPayments />
          </ProtectedRoute>
        }
      />

      <Route
        path="/passenger/profile"
        element={
          <ProtectedRoute allowedRole="passenger">
            <PassengerProfile />
          </ProtectedRoute>
        }
      />

      <Route
        path="/passenger/ride/:rideId"
        element={
          <ProtectedRoute allowedRole="passenger">
            <PassengerRide />
          </ProtectedRoute>
        }
      />

      {/* ADMIN */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRole="admin">
            <AdminPanel />
          </ProtectedRoute>
        }
      />

      {/* FALLBACK */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <RidePoolProvider>
            <AppRoutes />
          </RidePoolProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
