/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Users,
  Search,
  RefreshCw,
  Phone,
  Truck,
  MapPin,
  Building,
  CheckCircle2,
  Eye,
  X,
  Star,
} from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { CarrierFleetMap } from './CarrierFleetMap';

export interface DriverDirectoryItem {
  id: string;
  driverName: string;
  phone: string;
  companyName: string;
  tractorPlate: string;
  tractorBrand?: string;
  tractorModel: string;
  trailerPlate: string;
  trailerType: string;
  availability: string;
  latitude?: number;
  longitude?: number;
  city?: string;
  country?: string;
  gpsUpdatedAt?: string;
  gpsActive?: boolean;
  online?: boolean;
  referralCode?: string | null;
  ratingAverage?: number;
  ratingCount?: number;
  ratings?: Array<{ id: string; score: number; review?: string | null; ratedBy: string; createdAt?: string }>;
}

export const AdminDriversDirectoryView: React.FC = () => {
  const { language } = useTranslation();
  const [drivers, setDrivers] = useState<DriverDirectoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [onlineFilter, setOnlineFilter] = useState('ALL');
  const [trailerFilter, setTrailerFilter] = useState('ALL');
  const [selectedDriver, setSelectedDriver] = useState<DriverDirectoryItem | null>(null);
  const [score, setScore] = useState('5');
  const [review, setReview] = useState('');
  const [savingRating, setSavingRating] = useState(false);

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

  const trailerTypes = useMemo(
    () => Array.from(new Set(drivers.map((d) => d.trailerType).filter(Boolean))),
    [drivers],
  );

  const filteredDrivers = drivers.filter((d) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      d.driverName?.toLowerCase().includes(q) ||
      d.phone?.toLowerCase().includes(q) ||
      d.tractorPlate?.toLowerCase().includes(q) ||
      d.trailerPlate?.toLowerCase().includes(q) ||
      d.companyName?.toLowerCase().includes(q) ||
      d.id?.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'ALL' || d.availability === statusFilter;
    const matchesOnline =
      onlineFilter === 'ALL' || (onlineFilter === 'ONLINE' ? Boolean(d.online) : !d.online);
    const matchesTrailer = trailerFilter === 'ALL' || d.trailerType === trailerFilter;
    return matchesSearch && matchesStatus && matchesOnline && matchesTrailer;
  });

  const handleSelectFromMap = useCallback((id: string) => {
    const found = drivers.find((d) => d.id === id);
    if (found) setSelectedDriver(found);
  }, [drivers]);

  const submitRating = async () => {
    if (!selectedDriver) return;
    setSavingRating(true);
    try {
      const res = await fetch('/api/admin/ratings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          driverId: selectedDriver.id,
          score: Number(score),
          review,
          ratedBy: 'Admin',
        }),
      });
      if (res.ok) {
        setReview('');
        await fetchDrivers();
        const refreshed = await fetch('/api/carriers').then((r) => r.json());
        const next = (Array.isArray(refreshed) ? refreshed : []).find((d: DriverDirectoryItem) => d.id === selectedDriver.id);
        if (next) setSelectedDriver(next);
      }
    } finally {
      setSavingRating(false);
    }
  };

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
                Online sürücülərin xəritədə məkanı, filter və xal sistemi
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={fetchDrivers}
          className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
          title="Yenilə"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
        </button>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
          <MapPin className="w-4 h-4 text-emerald-600" />
          Online sürücü məkanları
        </div>
        <CarrierFleetMap drivers={filteredDrivers} onSelect={handleSelectFromMap} />
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Sürücü, telefon və ya nömrə..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
          <option value="ALL">Bütün statuslar</option>
          <option value="BOSH">Boş</option>
          <option value="DOLU">Dolu</option>
          <option value="TEZLIKLE">Tezliklə</option>
        </select>
        <select value={onlineFilter} onChange={(e) => setOnlineFilter(e.target.value)} className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
          <option value="ALL">Online / Offline</option>
          <option value="ONLINE">Online</option>
          <option value="OFFLINE">Offline</option>
        </select>
        <select value={trailerFilter} onChange={(e) => setTrailerFilter(e.target.value)} className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
          <option value="ALL">Bütün qoşqular</option>
          {trailerTypes.map((type) => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard label="Cəmi Daşıyıcılar" value={String(filteredDrivers.length)} />
        <StatCard label="Online" value={String(filteredDrivers.filter((d) => d.online).length)} />
        <StatCard label="Boş və Yükə Hazır" value={String(filteredDrivers.filter((d) => d.availability === 'BOSH').length)} />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">Daşıyıcılar bazası yüklənir...</div>
        ) : filteredDrivers.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">Filterə uyğun sürücü tapılmadı</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-700 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">Sürücü</th>
                  <th className="py-3.5 px-4">Əlaqə</th>
                  <th className="py-3.5 px-4">Nəqliyyat</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Xal</th>
                  <th className="py-3.5 px-4">Məkan</th>
                  <th className="py-3.5 px-4 text-right">Əməliyyat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDrivers.map((driver) => (
                  <tr key={driver.id} className="hover:bg-slate-50/80 cursor-pointer" onClick={() => setSelectedDriver(driver)}>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{driver.driverName}</div>
                      <div className="font-mono text-[10px] text-slate-400">{driver.id}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-slate-400" />{driver.phone}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold text-slate-900">{driver.tractorPlate}</div>
                      <div className="text-[10px] text-slate-500">{driver.tractorBrand} {driver.tractorModel}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="space-y-1">
                        {getAvailabilityBadge(driver.availability)}
                        <div className={`text-[10px] font-semibold ${driver.online ? 'text-emerald-600' : 'text-slate-400'}`}>
                          {driver.online ? 'Online' : 'Offline'}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1 font-semibold text-amber-600">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {driver.ratingCount ? Number(driver.ratingAverage).toFixed(1) : '—'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[11px]">
                      <div className="flex items-center gap-1"><MapPin className="w-3 h-3 text-red-500" />{driver.city || 'Bakı'}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={(e) => { e.stopPropagation(); setSelectedDriver(driver); }}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-600 font-semibold inline-flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" /> Detallar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedDriver && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl p-6 relative max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-base text-slate-900">{selectedDriver.driverName}</h3>
                <span className="font-mono text-xs text-blue-600">{selectedDriver.id}</span>
              </div>
              <button onClick={() => setSelectedDriver(null)} className="text-slate-400 p-1"><X className="w-5 h-5" /></button>
            </div>
            <div className="py-4 space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl space-y-2 border border-slate-200">
                <div className="flex justify-between"><span>Telefon</span><span className="font-bold">{selectedDriver.phone}</span></div>
                <div className="flex justify-between"><span>Şirkət</span><span className="font-semibold">{selectedDriver.companyName}</span></div>
                <div className="flex justify-between"><span>Referans</span><span className="font-semibold">{selectedDriver.referralCode || '—'}</span></div>
                <div className="flex justify-between"><span>Status</span>{getAvailabilityBadge(selectedDriver.availability)}</div>
              </div>
              <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100">
                <div className="font-bold">Son GPS: {selectedDriver.city || 'Bakı'} ({selectedDriver.online ? 'Online' : 'Offline'})</div>
              </div>
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-100 space-y-2">
                <div className="font-bold flex items-center gap-1"><Star className="w-3.5 h-3.5" /> Rəy və xal</div>
                {(selectedDriver.ratings || []).length === 0 ? (
                  <div className="text-slate-500">Hələ rəy yoxdur.</div>
                ) : (
                  (selectedDriver.ratings || []).map((item) => (
                    <div key={item.id} className="border-t border-amber-100 pt-2">
                      <div className="font-semibold">{item.score}/5 · {item.ratedBy}</div>
                      <div>{item.review || 'Rəy yazılmayıb'}</div>
                    </div>
                  ))
                )}
                <div className="flex gap-2 pt-2">
                  <select value={score} onChange={(e) => setScore(e.target.value)} className="text-xs border border-slate-200 rounded-lg px-2 py-1.5">
                    {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} xal</option>)}
                  </select>
                  <input value={review} onChange={(e) => setReview(e.target.value)} placeholder="Rəy" className="flex-1 text-xs border border-slate-200 rounded-lg px-2 py-1.5" />
                  <button onClick={submitRating} disabled={savingRating} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold">
                    Yaz
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="bg-white p-4 rounded-xl border border-slate-200">
    <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{label}</div>
    <div className="text-2xl font-black text-slate-900 mt-1">{value}</div>
  </div>
);
