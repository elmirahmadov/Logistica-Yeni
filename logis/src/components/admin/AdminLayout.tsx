/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';

import { useTranslation } from '../../i18n/LanguageContext';
import { Language } from '../../types';
import { RequestsInboxView } from './RequestsInboxView';
import { AdminDriversDirectoryView } from './AdminDriversDirectoryView';
import { LoadsManagementView } from './operations/LoadsManagementView';
import { OrdersManagementView } from './operations/OrdersManagementView';
import { CustomersManagementView } from './customers/CustomersManagementView';
import { AdminDriverTripsView } from './trips/AdminDriverTripsView';
import {
  Inbox,
  Truck,
  Layers,
  Building2,
  Users,
  Wallet,
  Route,
  Settings,
  LogOut,
  Globe,
  ArrowLeft,
  ChevronRight,
  Database,
} from 'lucide-react';

export type AdminTab =
  | 'requests'
  | 'loads'
  | 'orders'
  | 'customers'
  | 'carriers'
  | 'finance'
  | 'trips'
  | 'settings';

interface AdminLayoutProps {
  adminUser: {
    uid: string;
    fullName: string;
    email: string;
    role: string;
    department: string;
  };
  currentPath?: string;
  onNavigate?: (path: string) => void;
  onLogout: () => void;
  onNavigateToDriverApp: () => void;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  adminUser,
  currentPath = '/admin',
  onNavigate,
  onLogout,
  onNavigateToDriverApp,
}) => {
  const { language, setLanguage } = useTranslation();

  // Determine active tab from URL path if available
  const getInitialTab = (): AdminTab => {
    if (currentPath.includes('/admin/loads')) return 'loads';
    if (currentPath.includes('/admin/orders')) return 'orders';
    if (currentPath.includes('/admin/customers')) return 'customers';
    if (currentPath.includes('/admin/carriers')) return 'carriers';
    if (currentPath.includes('/admin/finance')) return 'finance';
    if (currentPath.includes('/admin/trips')) return 'trips';
    if (currentPath.includes('/admin/settings')) return 'settings';
    return 'requests';
  };

  const [activeTab, setActiveTab] = useState<AdminTab>(getInitialTab);

  // Sync tab with external navigation if currentPath changes
  React.useEffect(() => {
    setActiveTab(getInitialTab());
  }, [currentPath]);

  const handleTabChange = (tab: AdminTab) => {
    setActiveTab(tab);
    if (onNavigate) {
      onNavigate(`/admin/${tab}`);
    }
  };

  // 8 independent top-level sections in exact required order:
  // 1. Tələblər
  // 2. Yüklər (Daşımalar)
  // 3. Sifarişlər
  // 4. Müştərilər
  // 5. Daşıyıcılar
  // 6. Maliyyə
  // 7. Səfərlər
  // 8. Parametrlər
  const navItems = {
    az: [
      { id: 'requests' as AdminTab, label: 'Tələblər', icon: Inbox, badge: 'Aktiv' },
      { id: 'loads' as AdminTab, label: 'Yüklər (Daşımalar)', icon: Truck, badge: 'Aktiv' },
      { id: 'orders' as AdminTab, label: 'Sifarişlər', icon: Layers, badge: 'Aktiv' },
      { id: 'customers' as AdminTab, label: 'Müştərilər', icon: Building2, badge: 'Aktiv' },
      { id: 'carriers' as AdminTab, label: 'Daşıyıcılar', icon: Users, badge: 'Faza 5' },
      { id: 'finance' as AdminTab, label: 'Maliyyə', icon: Wallet, badge: 'Faza 4' },
      { id: 'trips' as AdminTab, label: 'Səfərlər', icon: Route, badge: 'Sürücü' },
      { id: 'settings' as AdminTab, label: 'Parametrlər', icon: Settings, badge: 'Faza 6' },
    ],
    ru: [
      { id: 'requests' as AdminTab, label: 'Запросы', icon: Inbox, badge: 'Актив' },
      { id: 'loads' as AdminTab, label: 'Грузы (Перевозки)', icon: Truck, badge: 'Актив' },
      { id: 'orders' as AdminTab, label: 'Заказы', icon: Layers, badge: 'Актив' },
      { id: 'customers' as AdminTab, label: 'Клиенты', icon: Building2, badge: 'Актив' },
      { id: 'carriers' as AdminTab, label: 'Перевозчики', icon: Users, badge: 'Фаза 5' },
      { id: 'finance' as AdminTab, label: 'Финансы', icon: Wallet, badge: 'Фаза 4' },
      { id: 'trips' as AdminTab, label: 'Рейсы (Водители)', icon: Route, badge: 'Водитель' },
      { id: 'settings' as AdminTab, label: 'Параметры', icon: Settings, badge: 'Фаза 6' },
    ],
    en: [
      { id: 'requests' as AdminTab, label: 'Requests', icon: Inbox, badge: 'Active' },
      { id: 'loads' as AdminTab, label: 'Loads (Transports)', icon: Truck, badge: 'Active' },
      { id: 'orders' as AdminTab, label: 'Orders', icon: Layers, badge: 'Active' },
      { id: 'customers' as AdminTab, label: 'Customers', icon: Building2, badge: 'Active' },
      { id: 'carriers' as AdminTab, label: 'Carriers', icon: Users, badge: 'Phase 5' },
      { id: 'finance' as AdminTab, label: 'Finance', icon: Wallet, badge: 'Phase 4' },
      { id: 'trips' as AdminTab, label: 'Driver Trips', icon: Route, badge: 'Driver' },
      { id: 'settings' as AdminTab, label: 'Settings', icon: Settings, badge: 'Phase 6' },
    ],
  }[language];

  const labels = {
    az: {
      enterpriseTag: 'İdarəetmə Paneli',
      dbConnected: 'Cloud SQL PostgreSQL Aktivdir',
      driverPortal: 'Sürücü Tətbiqi',
      logout: 'Çıxış',
      breadcrumbsHome: 'İdarəetmə',
    },
    ru: {
      enterpriseTag: 'Панель Управления',
      dbConnected: 'Cloud SQL PostgreSQL Активен',
      driverPortal: 'Приложение Водителя',
      logout: 'Выйти',
      breadcrumbsHome: 'Управление',
    },
    en: {
      enterpriseTag: 'Control Panel',
      dbConnected: 'Cloud SQL PostgreSQL Active',
      driverPortal: 'Driver App',
      logout: 'Logout',
      breadcrumbsHome: 'Control Center',
    },
  }[language];

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-900 flex antialiased">
      {/* 240px Fixed Left Sidebar */}
      <aside className="w-60 bg-slate-900 text-slate-300 flex flex-col justify-between shrink-0 border-r border-slate-800 z-30 select-none">
        <div>
          {/* Brand header */}
          <div className="p-5 border-b border-slate-800 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-white text-base tracking-tight flex items-center gap-1.5">
                AzLogistics
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30">
                  ERP
                </span>
              </div>
              <div className="text-[11px] text-slate-400 font-medium">
                {labels.enterpriseTag}
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabChange(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded font-semibold tracking-wider ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : item.id === 'requests'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-slate-800 text-slate-500'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer: System DB connection & Profile */}
        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="flex items-center gap-2 text-[10px] text-emerald-400 bg-emerald-950/40 border border-emerald-800/40 px-2.5 py-1.5 rounded-lg">
            <Database className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span className="truncate">{labels.dbConnected}</span>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2 overflow-hidden">
              <div className="w-8 h-8 rounded-full bg-blue-900 border border-blue-700 flex items-center justify-center text-xs font-bold text-blue-200 shrink-0">
                {adminUser.fullName ? adminUser.fullName.charAt(0) : 'A'}
              </div>
              <div className="overflow-hidden">
                <div className="text-xs font-semibold text-white truncate">
                  {adminUser.fullName || 'İnzibatçı'}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {adminUser.department || 'Operations'}
                </div>
              </div>
            </div>

            <button
              onClick={onLogout}
              title={labels.logout}
              className="text-slate-400 hover:text-red-400 p-1.5 rounded-lg hover:bg-slate-800 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between shadow-xs sticky top-0 z-20">
          {/* Breadcrumbs */}
          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
            <span>{labels.breadcrumbsHome}</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
            <span className="text-slate-900 font-semibold">
              {navItems.find((n) => n.id === activeTab)?.label}
            </span>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-3">
            {/* Language Switcher */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
              <Globe className="w-3.5 h-3.5 text-slate-400 ml-1.5" />
              {(['az', 'ru', 'en'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setLanguage(lang)}
                  className={`text-xs px-2 py-1 rounded font-medium uppercase transition-colors ${
                    language === lang
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>

            {/* Switch to Driver Portal */}
            <button
              onClick={onNavigateToDriverApp}
              className="flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200 transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">{labels.driverPortal}</span>
            </button>
          </div>
        </header>

        {/* Dynamic Main Body Content */}
        <main className="flex-1 p-6 overflow-y-auto">
          {activeTab === 'requests' && <RequestsInboxView />}

          {activeTab === 'loads' && <LoadsManagementView />}

          {activeTab === 'orders' && <OrdersManagementView />}

          {activeTab === 'customers' && <CustomersManagementView />}

          {activeTab === 'carriers' && <AdminDriversDirectoryView />}

          {activeTab === 'finance' && (
            <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 shadow-xs max-w-xl mx-auto mt-8">
              <Wallet className="w-12 h-12 text-emerald-600 mx-auto mb-3" />
              <h2 className="text-lg font-bold text-slate-900">Maliyyə və Hesabatlar (Faza 4 & 6)</h2>
              <p className="text-xs text-slate-500 mt-1.5">
                Çoxxətli invoysların formalaşdırılması, debitor/kreditor yaşlandırması və bank hesabı
                qalıqları Faza 4 və 6-da təqdim ediləcək.
              </p>
            </div>
          )}

          {activeTab === 'trips' && <AdminDriverTripsView />}

          {activeTab === 'settings' && (
            <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 shadow-xs max-w-xl mx-auto mt-8">
              <Settings className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <h2 className="text-lg font-bold text-slate-900">Sistem Parametrləri və RBAC (Faza 6)</h2>
              <p className="text-xs text-slate-500 mt-1.5">
                İnzibatçı rolları, icazələr və sənəd şablonları konfiqurasiyası Faza 6-da aktivləşdiriləcək.
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
