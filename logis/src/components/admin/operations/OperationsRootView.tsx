/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Truck, Package, Layers, ArrowRight } from 'lucide-react';
import { useTranslation } from '../../../i18n/LanguageContext';
import { LoadsManagementView } from './LoadsManagementView';
import { OrdersManagementView } from './OrdersManagementView';

export type OperationsSubTab = 'loads' | 'orders';

export const OperationsRootView: React.FC = () => {
  const { language } = useTranslation();
  const [subTab, setSubTab] = useState<OperationsSubTab>('loads');

  const titles = {
    az: {
      loads: 'Aktiv Yüklər',
      loadsDesc: 'Yük elanlarının yaradılması, status mərhələləri və sürücü təklifləri',
      orders: 'Sifarişlər',
      ordersDesc: 'İcra olunan sifarişlər, 4-tablı detal kartları və canlı gəlir-xərc balansı',
    },
    ru: {
      loads: 'Активные Грузы',
      loadsDesc: 'Создание объявлений о грузах, этапы жизненного цикла и предложения водителей',
      orders: 'Заказы',
      ordersDesc: 'Исполняемые заказы, 4-вкладочные карточки и операционный баланс',
    },
    en: {
      loads: 'Active Loads',
      loadsDesc: 'Load announcements, lifecycle stages and driver bid inquiries',
      orders: 'Orders',
      ordersDesc: 'Active transport orders, 4-tab inspector and live profit formula',
    },
  }[language];

  return (
    <div className="space-y-6">
      {/* Top Header & Sub-tab Switcher */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Truck className="w-6 h-6 text-blue-600" />
            {subTab === 'loads' ? titles.loads : titles.orders}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {subTab === 'loads' ? titles.loadsDesc : titles.ordersDesc}
          </p>
        </div>

        {/* Sub-tab Navigation Buttons */}
        <div className="flex items-center bg-slate-200/70 p-1 rounded-xl border border-slate-300/60 shadow-xs">
          <button
            onClick={() => setSubTab('loads')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
              subTab === 'loads'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>{titles.loads}</span>
          </button>

          <button
            onClick={() => setSubTab('orders')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
              subTab === 'orders'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>{titles.orders}</span>
          </button>
        </div>
      </div>

      {/* Main Sub-view */}
      {subTab === 'loads' ? <LoadsManagementView /> : <OrdersManagementView />}
    </div>
  );
};
