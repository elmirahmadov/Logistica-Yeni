/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  RefreshCw,
  Phone,
  Truck,
  MapPin,
  Building,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Eye,
  X,
  FileText,
} from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';

export interface DriverDirectoryItem {
  id: string;
  driverName: string;
  phone: string;
  companyName: string;
  tractorPlate: string;
  tractorModel: string;
  trailerPlate: string;
  trailerType: string;
  availability: string;
  latitude?: number;
  longitude?: number;
  city?: string;
  country?: string;
  gpsUpdatedAt?: string;
}

export const AdminDriversDirectoryView: React.FC = () => {
  const { language } = useTranslation();
  const [drivers, setDrivers] = useState<DriverDirectoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDriver, setSelectedDriver] = useState<DriverDirectoryItem | null>(null);

  const fetchDrivers = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/carriers');
      if (res.ok) {
        const data = await res.json();
        setDrivers(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Error fetching driver directory:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrivers();
  }, []);

  const filteredDrivers = drivers.filter((d) => {
    const q = searchQuery.toLowerCase();
    return (
      d.driverName?.toLowerCase().includes(q) ||
      d.phone?.toLowerCase().includes(q) ||
      d.tractorPlate?.toLowerCase().includes(q) ||
      d.trailerPlate?.toLowerCase().includes(q) ||
      d.companyName?.toLowerCase().includes(q) ||
      d.id?.toLowerCase().includes(q)
    );
  });

  const getAvailabilityBadge = (avail: string) => {
    if (avail === 'BOSH') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          Boş / Təklifə Açıq
        </span>
      );
    }
    if (avail === 'DOLU') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
          Reysdə / Dolu
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
        Tezliklə Boşalır
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-100">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 leading-tight">
                {language === 'az' ? 'Aktiv Daşıyıcı və Sürücü Reyestri' : language === 'ru' ? 'Реестр активных перевозчиков и водителей' : 'Active Carrier & Driver Directory'}
              </h2>
              <p className="text-xs text-slate-500">
                {language === 'az'
                  ? 'Təsdiqlənmiş və aktivləşdirilmiş bütün sürücülər və nəqliyyat vasitələri'
                  : language === 'ru'
                  ? 'Все подтвержденные и активные водители и транспортные средства'
                  : 'All verified and activated drivers and transport fleet records'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={language === 'az' ? 'Sürücü, telefon və ya nömrə...' : language === 'ru' ? 'Поиск водителя, номера...' : 'Search driver, phone or plate...'}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
            />
          </div>

          <button
            onClick={fetchDrivers}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition flex items-center justify-center cursor-pointer shrink-0"
            title="Yenilə"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* Driver Count Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Cəmi Daşıyıcılar</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{drivers.length}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-600">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Boş və Yükə Hazır</div>
            <div className="text-2xl font-black text-emerald-600 mt-1">
              {drivers.filter((d) => d.availability === 'BOSH').length}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Reysdə / Dolu</div>
            <div className="text-2xl font-black text-blue-600 mt-1">
              {drivers.filter((d) => d.availability === 'DOLU').length}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
            <Truck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Desktop Table View */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs flex flex-col items-center justify-center gap-2">
            <RefreshCw className="w-6 h-6 animate-spin text-blue-600" />
            <span>Daşıyıcılar bazası yüklənir...</span>
          </div>
        ) : filteredDrivers.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <span>Axtarışa uyğun aktiv sürücü tapılmadı</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-700 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">Sürücü və Kod</th>
                  <th className="py-3.5 px-4">Əlaqə</th>
                  <th className="py-3.5 px-4">Dartıcı (TIR)</th>
                  <th className="py-3.5 px-4">Qoşqu</th>
                  <th className="py-3.5 px-4">Şirkət / Tərəfdaş</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Son Məkan</th>
                  <th className="py-3.5 px-4 text-right">Əməliyyat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDrivers.map((driver) => (
                  <tr
                    key={driver.id}
                    className="hover:bg-slate-50/80 transition cursor-pointer"
                    onClick={() => setSelectedDriver(driver)}
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center shrink-0">
                          {driver.driverName ? driver.driverName[0] : 'S'}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">{driver.driverName}</div>
                          <div className="font-mono text-[10px] text-slate-400">{driver.id}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono font-medium text-slate-700">
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{driver.phone}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded inline-block">
                        {driver.tractorPlate}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">{driver.tractorModel}</div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-mono font-semibold text-slate-800">
                        {driver.trailerPlate}
                      </div>
                      <div className="text-[10px] text-slate-500 uppercase">{driver.trailerType}</div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1 text-slate-800 font-medium">
                        <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[140px]">{driver.companyName}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      {getAvailabilityBadge(driver.availability)}
                    </td>

                    <td className="py-3.5 px-4 text-[11px]">
                      <div className="flex items-center gap-1 text-slate-700 font-medium">
                        <MapPin className="w-3 h-3 text-red-500 shrink-0" />
                        <span>
                          {driver.city || 'Bakı'}, {driver.country || 'Azərbaycan'}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                        {driver.gpsUpdatedAt || 'Bu gün'}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedDriver(driver);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-600 font-semibold transition inline-flex items-center gap-1 text-xs"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Detallar</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Driver Detail Modal */}
      {selectedDriver && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl p-6 relative max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  {selectedDriver.driverName ? selectedDriver.driverName[0] : 'S'}
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">
                    {selectedDriver.driverName}
                  </h3>
                  <span className="font-mono text-xs text-blue-600 font-semibold">
                    {selectedDriver.id}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSelectedDriver(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl space-y-2 border border-slate-200">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Əlaqə və Şirkət
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Telefon:</span>
                  <span className="font-mono font-bold text-slate-900">{selectedDriver.phone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Daşıyıcı:</span>
                  <span className="font-semibold text-slate-900">{selectedDriver.companyName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Cari Status:</span>
                  <div>{getAvailabilityBadge(selectedDriver.availability)}</div>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl space-y-2 border border-slate-200">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Nəqliyyat Vasitələri
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Dartıcı (TIR):</span>
                  <span className="font-mono font-bold text-slate-900">
                    {selectedDriver.tractorPlate} ({selectedDriver.tractorModel})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Qoşqu:</span>
                  <span className="font-mono font-bold text-slate-900">
                    {selectedDriver.trailerPlate} ({selectedDriver.trailerType})
                  </span>
                </div>
              </div>

              <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100 flex items-center gap-2.5 text-emerald-900">
                <MapPin className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <div className="font-bold">Son GPS Məkanı:</div>
                  <div className="text-emerald-800 text-[11px]">
                    {selectedDriver.city || 'Bakı'}, {selectedDriver.country || 'Azərbaycan'} (
                    {selectedDriver.gpsUpdatedAt || 'Bu gün'})
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setSelectedDriver(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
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
