/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { LayoutDashboard, Package, FileText, Navigation, Wallet } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { useLogistics } from '../../context/LogisticsContext';

export type NavTab = 'home' | 'loads' | 'orders' | 'trips' | 'expenses';

interface BottomNavProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onTabChange }) => {
  const { t } = useTranslation();
  const { loads, orders, trips } = useLogistics();

  const activeLoadsCount = loads.filter((l) => l.status === 'active').length;
  const activeOrdersCount = orders.filter((o) => o.status === 'assigned' || o.status === 'in_transit').length;
  const activeTripsCount = trips.filter((t) => t.status === 'planned' || t.status === 'in_progress').length;

  const tabs: { id: NavTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    {
      id: 'home',
      label: t('nav.home'),
      icon: <LayoutDashboard className="w-5 h-5" />,
    },
    {
      id: 'loads',
      label: t('nav.loads'),
      icon: <Package className="w-5 h-5" />,
      badge: activeLoadsCount,
    },
    {
      id: 'orders',
      label: t('nav.orders'),
      icon: <FileText className="w-5 h-5" />,
      badge: activeOrdersCount,
    },
    {
      id: 'trips',
      label: t('nav.trips'),
      icon: <Navigation className="w-5 h-5" />,
      badge: activeTripsCount,
    },
    {
      id: 'expenses',
      label: t('nav.expenses'),
      icon: <Wallet className="w-5 h-5" />,
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200">
      <div className="max-w-md mx-auto grid grid-cols-5 items-center h-16 px-1">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`relative flex flex-col items-center justify-center h-full min-h-[44px] transition-colors ${
                isActive ? 'text-blue-600 font-bold' : 'text-slate-500 hover:text-slate-800 font-medium'
              }`}
            >
              <div className="relative">
                {tab.icon}
                {Boolean(tab.badge && tab.badge > 0) && (
                  <span className="absolute -top-1.5 -right-2 bg-blue-600 text-white text-[9px] font-bold px-1 py-0.2 rounded-full min-w-[15px] h-[15px] flex items-center justify-center">
                    {tab.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] tracking-tight mt-1 truncate max-w-[62px]">
                {tab.label}
              </span>
              {isActive && (
                <span className="absolute bottom-1 w-1 h-1 rounded-full bg-blue-600" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
