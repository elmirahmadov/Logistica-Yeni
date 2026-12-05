/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Truck,
  Search,
  Filter,
  DollarSign,
  Calendar,
  MapPin,
  ChevronRight,
  Eye,
  Building2,
  User,
  Calculator,
  RefreshCw,
  Clock,
  CheckCircle2,
  Layers,
} from 'lucide-react';
import { useTranslation } from '../../../i18n/LanguageContext';
import { OrderDetailsModal } from './OrderDetailsModal';

export interface AdminOrderRow {
  id: string;
  referenceNumber: string;
  loadId?: string;
  tripId?: string;
  driverId?: string;
  driverName: string;
  driverPhone: string;
  tractorPlate: string;
  trailerPlate: string;
  carrierCompanyName: string;
  customerId?: string;
  customerName?: string;
  customerTaxId?: string;
  originCity: string;
  originCountry: string;
  destinationCity: string;
  destinationCountry: string;
  cargoName: string;
  cargoWeightTons: number;
  totalSales: number;
  totalPurchases: number;
  totalOrderExpenses: number;
  profit: number;
  currency: string;
  status: string;
  adminLifecycleStatus: string;
  orderDate: string;
  dispatcherName: string;
  specialInstructions?: string;
  createdAt: string;
}

export const OrdersManagementView: React.FC = () => {
  const { language } = useTranslation();
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Status Tab
  const [activeStatusTab, setActiveStatusTab] = useState<string>('ALL');

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingCountryFilter, setLoadingCountryFilter] = useState('ALL');
  const [destCountryFilter, setDestCountryFilter] = useState('ALL');
  const [driverFilter, setDriverFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // 4-Tab Order Details Modal
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/orders');
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch (err) {
      console.error('Failed to fetch admin orders:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const statusTabs = [
    { id: 'ALL', label: 'Bütün Sifarişlər' },
    { id: 'Planlaşdırılır', label: 'Planlaşdırılır' },
    { id: 'Davam edir', label: 'Davam edir' },
    { id: 'Boşaltmada', label: 'Boşaltmada' },
    { id: 'Ödəmədə', label: 'Ödəmədə' },
    { id: 'Tamamlandı', label: 'Tamamlandı' },
  ];

  // Filtering
  const filteredOrders = orders.filter((o) => {
    if (activeStatusTab !== 'ALL') {
      const match =
        o.adminLifecycleStatus?.toLowerCase() === activeStatusTab.toLowerCase() ||
        (activeStatusTab === 'Planlaşdırılır' && o.adminLifecycleStatus === 'Planned') ||
        (activeStatusTab === 'Davam edir' && o.adminLifecycleStatus === 'In Progress') ||
        (activeStatusTab === 'Boşaltmada' && o.adminLifecycleStatus === 'Unloading') ||
        (activeStatusTab === 'Ödəmədə' && o.adminLifecycleStatus === 'Awaiting Payment') ||
        (activeStatusTab === 'Tamamlandı' && o.adminLifecycleStatus === 'Completed');
      if (!match) return false;
    }

    if (loadingCountryFilter !== 'ALL' && o.originCountry !== loadingCountryFilter) {
      return false;
    }

    if (destCountryFilter !== 'ALL' && o.destinationCountry !== destCountryFilter) {
      return false;
    }

    if (driverFilter.trim()) {
      const q = driverFilter.toLowerCase();
      const matchDriver =
        o.driverName?.toLowerCase().includes(q) ||
        o.driverId?.toLowerCase().includes(q) ||
        o.carrierCompanyName?.toLowerCase().includes(q);
      if (!matchDriver) return false;
    }

    if (dateFrom && o.orderDate < dateFrom) {
      return false;
    }
    if (dateTo && o.orderDate > dateTo) {
      return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchRef = o.referenceNumber?.toLowerCase().includes(q);
      const matchCargo = o.cargoName?.toLowerCase().includes(q);
      const matchCity =
        o.originCity?.toLowerCase().includes(q) || o.destinationCity?.toLowerCase().includes(q);
      if (!matchRef && !matchCargo && !matchCity) return false;
    }

    return true;
  });

  const getStatusBadge = (status: string) => {
    const s = status || 'Planlaşdırılır';
    if (s === 'Planlaşdırılır' || s === 'Planned') {
      return (
        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
          Planlaşdırılır
        </span>
      );
    }
    if (s === 'Davam edir' || s === 'In Progress') {
      return (
        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
          Davam edir
        </span>
      );
    }
    if (s === 'Boşaltmada' || s === 'Unloading') {
      return (
        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
          Boşaltmada
        </span>
      );
    }
    if (s === 'Ödəmədə' || s === 'Awaiting Payment') {
      return (
        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
          Ödəmədə
        </span>
      );
    }
    return (
      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
        Tamamlandı
      </span>
    );
  };

  // Cumulative Metrics for filtered set
  const totalSalesSum = filteredOrders.reduce((sum, o) => sum + (o.totalSales || 0), 0);
  const totalPurchasesSum = filteredOrders.reduce((sum, o) => sum + (o.totalPurchases || 0), 0);
  const totalOrderExpensesSum = filteredOrders.reduce((sum, o) => sum + (o.totalOrderExpenses || 0), 0);
  const totalProfitSum = totalSalesSum - totalPurchasesSum - totalOrderExpensesSum;

  return (
    <div className="space-y-5">
      {/* Top Cumulative Financial Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Cəmi Satışlar</span>
          <p className="text-lg font-extrabold text-blue-600 font-mono mt-0.5">
            +{totalSalesSum.toLocaleString()} EUR
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Cəmi Alışlar</span>
          <p className="text-lg font-extrabold text-rose-600 font-mono mt-0.5">
            -{totalPurchasesSum.toLocaleString()} EUR
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Daxili Xərclər</span>
          <p className="text-lg font-extrabold text-amber-600 font-mono mt-0.5">
            -{totalOrderExpensesSum.toLocaleString()} EUR
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Xalis Mənfəət</span>
          <p
            className={`text-lg font-extrabold font-mono mt-0.5 ${
              totalProfitSum >= 0 ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {totalProfitSum >= 0 ? '+' : ''}
            {totalProfitSum.toLocaleString()} EUR
          </p>
        </div>
      </div>

      {/* Multi-Criteria Filters Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
          {/* Search Reference / Cargo */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Sifariş № və ya yük..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            />
          </div>

          {/* Loading Country */}
          <div>
            <select
              value={loadingCountryFilter}
              onChange={(e) => setLoadingCountryFilter(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-700 font-medium"
            >
              <option value="ALL">Bütün Yükləmə Ölkələri</option>
              <option value="Azərbaycan">Azərbaycan</option>
              <option value="Gürcüstan">Gürcüstan</option>
              <option value="Türkiyə">Türkiyə</option>
              <option value="Qazaxıstan">Qazaxıstan</option>
              <option value="Rusiya">Rusiya</option>
            </select>
          </div>

          {/* Destination Country */}
          <div>
            <select
              value={destCountryFilter}
              onChange={(e) => setDestCountryFilter(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-700 font-medium"
            >
              <option value="ALL">Bütün Boşaltma Ölkələri</option>
              <option value="Gürcüstan">Gürcüstan</option>
              <option value="Türkiyə">Türkiyə</option>
              <option value="Azərbaycan">Azərbaycan</option>
              <option value="Qazaxıstan">Qazaxıstan</option>
              <option value="Rusiya">Rusiya</option>
            </select>
          </div>

          {/* Driver Name / Carrier Filter */}
          <div>
            <input
              type="text"
              placeholder="Sürücü və ya daşıyıcı..."
              value={driverFilter}
              onChange={(e) => setDriverFilter(e.target.value)}
              className="w-full text-xs p-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            />
          </div>

          {/* Refresh Action */}
          <div className="flex items-center gap-2">
            <button
              onClick={fetchOrders}
              className="w-full flex items-center justify-center gap-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 p-2 rounded-lg transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Yenilə
            </button>
          </div>
        </div>

        {/* Date Range Sub-row */}
        <div className="flex items-center gap-3 pt-2 border-t border-slate-100 text-xs">
          <span className="text-slate-400 font-medium shrink-0 flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            Tarix aralığı:
          </span>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-slate-700 text-xs"
            />
            <span className="text-slate-400">-</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-slate-700 text-xs"
            />
            {(dateFrom || dateTo) && (
              <button
                onClick={() => {
                  setDateFrom('');
                  setDateTo('');
                }}
                className="text-[11px] text-blue-600 hover:underline ml-1 cursor-pointer"
              >
                Sıfırla
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Status Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {statusTabs.map((st) => {
          const isActive = activeStatusTab === st.id;
          const count = orders.filter((o) => {
            if (st.id === 'ALL') return true;
            return (
              o.adminLifecycleStatus?.toLowerCase() === st.id.toLowerCase() ||
              (st.id === 'Planlaşdırılır' && o.adminLifecycleStatus === 'Planned') ||
              (st.id === 'Davam edir' && o.adminLifecycleStatus === 'In Progress') ||
              (st.id === 'Boşaltmada' && o.adminLifecycleStatus === 'Unloading') ||
              (st.id === 'Ödəmədə' && o.adminLifecycleStatus === 'Awaiting Payment') ||
              (st.id === 'Tamamlandı' && o.adminLifecycleStatus === 'Completed')
            );
          }).length;

          return (
            <button
              key={st.id}
              onClick={() => setActiveStatusTab(st.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                isActive
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <span>{st.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  isActive ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Orders Data Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">Sifarişlər yüklənir...</div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            Seçilmiş meyarlara uyğun sifariş tapılmadı.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Sifariş № & Tarix</th>
                  <th className="py-3 px-4">Marşrut</th>
                  <th className="py-3 px-4">Yük & Çəki</th>
                  <th className="py-3 px-4">Sürücü & Nəqliyyat</th>
                  <th className="py-3 px-4 text-right">Alışlar (-)</th>
                  <th className="py-3 px-4 text-right">Daxili Xərclər (-)</th>
                  <th className="py-3 px-4 text-right">Satışlar (+)</th>
                  <th className="py-3 px-4 text-right">Xalis Mənfəət</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Fəaliyyət</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {filteredOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900 font-mono">
                        {o.referenceNumber}
                      </span>
                      <p className="text-[11px] text-slate-400 mt-0.5">{o.orderDate}</p>
                      {o.customerName && (
                        <div className="flex items-center gap-1 text-[11px] text-blue-700 font-medium mt-1 bg-blue-50/80 px-2 py-0.5 rounded-md border border-blue-100 max-w-fit">
                          <Building2 className="w-3 h-3 text-blue-600 shrink-0" />
                          <span className="truncate max-w-[130px]">{o.customerName}</span>
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1 font-semibold text-slate-900">
                        <span>{o.originCity}</span>
                        <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>{o.destinationCity}</span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {o.originCountry} → {o.destinationCountry}
                      </p>
                    </td>

                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-900 truncate block max-w-xs">
                        {o.cargoName}
                      </span>
                      <span className="text-[11px] text-slate-500 font-bold">
                        {o.cargoWeightTons} Ton
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 font-bold text-slate-900">
                        <User className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span>{o.driverName}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                        {o.tractorPlate} / {o.trailerPlate}
                      </div>
                    </td>

                    <td className="py-3 px-4 text-right font-mono font-bold text-rose-600">
                      -{o.totalPurchases?.toLocaleString()} {o.currency}
                    </td>

                    <td className="py-3 px-4 text-right font-mono font-bold text-amber-600">
                      -{o.totalOrderExpenses?.toLocaleString()} {o.currency}
                    </td>

                    <td className="py-3 px-4 text-right font-mono font-bold text-blue-600">
                      +{o.totalSales?.toLocaleString()} {o.currency}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <span
                        className={`font-mono font-extrabold text-xs px-2 py-0.5 rounded ${
                          o.profit >= 0
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {o.profit >= 0 ? '+' : ''}
                        {o.profit?.toLocaleString()} {o.currency}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-center">{getStatusBadge(o.adminLifecycleStatus)}</td>

                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setSelectedOrderId(o.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 rounded-lg border border-blue-200 transition cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Detallar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 4-Tab Order Details Inspector Modal */}
      {selectedOrderId && (
        <OrderDetailsModal
          orderId={selectedOrderId}
          isOpen={Boolean(selectedOrderId)}
          onClose={() => setSelectedOrderId(null)}
          onOrderUpdated={fetchOrders}
        />
      )}
    </div>
  );
};
