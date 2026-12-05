/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  Check,
  Ban,
  FileQuestion,
  MessageSquare,
  Clock,
  MapPin,
  Radio,
  FileText,
  Truck,
  ArrowRight,
} from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { useLogistics } from '../../context/LogisticsContext';
import { formatCurrency } from '../../services/currency';

interface AdminReviewDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminReviewDrawer: React.FC<AdminReviewDrawerProps> = ({
  isOpen,
  onClose,
}) => {
  const { t } = useTranslation();
  const {
    driver,
    changeRequests,
    inquiries,
    messages,
    orders,
    trips,
    adminApproveChangeRequest,
    adminRejectChangeRequest,
  } = useLogistics();

  const [activeAdminTab, setActiveAdminTab] = useState<'requests' | 'inquiries' | 'messages' | 'overview'>('requests');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white w-full max-w-lg h-full shadow-2xl flex flex-col border-l border-slate-200 animate-in slide-in-from-right duration-200">
        {/* Drawer Header */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-blue-600 rounded-lg">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">
                {t('admin.drawer_title')}
              </h3>
              <p className="text-[11px] text-slate-400">
                {t('admin.drawer_desc')}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-4 p-1 bg-slate-100 border-b border-slate-200 text-xs font-semibold shrink-0">
          <button
            onClick={() => setActiveAdminTab('requests')}
            className={`py-2 px-1 text-center rounded-lg transition-all truncate ${
              activeAdminTab === 'requests'
                ? 'bg-white text-slate-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Dəyişikliklər ({changeRequests.filter((r) => r.status === 'pending').length})
          </button>
          <button
            onClick={() => setActiveAdminTab('inquiries')}
            className={`py-2 px-1 text-center rounded-lg transition-all truncate ${
              activeAdminTab === 'inquiries'
                ? 'bg-white text-slate-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sorğular ({inquiries.length})
          </button>
          <button
            onClick={() => setActiveAdminTab('messages')}
            className={`py-2 px-1 text-center rounded-lg transition-all truncate ${
              activeAdminTab === 'messages'
                ? 'bg-white text-slate-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Müraciətlər ({messages.length})
          </button>
          <button
            onClick={() => setActiveAdminTab('overview')}
            className={`py-2 px-1 text-center rounded-lg transition-all truncate ${
              activeAdminTab === 'overview'
                ? 'bg-white text-slate-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Monitorinq
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
          {/* TAB 1: Profile Change Requests (Approve / Reject) */}
          {activeAdminTab === 'requests' && (
            <div className="space-y-3">
              <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-100 text-slate-700 leading-relaxed">
                <span className="font-bold text-blue-900 block mb-0.5">
                  Təsdiq Mexanizmi Nümayişi
                </span>
                Sürücünün nəqliyyat və ya sürücülük vəsiqəsi dəyişiklikləri inzibatçı tərəfindən təsdiq edildikdə dərhal aktiv profilə tətbiq olunur.
              </div>

              {changeRequests.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-xl text-slate-400">
                  {t('admin.no_pending')}
                </div>
              ) : (
                changeRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-xs space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 text-xs">
                        {req.driverName} ({req.fieldTitle})
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          req.status === 'pending'
                            ? 'bg-amber-100 text-amber-800'
                            : req.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {t(`settings.req_status.${req.status}`)}
                      </span>
                    </div>

                    <div className="p-2.5 bg-slate-50 rounded-lg space-y-1 text-[11px]">
                      <div>
                        <span className="text-slate-400">Hazırkı dəyər: </span>
                        <span className="line-through text-slate-500">{req.oldValue}</span>
                      </div>
                      <div>
                        <span className="text-slate-400">Yeni tələb: </span>
                        <strong className="text-blue-700">{req.newValue}</strong>
                      </div>
                      {req.newDocumentName && (
                        <div className="text-slate-600 flex items-center gap-1 font-medium pt-0.5">
                          <FileText className="w-3 h-3 text-blue-600" />
                          <span>{req.newDocumentName}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-slate-400">
                        {req.submittedAt}
                      </span>

                      {req.status === 'pending' ? (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => adminRejectChangeRequest(req.id)}
                            className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg font-bold flex items-center gap-1 transition-colors"
                          >
                            <Ban className="w-3 h-3" />
                            <span>{t('admin.reject')}</span>
                          </button>
                          <button
                            onClick={() => adminApproveChangeRequest(req.id)}
                            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold flex items-center gap-1 transition-colors shadow-xs"
                          >
                            <Check className="w-3 h-3" />
                            <span>{t('admin.approve')}</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-[10px] font-semibold text-slate-500">
                          Yoxlanılıb: {req.reviewedAt}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 2: Load Inquiries ("Maraqlanıram") */}
          {activeAdminTab === 'inquiries' && (
            <div className="space-y-3">
              {inquiries.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-xl text-slate-400">
                  Hələ heç bir yük üçün qiymət sorğusu göndərilməyib.
                </div>
              ) : (
                inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-blue-600">
                        {inq.loadRef}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                        Qəbul edildi
                      </span>
                    </div>

                    <div className="text-slate-800">
                      <span className="font-bold">{inq.driverName}</span> tərəfindən daşıma təklifi:
                    </div>

                    {inq.requestedPrice ? (
                      <div className="p-2 bg-emerald-50 text-emerald-800 rounded-lg font-bold font-mono">
                        Təklif edilən qiymət: {formatCurrency(inq.requestedPrice, inq.currency)}
                      </div>
                    ) : (
                      <div className="text-slate-500 text-[11px]">
                        Qiymət təklif edilməyib (ümumi maraq).
                      </div>
                    )}

                    {inq.message && (
                      <p className="text-slate-600 bg-slate-50 p-2 rounded-lg text-[11px]">
                        "{inq.message}"
                      </p>
                    )}

                    <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-100">
                      Tarix: {inq.createdAt}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 3: Driver Messages ("Yük istə" / "Əlaqə saxla") */}
          {activeAdminTab === 'messages' && (
            <div className="space-y-3">
              {messages.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-xl text-slate-400">
                  Sürücü tərəfindən göndərilmiş müraciət yoxdur.
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">
                        {msg.type === 'load_request' ? 'Yük İstəyi' : 'Əlaqə Müraciəti'}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {msg.createdAt}
                      </span>
                    </div>

                    <p className="text-slate-700 bg-slate-50 p-2.5 rounded-lg leading-relaxed">
                      "{msg.message}"
                    </p>

                    {msg.locationShared && (
                      <div className="p-2 bg-blue-50 text-blue-800 rounded-lg flex items-center gap-1.5 text-[11px]">
                        <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span>Məkan: <strong>{msg.locationAddress}</strong></span>
                      </div>
                    )}

                    <div className="text-[10px] text-slate-400">
                      Göndərən: {msg.driverName}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 4: Driver Availability & Fleet Telemetry Overview */}
          {activeAdminTab === 'overview' && (
            <div className="space-y-3">
              <div className="p-3 bg-slate-900 text-white rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold">Sürücü Mövcudluğu</span>
                  <span
                    className={`font-bold px-2 py-0.5 rounded text-[10px] ${
                      driver.availability === 'BOSH'
                        ? 'bg-emerald-500 text-white'
                        : driver.availability === 'DOLU'
                        ? 'bg-amber-500 text-white'
                        : 'bg-blue-500 text-white'
                    }`}
                  >
                    {driver.availability}
                  </span>
                </div>
                <div className="text-[11px] text-slate-300">
                  Son status yenilənməsi: <strong className="text-white">{driver.availabilityUpdatedAt}</strong>
                </div>
                <div className="text-[11px] text-slate-300">
                  Son GPS koordinatı: <strong className="text-white">{driver.lastGpsLocation.city}</strong> ({driver.gpsUpdatedAt})
                </div>
              </div>

              {/* Order & Trip Pricing Isolation Matrix */}
              <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
                <h4 className="font-bold text-slate-900">Qiymət İkiqatlığı (Order vs Trip)</h4>
                <p className="text-[11px] text-slate-500">
                  İnzibatçının müqavilə qiyməti ilə sürücünün daxili qiyməti ayrı saxlanılır:
                </p>

                <div className="divide-y divide-slate-100 text-[11px]">
                  {orders.map((ord) => {
                    const linkedTrip = trips.find((t) => t.id === ord.tripId);
                    return (
                      <div key={ord.id} className="py-2 flex items-center justify-between">
                        <div>
                          <span className="font-mono font-bold text-slate-800">{ord.referenceNumber}</span>
                          <span className="text-slate-400 block">{ord.originCity} ➔ {ord.destinationCity}</span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-blue-700 block font-mono">
                            Admin: {formatCurrency(ord.agreedCommercialPrice, ord.agreedPriceCurrency)}
                          </span>
                          <span className="font-semibold text-emerald-700 block font-mono">
                            Sürücü: {linkedTrip ? formatCurrency(linkedTrip.driverTripPrice, linkedTrip.driverPriceCurrency) : '—'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 shrink-0 flex justify-end">
          <button
            onClick={onClose}
            className="w-full h-11 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors"
          >
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
};
