/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Navigation,
  MapPin,
  Package,
  FileText,
  Wallet,
  ArrowRight,
  Send,
  MessageSquare,
  Clock,
  Radio,
  Truck,
  Shield,
  Layers,
} from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { useLogistics } from '../../context/LogisticsContext';
import { DriverAvailability } from '../../types';
import { AvailabilityDialog } from './AvailabilityDialog';
import { AdminContactModal } from './AdminContactModal';
import { formatCurrency } from '../../services/currency';
import { NavTab } from '../layout/BottomNav';

interface HomeDashboardProps {
  onNavigate: (tab: NavTab) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({ onNavigate }) => {
  const { t } = useTranslation();
  const {
    driver,
    updateAvailability,
    loads,
    orders,
    trips,
    netEarningsAZN,
    totalRevenueAZN,
    totalExpensesAZN,
  } = useLogistics();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<DriverAvailability | null>(null);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [contactType, setContactType] = useState<'load_request' | 'contact_admin'>('load_request');

  const handleStatusClick = (status: DriverAvailability) => {
    if (status === driver.availability) return;
    setSelectedStatus(status);
    setDialogOpen(true);
  };

  const handleConfirmStatus = () => {
    if (selectedStatus) {
      updateAvailability(selectedStatus);
    }
    setDialogOpen(false);
    setSelectedStatus(null);
  };

  const handleOpenContact = (type: 'load_request' | 'contact_admin') => {
    setContactType(type);
    setContactModalOpen(true);
  };

  const activeLoadsCount = loads.filter((l) => l.status === 'active').length;
  const activeOrdersCount = orders.filter((o) => o.status === 'assigned' || o.status === 'in_transit').length;
  const activeTripsCount = trips.filter((t) => t.status === 'planned' || t.status === 'in_progress').length;

  return (
    <div className="space-y-4 pb-20">
      {/* 1. Prominent Driver Availability Card */}
      <section className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              {t('status.my_status')}
            </h2>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
            <Clock className="w-3 h-3 text-slate-400" />
            <span>{driver.availabilityUpdatedAt}</span>
          </div>
        </div>

        <p className="text-xs text-slate-500 mb-4 leading-relaxed">
          {t(`status.${driver.availability.toLowerCase()}_desc`)}
        </p>

        {/* 3 Status Buttons */}
        <div className="grid grid-cols-3 gap-2">
          {(['BOSH', 'DOLU', 'TEZLIKLE'] as DriverAvailability[]).map((st) => {
            const isCurrent = driver.availability === st;
            let activeStyles = '';
            if (st === 'BOSH') {
              activeStyles = isCurrent
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25 ring-2 ring-emerald-600 ring-offset-2'
                : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200';
            } else if (st === 'DOLU') {
              activeStyles = isCurrent
                ? 'bg-amber-600 text-white shadow-md shadow-amber-600/25 ring-2 ring-amber-600 ring-offset-2'
                : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200';
            } else {
              activeStyles = isCurrent
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25 ring-2 ring-blue-600 ring-offset-2'
                : 'bg-blue-50 text-blue-800 hover:bg-blue-100 border border-blue-200';
            }

            return (
              <button
                key={st}
                onClick={() => handleStatusClick(st)}
                className={`h-12 rounded-xl text-xs font-bold transition-all flex flex-col items-center justify-center min-h-[44px] ${activeStyles}`}
              >
                <span>{t(`status.${st.toLowerCase()}`)}</span>
                {isCurrent && (
                  <span className="text-[9px] font-normal opacity-90 mt-0.5">● Aktiv</span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. GPS Information Card */}
      <section className="bg-slate-900 text-slate-100 rounded-2xl p-4 shadow-sm border border-slate-800">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-xs font-bold tracking-wide text-slate-200">
              {t('gps.title')}
            </span>
            <span className="text-[10px] text-slate-400 font-normal">
              ({t('gps.sample_notice')})
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs py-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-blue-400 shrink-0" />
            <span className="font-medium text-slate-200 truncate">
              {driver.lastGpsLocation.city}, {driver.lastGpsLocation.country}
            </span>
          </div>
          <div className="text-[11px] text-slate-400 shrink-0 tabular-nums ml-2">
            {driver.lastGpsLocation.latitude.toFixed(4)}°, {driver.lastGpsLocation.longitude.toFixed(4)}°
          </div>
        </div>

        <div className="mt-2 pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <span>{t('gps.last_update')}</span>
          <span className="font-mono text-slate-300 tabular-nums">{driver.gpsUpdatedAt}</span>
        </div>
      </section>

      {/* 3. Four Primary Dashboard Navigation Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Card 1: Aktiv Yüklər */}
        <button
          onClick={() => onNavigate('loads')}
          className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 hover:border-blue-300 transition-all text-left flex flex-col justify-between group min-h-[120px]"
        >
          <div className="flex items-center justify-between w-full mb-2">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
              {activeLoadsCount} {t('common.all').toLowerCase()}
            </span>
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
              {t('home.active_loads')}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('home.active_loads_desc')}
            </p>
          </div>
          <div className="flex items-center gap-1 text-xs font-semibold text-blue-600 mt-2">
            <span>Bax</span>
            <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </button>

        {/* Card 2: Sifarişlər */}
        <button
          onClick={() => onNavigate('orders')}
          className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 hover:border-blue-300 transition-all text-left flex flex-col justify-between group min-h-[120px]"
        >
          <div className="flex items-center justify-between w-full mb-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
              {activeOrdersCount} aktiv
            </span>
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
              {t('home.orders')}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('home.orders_desc')}
            </p>
          </div>
          <div className="flex items-center gap-1 text-xs font-semibold text-emerald-600 mt-2">
            <span>Bax</span>
            <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </button>

        {/* Card 3: Səfərlərim */}
        <button
          onClick={() => onNavigate('trips')}
          className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 hover:border-blue-300 transition-all text-left flex flex-col justify-between group min-h-[120px]"
        >
          <div className="flex items-center justify-between w-full mb-2">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Navigation className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
              {activeTripsCount} icrada
            </span>
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
              {t('home.my_trips')}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('home.my_trips_desc')}
            </p>
          </div>
          <div className="flex items-center gap-1 text-xs font-semibold text-indigo-600 mt-2">
            <span>İdarə et</span>
            <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </button>

        {/* Card 4: Xərclər & Qazanc */}
        <button
          onClick={() => onNavigate('expenses')}
          className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 hover:border-blue-300 transition-all text-left flex flex-col justify-between group min-h-[120px]"
        >
          <div className="flex items-center justify-between w-full mb-2">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-emerald-700 font-mono tabular-nums">
              {formatCurrency(netEarningsAZN, 'AZN')}
            </span>
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 group-hover:text-amber-600 transition-colors">
              {t('home.expenses')}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {t('expenses.summary.revenue')}: {formatCurrency(totalRevenueAZN, 'AZN')} · {t('expenses.summary.expense')}: {formatCurrency(totalExpensesAZN, 'AZN')}
            </p>
          </div>
          <div className="flex items-center gap-1 text-xs font-semibold text-amber-600 mt-2">
            <span>Hesabat</span>
            <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </button>
      </div>

      {/* 4. Bottom Prominent Actions: "Yük istə" and "Əlaqə saxla" */}
      <div className="grid grid-cols-2 gap-3 pt-2">
        <button
          onClick={() => handleOpenContact('load_request')}
          className="h-13 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl p-3 shadow-lg shadow-blue-600/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 font-bold text-sm min-h-[48px]"
        >
          <Send className="w-4 h-4" />
          <span>{t('action.request_load')}</span>
        </button>

        <button
          onClick={() => handleOpenContact('contact_admin')}
          className="h-13 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl p-3 shadow-lg shadow-slate-900/15 active:scale-[0.98] transition-all flex items-center justify-center gap-2 font-bold text-sm min-h-[48px]"
        >
          <MessageSquare className="w-4 h-4" />
          <span>{t('action.contact_admin')}</span>
        </button>
      </div>

      {/* Modals */}
      <AvailabilityDialog
        isOpen={dialogOpen}
        targetStatus={selectedStatus}
        onConfirm={handleConfirmStatus}
        onCancel={() => {
          setDialogOpen(false);
          setSelectedStatus(null);
        }}
      />

      <AdminContactModal
        isOpen={contactModalOpen}
        type={contactType}
        onClose={() => setContactModalOpen(false)}
      />
    </div>
  );
};
