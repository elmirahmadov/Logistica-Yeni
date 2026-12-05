/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { LanguageProvider, useTranslation } from './i18n/LanguageContext';
import { LogisticsProvider, useLogistics } from './context/LogisticsContext';
import { TopBar } from './components/layout/TopBar';
import { BottomNav, NavTab } from './components/layout/BottomNav';
import { HomeDashboard } from './components/dashboard/HomeDashboard';
import { ActiveLoadsView } from './components/loads/ActiveLoadsView';
import { OrdersView } from './components/orders/OrdersView';
import { TripsView } from './components/trips/TripsView';
import { ExpensesView } from './components/expenses/ExpensesView';
import { SettingsView } from './components/settings/SettingsView';
import { AdminReviewDrawer } from './components/admin/AdminReviewDrawer';
import { RegisterWizardModal } from './components/auth/RegisterWizardModal';
import { LoginModal } from './components/auth/LoginModal';
import { WelcomeScreen } from './components/auth/WelcomeScreen';
import { AdminLogin } from './components/admin/AdminLogin';
import { AdminLayout } from './components/admin/AdminLayout';

interface AppContentProps {
  currentPath: string;
  navigate: (path: string) => void;
  adminUser: any;
  setAdminUser: (admin: any) => void;
}

const DriverAppContent: React.FC<{ navigate: (path: string) => void; adminUser: any }> = ({
  navigate,
  adminUser,
}) => {
  const { t } = useTranslation();
  const { reloadDriverData, clearDriverState } = useLogistics();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('azlogistics_authenticated') === 'true';
  });

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [adminPreviewOpen, setAdminPreviewOpen] = useState(false);
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  // Jump from Orders to a specific Trip
  const [targetTripId, setTargetTripId] = useState<string | null>(null);

  const handleNavigateToTrip = (tripId: string) => {
    setTargetTripId(tripId);
    setActiveTab('trips');
    setSettingsOpen(false);
  };

  const handleTabChange = (tab: NavTab) => {
    setActiveTab(tab);
    setSettingsOpen(false);
  };

  const handleLoginSuccess = (driverUser?: any) => {
    setIsAuthenticated(true);
    localStorage.setItem('azlogistics_authenticated', 'true');
    if (driverUser?.driverId) {
      localStorage.setItem('azlogistics_active_driver_id', driverUser.driverId);
    }
    if (driverUser?.phone) {
      localStorage.setItem('azlogistics_driver_phone', driverUser.phone);
    }
    if (driverUser?.token) {
      localStorage.setItem('azlogistics_token', driverUser.token);
    }
    setLoginModalOpen(false);
    setRegisterModalOpen(false);
    reloadDriverData(driverUser?.driverId);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('azlogistics_authenticated');
    localStorage.removeItem('azlogistics_active_driver_id');
    localStorage.removeItem('azlogistics_driver_phone');
    localStorage.removeItem('azlogistics_token');
    clearDriverState();
    setSettingsOpen(false);
    setActiveTab('home');
  };

  // 1. Unauthenticated State -> Welcome Screen
  if (!isAuthenticated) {
    return (
      <>
        <WelcomeScreen
          onOpenLogin={() => setLoginModalOpen(true)}
          onOpenRegister={() => setRegisterModalOpen(true)}
          onDemoLogin={handleLoginSuccess}
          onNavigateToAdmin={() => navigate(adminUser ? '/admin' : '/admin/login')}
        />

        <LoginModal
          isOpen={loginModalOpen}
          onClose={() => setLoginModalOpen(false)}
          onSuccess={handleLoginSuccess}
          onSwitchToRegister={() => setRegisterModalOpen(true)}
        />

        <RegisterWizardModal
          isOpen={registerModalOpen}
          onClose={() => setRegisterModalOpen(false)}
        />
      </>
    );
  }

  // 2. Authenticated State -> Logistics Dashboard
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col antialiased text-slate-900 selection:bg-blue-600 selection:text-white">
      {/* Fixed Top Bar */}
      <TopBar
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenAdminPreview={() => setAdminPreviewOpen(true)}
        onNavigateToAdmin={() => navigate(adminUser ? '/admin' : '/admin/login')}
      />

      {/* Main Viewport Container */}
      <main className="flex-1 max-w-2xl w-full mx-auto p-4 sm:p-6">
        {/* Dynamic View Rendering */}
        {settingsOpen ? (
          <SettingsView onLogout={handleLogout} />
        ) : (
          <>
            {activeTab === 'home' && (
              <HomeDashboard onNavigate={handleTabChange} />
            )}
            {activeTab === 'loads' && <ActiveLoadsView />}
            {activeTab === 'orders' && (
              <OrdersView onNavigateToTrip={handleNavigateToTrip} />
            )}
            {activeTab === 'trips' && (
              <TripsView
                initialTripId={targetTripId}
                onClearInitialTrip={() => setTargetTripId(null)}
              />
            )}
            {activeTab === 'expenses' && <ExpensesView />}
          </>
        )}
      </main>

      {/* Fixed Ergonomic Bottom Navigation Bar */}
      <BottomNav activeTab={activeTab} onTabChange={handleTabChange} />

      {/* Admin Simulation Review Drawer */}
      <AdminReviewDrawer
        isOpen={adminPreviewOpen}
        onClose={() => setAdminPreviewOpen(false)}
      />

      {/* 4-Step Registration Onboarding Wizard Modal */}
      <RegisterWizardModal
        isOpen={registerModalOpen}
        onClose={() => setRegisterModalOpen(false)}
        onSuccess={handleLoginSuccess}
      />
    </div>
  );
};

const RootRouter: React.FC = () => {
  // Requirement 9: Open /admin/login route in preview so user sees the Admin Panel
  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname;
      if (path.startsWith('/admin')) {
        return path;
      }
      return '/admin/login';
    }
    return '/admin/login';
  });

  const [adminUser, setAdminUser] = useState<any>(() => {
    try {
      const saved = localStorage.getItem('azlogistics_admin_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (window.location.pathname !== currentPath) {
        window.history.replaceState({}, '', currentPath);
      }
    }

    const onPop = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [currentPath]);

  const navigate = (path: string) => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', path);
    }
    setCurrentPath(path);
  };

  const handleAdminLoginSuccess = (admin: any) => {
    setAdminUser(admin);
    navigate('/admin');
  };

  const handleAdminLogout = () => {
    setAdminUser(null);
    localStorage.removeItem('azlogistics_admin_user');
    localStorage.removeItem('azlogistics_admin_token');
    navigate('/admin/login');
  };

  // Route 1: Admin Panel or Admin Login (/admin, /admin/login)
  if (currentPath.startsWith('/admin')) {
    // If not authenticated, always show AdminLogin at /admin/login
    if (!adminUser) {
      return (
        <AdminLogin
          onSuccess={handleAdminLoginSuccess}
          onNavigateToDriverApp={() => navigate('/')}
        />
      );
    }

    // Authenticated Admin Panel Shell
    return (
      <AdminLayout
        adminUser={adminUser}
        currentPath={currentPath}
        onNavigate={navigate}
        onLogout={handleAdminLogout}
        onNavigateToDriverApp={() => navigate('/')}
      />
    );
  }

  // Route 2: Driver Mobile App (/)
  return <DriverAppContent navigate={navigate} adminUser={adminUser} />;
};

export default function App() {
  return (
    <LanguageProvider>
      <LogisticsProvider>
        <RootRouter />
      </LogisticsProvider>
    </LanguageProvider>
  );
}
