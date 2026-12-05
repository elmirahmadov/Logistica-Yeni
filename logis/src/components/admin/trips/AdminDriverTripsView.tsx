/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Route,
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
  Truck,
  ShieldAlert,
  Info,
  X,
  Receipt,
  FileText,
} from 'lucide-react';
import { useTranslation } from '../../../i18n/LanguageContext';

export interface AdminDriverTrip {
  id: string;
  referenceNumber: string;
  driverId: string;
  driverName: string;
  driverPhone: string;
  tractorPlate: string;
  trailerPlate: string;
  carrierCompanyName: string;
  orderId?: string;
  originCity: string;
  originCountry: string;
  destinationCity: string;
  destinationCountry: string;
  cargoName: string;
  cargoWeightTons: number;
  temperatureRequirement?: string;
  driverTripPrice: number;
  driverPriceCurrency: string;
  totalExpenses: number;
  netBalance: number;
  expensesCount: number;
  status: string;
  plannedLoadingDate: string;
  completedDate?: string;
  cancelledDate?: string;
  originalPlannedPrice?: number;
  actualCancelledRevenue?: number;
  cancellationReason?: string;
  notes?: string;
  createdAt: string;
  isDriverOriginated: boolean;
}

export const AdminDriverTripsView: React.FC = () => {
  const { language } = useTranslation();
  const [trips, setTrips] = useState<AdminDriverTrip[]>([]);
  const [loading, setLoading] = useState(true);

  // Status Tab
  const [activeStatusTab, setActiveStatusTab] = useState<string>('ALL');

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('ALL');
  const [driverFilter, setDriverFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Selected Trip for Read-Only Inspection Modal
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [selectedTripDetails, setSelectedTripDetails] = useState<any>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const fetchTrips = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/trips');
      if (res.ok) {
        const data = await res.json();
        setTrips(data);
      }
    } catch (err) {
      console.error('Failed to fetch admin driver trips:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrips();
  }, []);

  const openTripDetails = async (tripId: string) => {
    setSelectedTripId(tripId);
    try {
      setLoadingDetails(true);
      const res = await fetch(`/api/admin/trips/${tripId}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedTripDetails(data);
      }
    } catch (err) {
      console.error('Failed to load trip details:', err);
    } finally {
      setLoadingDetails(false);
    }
  };

  const closeTripDetails = () => {
    setSelectedTripId(null);
    setSelectedTripDetails(null);
  };

  const statusTabs = [
    { id: 'ALL', label: 'Bütün Səfərlər' },
    { id: 'planned', label: 'Planlaşdırılır' },
    { id: 'in_progress', label: 'İcrada' },
    { id: 'completed', label: 'Tamamlandı' },
    { id: 'cancelled', label: 'Ləğv edilib' },
  ];

  // Filtering
  const filteredTrips = trips.filter((t) => {
    if (activeStatusTab !== 'ALL' && t.status !== activeStatusTab) {
      return false;
    }

    if (countryFilter !== 'ALL') {
      if (t.originCountry !== countryFilter && t.destinationCountry !== countryFilter) {
        return false;
      }
    }

    if (driverFilter.trim()) {
      const q = driverFilter.toLowerCase();
      const matchDriver =
        t.driverName?.toLowerCase().includes(q) ||
        t.driverId?.toLowerCase().includes(q) ||
        t.carrierCompanyName?.toLowerCase().includes(q);
      if (!matchDriver) return false;
    }

    if (dateFrom && t.plannedLoadingDate < dateFrom) {
      return false;
    }
    if (dateTo && t.plannedLoadingDate > dateTo) {
      return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchRef = t.referenceNumber?.toLowerCase().includes(q);
      const matchCargo = t.cargoName?.toLowerCase().includes(q);
      const matchCity =
        t.originCity?.toLowerCase().includes(q) || t.destinationCity?.toLowerCase().includes(q);
      if (!matchRef && !matchCargo && !matchCity) return false;
    }

    return true;
  });

  const getStatusBadge = (status: string) => {
    if (status === 'planned') {
      return (
        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
          Planlaşdırılır
        </span>
      );
    }
    if (status === 'in_progress') {
      return (
        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
          İcrada
        </span>
      );
    }
    if (status === 'completed') {
      return (
        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
          Tamamlandı
        </span>
      );
    }
    return (
      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
        Ləğv edilib
      </span>
    );
  };

  // Cumulative Metrics for filtered driver trips
  const totalPlannedRevenue = filteredTrips.reduce((sum, t) => sum + (t.driverTripPrice || 0), 0);
  const totalExpensesSum = filteredTrips.reduce((sum, t) => sum + (t.totalExpenses || 0), 0);
  const totalNetBalance = totalPlannedRevenue - totalExpensesSum;

  return (
    <div className="space-y-5">
      {/* Informative Architecture Notice */}
      <div className="bg-blue-50/80 border border-blue-200 rounded-xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div className="text-xs text-blue-900 leading-relaxed">
          <strong className="font-bold">Müstəqil Sürücü Səfərləri (Read-Only Monitorinq):</strong> Bu
          bölmədə sürücülərin Driver App vasitəsilə sərbəst yaratdıqları şəxsi səfərlər və onların
          qeydə aldıqları xərclər göstərilir. Sürücünün şəxsi səfəri şirkətin kommersiya Sifarişi
          deyildir. İnzibatçı bu səfərləri dəyişdirə və ya silə bilməz; yalnız təhlükəsiz monitorinq
          aparılır.
        </div>
      </div>

      {/* Top Cumulative Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Cəmi Səfər Sayı
          </span>
          <p className="text-xl font-extrabold text-slate-900 font-mono mt-0.5">
            {filteredTrips.length} səfər
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Planlaşdırılan Gəlir
          </span>
          <p className="text-xl font-extrabold text-blue-600 font-mono mt-0.5">
            +{totalPlannedRevenue.toLocaleString()} EUR
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Qeydə Alınmış Xərclər
          </span>
          <p className="text-xl font-extrabold text-rose-600 font-mono mt-0.5">
            -{totalExpensesSum.toLocaleString()} EUR
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Xalis Sürücü Balansı
          </span>
          <p
            className={`text-xl font-extrabold font-mono mt-0.5 ${
              totalNetBalance >= 0 ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {totalNetBalance >= 0 ? '+' : ''}
            {totalNetBalance.toLocaleString()} EUR
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Səfər №, məhsul və ya şəhər..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            />
          </div>

          {/* Country Filter */}
          <div>
            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-700 font-medium"
            >
              <option value="ALL">Bütün Ölkələr</option>
              <option value="Azərbaycan">Azərbaycan</option>
              <option value="Gürcüstan">Gürcüstan</option>
              <option value="Türkiyə">Türkiyə</option>
              <option value="Qazaxıstan">Qazaxıstan</option>
              <option value="Rusiya">Rusiya</option>
            </select>
          </div>

          {/* Driver Name / Carrier */}
          <div>
            <input
              type="text"
              placeholder="Sürücü adı və ya ID..."
              value={driverFilter}
              onChange={(e) => setDriverFilter(e.target.value)}
              className="w-full text-xs p-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            />
          </div>

          {/* Refresh Action */}
          <div className="flex items-center gap-2">
            <button
              onClick={fetchTrips}
              className="w-full flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 p-2 rounded-lg transition cursor-pointer"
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
          const count = trips.filter((t) => (st.id === 'ALL' ? true : t.status === st.id)).length;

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

      {/* Trips Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">Səfərlər yüklənir...</div>
        ) : filteredTrips.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            Seçilmiş meyarlara uyğun sürücü səfəri tapılmadı.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Səfər № & Tarix</th>
                  <th className="py-3 px-4">Sürücü & Nəqliyyat</th>
                  <th className="py-3 px-4">Marşrut</th>
                  <th className="py-3 px-4">Yük & Çəki</th>
                  <th className="py-3 px-4 text-right">Planlaşdırılmış Qiymət</th>
                  <th className="py-3 px-4 text-right">Xərclər (-)</th>
                  <th className="py-3 px-4 text-right">Sürücü Qalığı</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Baxış</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {filteredTrips.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900 font-mono">
                        {t.referenceNumber}
                      </span>
                      <p className="text-[11px] text-slate-400 mt-0.5">{t.plannedLoadingDate}</p>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 font-bold text-slate-900">
                        <User className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span>{t.driverName}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                        {t.tractorPlate} • {t.carrierCompanyName}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1 font-semibold text-slate-900">
                        <span>{t.originCity}</span>
                        <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>{t.destinationCity}</span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {t.originCountry} → {t.destinationCountry}
                      </p>
                    </td>

                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-900 truncate block max-w-xs">
                        {t.cargoName}
                      </span>
                      <span className="text-[11px] text-slate-500 font-bold">
                        {t.cargoWeightTons} Ton
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right font-mono font-bold text-blue-600">
                      +{t.driverTripPrice?.toLocaleString()} {t.driverPriceCurrency}
                    </td>

                    <td className="py-3 px-4 text-right font-mono font-bold text-rose-600">
                      -{t.totalExpenses?.toLocaleString()} {t.driverPriceCurrency}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <span
                        className={`font-mono font-extrabold text-xs px-2 py-0.5 rounded ${
                          t.netBalance >= 0
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {t.netBalance >= 0 ? '+' : ''}
                        {t.netBalance?.toLocaleString()} {t.driverPriceCurrency}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-center">{getStatusBadge(t.status)}</td>

                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => openTripDetails(t.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 hover:text-blue-600 bg-slate-100 hover:bg-blue-50 px-2.5 py-1.5 rounded-lg transition cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Monitor
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* READ-ONLY TRIP INSPECTOR MODAL */}
      {selectedTripId && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                  <Route className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">
                      {selectedTripDetails?.trip?.referenceNumber || selectedTripId}
                    </h3>
                    <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-slate-200 text-slate-700">
                      Sürücünün Şəxsi Səfəri (Read-Only)
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Sürücü ID: {selectedTripDetails?.trip?.driverId} • Yüklənmə:{' '}
                    {selectedTripDetails?.trip?.plannedLoadingDate}
                  </p>
                </div>
              </div>

              <button
                onClick={closeTripDetails}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-200 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {loadingDetails ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  Səfər məlumatları yüklənir...
                </div>
              ) : !selectedTripDetails ? (
                <div className="py-8 text-center text-rose-500 text-xs">Səfər tapılmadı.</div>
              ) : (
                <>
                  {/* Warning Notice */}
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      Bu səfər sürücü tərəfindən idarə olunur. İnzibatçı tərəfindən status dəyişikliyi
                      və ya xərc redaktəsi qadağandır.
                    </span>
                  </div>

                  {/* Route & Cargo */}
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                      Marşrut və Yük Məlumatları
                    </h4>
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <span className="text-slate-400">Yükləmə Məntəqəsi:</span>
                        <p className="font-bold text-slate-900 mt-0.5">
                          {selectedTripDetails.trip.originCity},{' '}
                          {selectedTripDetails.trip.originCountry}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-400">Boşaltma Məntəqəsi:</span>
                        <p className="font-bold text-slate-900 mt-0.5">
                          {selectedTripDetails.trip.destinationCity},{' '}
                          {selectedTripDetails.trip.destinationCountry}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-400">Yükün Adı & Çəki:</span>
                        <p className="font-bold text-slate-900 mt-0.5">
                          {selectedTripDetails.trip.cargoName} (
                          {selectedTripDetails.trip.cargoWeightTons} Ton)
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-400">Səfər Statusu:</span>
                        <div className="mt-0.5">
                          {getStatusBadge(selectedTripDetails.trip.status)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Driver & Vehicles */}
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                      Sürücü və Nəqliyyat Vəsaiti
                    </h4>
                    <div className="grid grid-cols-3 gap-4 text-xs">
                      <div>
                        <span className="text-slate-400">Sürücü:</span>
                        <p className="font-bold text-slate-900 mt-0.5">
                          {selectedTripDetails.driver?.firstName}{' '}
                          {selectedTripDetails.driver?.lastName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {selectedTripDetails.driver?.phone}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-400">Dartıcı (Tractor):</span>
                        <p className="font-bold font-mono text-slate-900 mt-0.5">
                          {selectedTripDetails.tractor?.plateNumber || 'Qeyd edilməyib'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {selectedTripDetails.tractor?.brand} {selectedTripDetails.tractor?.model}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-400">Qoşqu (Trailer):</span>
                        <p className="font-bold font-mono text-slate-900 mt-0.5">
                          {selectedTripDetails.trailer?.plateNumber || 'Qeyd edilməyib'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {selectedTripDetails.trailer?.trailerType}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Driver Trip Financials & Logged Expenses */}
                  <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                        <Receipt className="w-4 h-4 text-blue-600" />
                        Sürücünün Maliyyə Hesabatı və Xərcləri
                      </h4>
                      <span className="text-xs font-mono font-bold text-emerald-600">
                        Xalis Qalıq: {selectedTripDetails.metrics?.netBalance?.toLocaleString()}{' '}
                        {selectedTripDetails.metrics?.currency}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-3 text-xs bg-slate-50 p-3 rounded-lg">
                      <div>
                        <span className="text-slate-400">Planlaşdırılmış Qiymət:</span>
                        <p className="text-sm font-bold font-mono text-blue-600 mt-0.5">
                          +{selectedTripDetails.metrics?.plannedRevenue?.toLocaleString()}{' '}
                          {selectedTripDetails.metrics?.currency}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-400">Sürücünün Qeyd Etdiyi Xərclər:</span>
                        <p className="text-sm font-bold font-mono text-rose-600 mt-0.5">
                          -{selectedTripDetails.metrics?.totalExpenses?.toLocaleString()}{' '}
                          {selectedTripDetails.metrics?.currency}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-400">Qalan Xalis Gəlir:</span>
                        <p className="text-sm font-extrabold font-mono text-emerald-600 mt-0.5">
                          +{selectedTripDetails.metrics?.netBalance?.toLocaleString()}{' '}
                          {selectedTripDetails.metrics?.currency}
                        </p>
                      </div>
                    </div>

                    {/* Expenses list */}
                    <div>
                      <span className="text-xs font-bold text-slate-600 block mb-2">
                        Səfər üzrə qeydə alınmış fərdi xərclər (
                        {selectedTripDetails.expenses?.length || 0}):
                      </span>

                      {selectedTripDetails.expenses?.length === 0 ? (
                        <p className="text-xs text-slate-400 py-3 text-center">
                          Bu səfər üzrə heç bir xərc qeydə alınmayıb.
                        </p>
                      ) : (
                        <div className="divide-y divide-slate-100 text-xs">
                          {selectedTripDetails.expenses.map((exp: any) => (
                            <div key={exp.id} className="py-2.5 flex items-center justify-between">
                              <div>
                                <span className="font-semibold text-slate-800">
                                  {exp.category} • {exp.description || 'Açıqlama yoxdur'}
                                </span>
                                <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
                                  Tarix: {exp.date} • Qəbz: {exp.receiptNumber || 'Yoxdur'}
                                </p>
                              </div>
                              <span className="font-bold font-mono text-rose-600 text-sm">
                                -{exp.amount?.toLocaleString()} {exp.currency}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <span className="text-xs text-slate-400 font-mono">
                Səfər ID: {selectedTripDetails?.trip?.id}
              </span>
              <button
                onClick={closeTripDetails}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition cursor-pointer"
              >
                Bağla
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
