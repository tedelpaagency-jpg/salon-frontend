import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import SalonLayout from '@/layouts/SalonLayout';
import AgendaPage from '@/pages/AgendaPage';
import AteneaLandingPage from '@/pages/AteneaLandingPage';
import CommissionsPage from '@/pages/CommissionsPage';
import ConfiguracionPage from '@/pages/ConfiguracionPage';
import CustomerProfilePage from '@/pages/CustomerProfilePage';
import CustomersPage from '@/pages/CustomersPage';
import InventoryPage from '@/pages/InventoryPage';
import KanbanCrmPage from '@/pages/KanbanCrmPage';
import LoginPage from '@/pages/LoginPage';
import OperationsPage from '@/pages/OperationsPage';
import PortalAdminPage from '@/pages/PortalAdminPage';
import PosPage from '@/pages/PosPage';
import PublicPortalPage from '@/pages/PublicPortalPage';
import ReportsPage from '@/pages/ReportsPage';
import SpaTreatmentsPage from '@/pages/SpaTreatmentsPage';
import SuperadminAgenciesPage from '@/pages/SuperadminAgenciesPage';
import SuperadminPlansPage from '@/pages/SuperadminPlansPage';
import WalletPage from '@/pages/WalletPage';

function ProtectedRoutes() {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-dvh flex items-center justify-center text-[13px] text-[#5f6672]">Cargando sesión...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <SalonLayout />;
}

function RootEntry() {
  if (Capacitor.isNativePlatform()) {
    return <Navigate to="/agenda" replace />;
  }
  const host = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
  if (host === 'atenea.tedelpa.com' || host.startsWith('atenea.')) {
    return <AteneaLandingPage />;
  }
  return <PublicPortalPage />;
}

export default function App() {
  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      StatusBar.setStyle({ style: Style.Light }).catch(() => {});
      StatusBar.setBackgroundColor({ color: '#fdf6f9' }).catch(() => {});
    }
  }, []);

  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<RootEntry />} />
            <Route path="/atenea" element={<AteneaLandingPage />} />
            <Route path="/reservar/:agencySlug" element={<PublicPortalPage />} />
            <Route path="/login" element={<LoginPage />} />

            <Route element={<ProtectedRoutes />}>
              <Route path="/dashboard" element={<Navigate to="/agenda" replace />} />
              <Route path="/agenda" element={<AgendaPage />} />
              <Route path="/crm" element={<KanbanCrmPage />} />
              <Route path="/spa" element={<SpaTreatmentsPage />} />
              <Route path="/clientes" element={<CustomersPage />} />
              <Route path="/clientes/:customerId" element={<CustomerProfilePage />} />
              <Route path="/caja" element={<PosPage />} />
              <Route path="/comisiones" element={<CommissionsPage />} />
              <Route path="/wallet" element={<WalletPage />} />
              <Route path="/inventario" element={<InventoryPage />} />
              <Route path="/reportes" element={<ReportsPage />} />
              <Route path="/operaciones" element={<OperationsPage />} />
              <Route path="/portal-admin" element={<PortalAdminPage />} />
              <Route path="/configuracion" element={<ConfiguracionPage />} />
              <Route path="/superadmin/negocios" element={<SuperadminAgenciesPage />} />
              <Route path="/superadmin/planes" element={<SuperadminPlansPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
        <Toaster position="top-center" richColors />
      </AuthProvider>
    </ThemeProvider>
  );
}
