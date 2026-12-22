/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { LanguageProvider } from './i18n/LanguageContext';
import { AdminLogin } from './components/admin/AdminLogin';
import { AdminLayout } from './components/admin/AdminLayout';

const RootRouter: React.FC = () => {
  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
      return window.location.pathname;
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
    const desiredPath = !adminUser
      ? '/admin/login'
      : currentPath.startsWith('/admin') && currentPath !== '/admin/login'
        ? currentPath
        : '/admin';

    if (typeof window !== 'undefined' && window.location.pathname !== desiredPath) {
      window.history.replaceState({}, '', desiredPath);
    }
    if (currentPath !== desiredPath) {
      setCurrentPath(desiredPath);
    }

    const onPop = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [currentPath, adminUser]);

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

  if (!adminUser) {
    return <AdminLogin onSuccess={handleAdminLoginSuccess} />;
  }

  return (
    <AdminLayout
      adminUser={adminUser}
      currentPath={currentPath}
      onNavigate={navigate}
      onLogout={handleAdminLogout}
      onAdminUserChange={setAdminUser}
    />
  );
};

export default function App() {
  return (
    <LanguageProvider>
      <RootRouter />
    </LanguageProvider>
  );
}
