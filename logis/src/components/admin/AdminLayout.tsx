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
import { AdminSettingsView, SettingsSection } from './settings/AdminSettingsView';
import { FinanceView } from './finance/FinanceView';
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
  ChevronRight,
  ChevronDown,
  KeyRound,
  ScrollText,
  Bell,
  Truck as TruckIcon,
  Ticket,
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
  onAdminUserChange?: (admin: AdminLayoutProps['adminUser']) => void;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  adminUser,
  currentPath = '/admin',
  onNavigate,
  onLogout,
  onAdminUserChange,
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
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Array<{ id: string; title: string; driverName: string; at?: string }>>([]);

  React.useEffect(() => {
    const loadNotifications = async () => {
      try {
        const res = await fetch('/api/admin/notifications');
        if (res.ok) {
          const data = await res.json();
          setNotifications(Array.isArray(data.items) ? data.items : []);
        }
      } catch {
        setNotifications([]);
      }
    };
    loadNotifications();
    const timer = window.setInterval(loadNotifications, 30000);
    return () => window.clearInterval(timer);
  }, []);

  // Sync tab with external navigation if currentPath changes
  React.useEffect(() => {
    setActiveTab(getInitialTab());
  }, [currentPath]);

  const handleTabChange = (tab: AdminTab) => {
    setActiveTab(tab);
    if (onNavigate) {
      onNavigate(tab === 'settings' ? '/admin/settings/company' : `/admin/${tab}`);
    }
  };

  const settingsSection: SettingsSection = currentPath.includes('/admin/settings/password')
    ? 'password'
    : currentPath.includes('/admin/settings/users')
      ? 'users'
    : currentPath.includes('/admin/settings/audit')
      ? 'audit'
      : currentPath.includes('/admin/settings/brands')
        ? 'brands'
        : currentPath.includes('/admin/settings/referrals')
          ? 'referrals'
          : 'company';

  const settingsItems = {
    az: [
      { id: 'company' as SettingsSection, label: 'Şirkət məlumatları', icon: Building2 },
      { id: 'password' as SettingsSection, label: 'Şifrə', icon: KeyRound },
      { id: 'users' as SettingsSection, label: 'İstifadəçilər və rollar', icon: Users },
      { id: 'audit' as SettingsSection, label: 'Audit jurnalı', icon: ScrollText },
      { id: 'brands' as SettingsSection, label: 'Maşın markaları', icon: TruckIcon },
      { id: 'referrals' as SettingsSection, label: 'Referans kodları', icon: Ticket },
    ],
    ru: [
      { id: 'company' as SettingsSection, label: 'Данные компании', icon: Building2 },
      { id: 'password' as SettingsSection, label: 'Пароль', icon: KeyRound },
      { id: 'users' as SettingsSection, label: 'Пользователи и роли', icon: Users },
      { id: 'audit' as SettingsSection, label: 'Журнал аудита', icon: ScrollText },
      { id: 'brands' as SettingsSection, label: 'Марки машин', icon: TruckIcon },
      { id: 'referrals' as SettingsSection, label: 'Реферальные коды', icon: Ticket },
    ],
    en: [
      { id: 'company' as SettingsSection, label: 'Company details', icon: Building2 },
      { id: 'password' as SettingsSection, label: 'Password', icon: KeyRound },
      { id: 'users' as SettingsSection, label: 'Users and roles', icon: Users },
      { id: 'audit' as SettingsSection, label: 'Audit log', icon: ScrollText },
      { id: 'brands' as SettingsSection, label: 'Vehicle brands', icon: TruckIcon },
      { id: 'referrals' as SettingsSection, label: 'Referral codes', icon: Ticket },
    ],
  }[language];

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
      { id: 'requests' as AdminTab, label: 'Tələblər', icon: Inbox },
      { id: 'loads' as AdminTab, label: 'Yüklər (Daşımalar)', icon: Truck },
      { id: 'orders' as AdminTab, label: 'Sifarişlər', icon: Layers },
      { id: 'customers' as AdminTab, label: 'Müştərilər', icon: Building2 },
      { id: 'carriers' as AdminTab, label: 'Daşıyıcılar', icon: Users },
      { id: 'finance' as AdminTab, label: 'Maliyyə', icon: Wallet },
      { id: 'trips' as AdminTab, label: 'Səfərlər', icon: Route },
      { id: 'settings' as AdminTab, label: 'Parametrlər', icon: Settings },
    ],
    ru: [
      { id: 'requests' as AdminTab, label: 'Запросы', icon: Inbox },
      { id: 'loads' as AdminTab, label: 'Грузы (Перевозки)', icon: Truck },
      { id: 'orders' as AdminTab, label: 'Заказы', icon: Layers },
      { id: 'customers' as AdminTab, label: 'Клиенты', icon: Building2 },
      { id: 'carriers' as AdminTab, label: 'Перевозчики', icon: Users },
      { id: 'finance' as AdminTab, label: 'Финансы', icon: Wallet },
      { id: 'trips' as AdminTab, label: 'Рейсы (Водители)', icon: Route },
      { id: 'settings' as AdminTab, label: 'Параметры', icon: Settings },
    ],
    en: [
      { id: 'requests' as AdminTab, label: 'Requests', icon: Inbox },
      { id: 'loads' as AdminTab, label: 'Loads (Transports)', icon: Truck },
      { id: 'orders' as AdminTab, label: 'Orders', icon: Layers },
      { id: 'customers' as AdminTab, label: 'Customers', icon: Building2 },
      { id: 'carriers' as AdminTab, label: 'Carriers', icon: Users },
      { id: 'finance' as AdminTab, label: 'Finance', icon: Wallet },
      { id: 'trips' as AdminTab, label: 'Driver Trips', icon: Route },
      { id: 'settings' as AdminTab, label: 'Settings', icon: Settings },
    ],
  }[language];

  const labels = {
    az: {
      enterpriseTag: 'İdarəetmə Paneli',
      logout: 'Çıxış',
      breadcrumbsHome: 'İdarəetmə',
    },
    ru: {
      enterpriseTag: 'Панель Управления',
      logout: 'Выйти',
      breadcrumbsHome: 'Управление',
    },
    en: {
      enterpriseTag: 'Control Panel',
      logout: 'Logout',
      breadcrumbsHome: 'Control Center',
    },
  }[language];

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-900 flex antialiased">
      {/* 240px Fixed Left Sidebar */}
      <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col justify-between shrink-0 border-r border-slate-800 z-30 select-none">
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
                <div key={item.id}>
                  <button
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
                    {item.id === 'settings' && (
                      isActive ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />
                    )}
                  </button>
                  {item.id === 'settings' && isActive && (
                    <div className="mt-1 ml-3 pl-3 border-l border-slate-700 space-y-1">
                      {settingsItems.map((sub) => {
                        const SubIcon = sub.icon;
                        const subActive = settingsSection === sub.id;
                        return (
                          <button
                            key={sub.id}
                            onClick={() => onNavigate?.(`/admin/settings/${sub.id}`)}
                            className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-[11px] font-medium transition cursor-pointer ${
                              subActive
                                ? 'bg-slate-800 text-white'
                                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                            }`}
                          >
                            <SubIcon className="w-3.5 h-3.5" />
                            <span>{sub.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer: Profile */}
        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center justify-between">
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
            {activeTab === 'settings' && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                <span className="text-slate-900 font-semibold">
                  {settingsItems.find((n) => n.id === settingsSection)?.label}
                </span>
              </>
            )}
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <button
                onClick={() => setNotificationsOpen((prev) => !prev)}
                className="relative p-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900"
                title="Bildirişlər"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {notifications.length}
                  </span>
                )}
              </button>
              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg z-30 overflow-hidden">
                  <div className="px-3 py-2 border-b border-slate-100 text-xs font-semibold text-slate-700">Inbox bildirişləri</div>
                  {notifications.length === 0 ? (
                    <div className="px-3 py-4 text-xs text-slate-400">Yeni bildiriş yoxdur</div>
                  ) : (
                    notifications.map((item) => (
                      <button
                        key={`${item.id}-${item.title}`}
                        onClick={() => {
                          setNotificationsOpen(false);
                          onNavigate?.('/admin');
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b border-slate-50"
                      >
                        <div className="text-xs font-semibold text-slate-800">{item.title}</div>
                        <div className="text-[11px] text-slate-500">{item.driverName} · {item.at || ''}</div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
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
          </div>
        </header>

        {/* Dynamic Main Body Content */}
        <main className="flex-1 p-6 overflow-y-auto">
          {activeTab === 'requests' && <RequestsInboxView />}

          {activeTab === 'loads' && <LoadsManagementView />}

          {activeTab === 'orders' && <OrdersManagementView />}

          {activeTab === 'customers' && <CustomersManagementView />}

          {activeTab === 'carriers' && <AdminDriversDirectoryView />}

          {activeTab === 'finance' && <FinanceView />}

          {activeTab === 'trips' && <AdminDriverTripsView />}

          {activeTab === 'settings' && (
            <AdminSettingsView
              section={settingsSection}
              adminUser={adminUser}
              onAdminUserChange={onAdminUserChange}
            />
          )}
        </main>
      </div>
    </div>
  );
};
