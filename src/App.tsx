import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { AppProvider } from './contexts/AppContext';
import { useAuth } from './contexts/AuthContext';
import { AppLayout } from './components/layout/AppLayout';
import { ProtectedRoute } from './components/layout/ProtectedRoute';

const Login = lazy(() => import('./pages/Login').then(module => ({ default: module.Login })));
const Onboarding = lazy(() => import('./pages/Onboarding').then(module => ({ default: module.Onboarding })));
const Dashboard = lazy(() => import('./pages/Dashboard').then(module => ({ default: module.Dashboard })));
const Inventory = lazy(() => import('./pages/Inventory').then(module => ({ default: module.Inventory })));
const Movements = lazy(() => import('./pages/Movements').then(module => ({ default: module.Movements })));
const Consumables = lazy(() => import('./pages/Consumables').then(module => ({ default: module.Consumables })));
const Maintenance = lazy(() => import('./pages/Maintenance').then(module => ({ default: module.Maintenance })));
const Reports = lazy(() => import('./pages/Reports').then(module => ({ default: module.Reports })));
const Team = lazy(() => import('./pages/Team').then(module => ({ default: module.Team })));
const Settings = lazy(() => import('./pages/Settings').then(module => ({ default: module.Settings })));
const EquipmentDetails = lazy(() => import('./pages/EquipmentDetails').then(module => ({ default: module.EquipmentDetails })));

const guestMode = import.meta.env.DEV && import.meta.env.VITE_GUEST_MODE === 'true';

function GuestEntry() {
  const { loading, enterLocalDemo } = useAuth();
  const navigate = useNavigate();
  const started = useRef(false);
  const [error, setError] = useState('');

  const enterDemo = useCallback(async () => {
    setError('');
    try {
      await enterLocalDemo();
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not open the local guest workspace.');
      started.current = false;
    }
  }, [enterLocalDemo, navigate]);

  useEffect(() => {
    if (loading || started.current) return;
    started.current = true;
    void enterDemo();
  }, [enterDemo, loading]);

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#F6F7FB] p-6 text-center">
        <p className="text-sm text-[#D84C5A]">{error}</p>
        <button onClick={() => { started.current = true; void enterDemo(); }} className="rounded-[9px] bg-[#6B4EFF] px-4 py-2 text-sm font-medium text-white hover:bg-[#593CEB]">
          Retry guest access
        </button>
      </div>
    );
  }

  return <div className="min-h-screen flex items-center justify-center bg-[#F6F7FB] text-sm text-[#77758B]">Opening guest workspace…</div>;
}

function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <BrowserRouter>
          <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#F6F7FB] text-sm text-[#77758B]">Loading LabCare…</div>}>
          <Routes>
            <Route path="/login" element={guestMode ? <GuestEntry /> : <Login />} />
            <Route path="/onboarding" element={<ProtectedRoute><Onboarding /></ProtectedRoute>} />
            <Route element={<ProtectedRoute requiresWorkspace><AppLayout /></ProtectedRoute>}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/inventory/new" element={<Inventory initialAddOpen />} />
              <Route path="/inventory" element={<Inventory />} />
              <Route path="/inventory/:itemId" element={<EquipmentDetails />} />
              <Route path="/movements" element={<Movements />} />
              <Route path="/consumables" element={<Consumables />} />
              <Route path="/maintenance" element={<Maintenance />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/team" element={<Team />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
            <Route path="/" element={guestMode ? <GuestEntry /> : <Navigate to="/dashboard" replace />} />
            <Route path="*" element={guestMode ? <GuestEntry /> : <Navigate to="/dashboard" replace />} />
          </Routes>
          </Suspense>
        </BrowserRouter>
      </AppProvider>
    </AuthProvider>
  );
}

export default App;
