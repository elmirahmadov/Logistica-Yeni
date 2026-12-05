/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  User,
  Truck,
  CreditCard,
  Building,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  Plus,
  X,
  Edit2,
  ShieldAlert,
  Globe,
  Upload,
  LogOut,
} from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { useLogistics } from '../../context/LogisticsContext';
import { ProfileChangeRequest, Language } from '../../types';

interface SettingsViewProps {
  onLogout?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onLogout }) => {
  const { t, language, setLanguage } = useTranslation();
  const {
    driver,
    changeRequests,
    submitProfileChangeRequest,
    updateDirectContactInfo,
  } = useLogistics();

  // Direct editing for phone and email
  const [directEditing, setDirectEditing] = useState(false);
  const [phoneVal, setPhoneVal] = useState(driver.phone);
  const [emailVal, setEmailVal] = useState(driver.email || '');

  // Change request modal state
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [reqCategory, setReqCategory] = useState<ProfileChangeRequest['category']>('tractor');
  const [reqFieldTitle, setReqFieldTitle] = useState('Dartıcı dövlət nömrə nişanı');
  const [reqOldVal, setReqOldVal] = useState(driver.tractor.plateNumber);
  const [reqNewVal, setReqNewVal] = useState('');
  const [reqDocName, setReqDocName] = useState('');
  const [reqSubmitted, setReqSubmitted] = useState(false);

  const pendingRequests = changeRequests.filter((r) => r.driverId === driver.id);

  const handleSaveDirect = (e: React.FormEvent) => {
    e.preventDefault();
    updateDirectContactInfo(phoneVal, emailVal);
    setDirectEditing(false);
  };

  const handleCategoryChange = (cat: ProfileChangeRequest['category']) => {
    setReqCategory(cat);
    if (cat === 'tractor') {
      setReqFieldTitle('Dartıcı dövlət nömrə nişanı');
      setReqOldVal(driver.tractor.plateNumber);
    } else if (cat === 'trailer') {
      setReqFieldTitle('Qoşqu dövlət nömrə nişanı');
      setReqOldVal(driver.trailer.plateNumber);
    } else if (cat === 'license') {
      setReqFieldTitle('Sürücülük vəsiqəsi kateqoriyaları');
      setReqOldVal(driver.licenseCategories.join(', '));
    } else {
      setReqFieldTitle('Texniki Pasport / CMR Sığorta sənədi');
      setReqOldVal('Mövcud təsdiqlənmiş sənəd');
    }
  };

  const handleSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqNewVal.trim()) return;

    submitProfileChangeRequest(
      reqCategory,
      reqFieldTitle,
      reqOldVal,
      reqNewVal,
      reqDocName || undefined
    );

    setReqSubmitted(true);
    setTimeout(() => {
      setReqSubmitted(false);
      setReqNewVal('');
      setReqDocName('');
      setRequestModalOpen(false);
    }, 1500);
  };

  return (
    <div className="space-y-4 pb-20">
      {/* Top Header */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 tracking-tight">
          {t('settings.title')}
        </h2>
        <p className="text-xs text-slate-500">
          Sürücü profil məlumatları, nəqliyyat və inzibati təsdiqləmələr
        </p>
      </div>

      {/* Language Switcher Section */}
      <section className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2 mb-3">
          <Globe className="w-4 h-4 text-blue-600" />
          <h3 className="text-xs font-bold text-slate-900">
            {t('settings.language')}
          </h3>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { code: 'az', label: 'Azərbaycan', flag: '🇦🇿' },
              { code: 'ru', label: 'Русский', flag: '🇷🇺' },
              { code: 'en', label: 'English', flag: '🇬🇧' },
            ] as { code: Language; label: string; flag: string }[]
          ).map((lang) => (
            <button
              key={lang.code}
              onClick={() => setLanguage(lang.code)}
              className={`p-2.5 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-2 min-h-[44px] ${
                language === lang.code
                  ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span>{lang.flag}</span>
              <span>{lang.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 1. Personal & Contact Information (Direct Editing Permitted) */}
      <section className="bg-white rounded-2xl p-4.5 border border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-blue-600" />
            <h3 className="text-xs font-bold text-slate-900">
              {t('settings.driver_info')}
            </h3>
          </div>

          {!directEditing ? (
            <button
              onClick={() => setDirectEditing(true)}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Əlaqəni dəyiş</span>
            </button>
          ) : (
            <button
              onClick={() => setDirectEditing(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              {t('common.cancel')}
            </button>
          )}
        </div>

        {!directEditing ? (
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[10px] text-slate-400 block font-medium">Ad, Soyad</span>
              <span className="font-bold text-slate-900">{driver.firstName} {driver.lastName}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block font-medium">Doğum tarixi</span>
              <span className="font-semibold text-slate-800">{driver.birthDate}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block font-medium">Telefon</span>
              <span className="font-bold text-slate-900 font-mono">{driver.phone}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block font-medium">E-poçt</span>
              <span className="font-semibold text-slate-800 truncate block">{driver.email || '—'}</span>
            </div>
            <div className="col-span-2 pt-1 border-t border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 block font-medium">FİN / Ş.V. nömrəsi</span>
                <span className="font-mono font-bold text-slate-900">{driver.idNumber}</span>
              </div>
              <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                Təsdiqlənib
              </span>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveDirect} className="space-y-3 pt-1 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Telefon nömrəsi *
              </label>
              <input
                type="text"
                required
                value={phoneVal}
                onChange={(e) => setPhoneVal(e.target.value)}
                className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-mono text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                E-poçt ünvanı
              </label>
              <input
                type="email"
                value={emailVal}
                onChange={(e) => setEmailVal(e.target.value)}
                className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDirectEditing(false)}
                className="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold"
              >
                {t('settings.save_direct')}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Administrative Approval Notice Banner */}
      <div className="p-3.5 bg-blue-50/70 rounded-2xl border border-blue-200 flex items-start gap-3 text-xs text-blue-900">
        <ShieldAlert className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <span className="font-bold text-blue-950 block mb-0.5">
            İnzibati Moderasiya Qaydası
          </span>
          <p className="text-blue-800">
            {t('settings.request_rule_notice')}
          </p>
        </div>
      </div>

      {/* 2. Vehicle & Driving License (Requires Admin Moderation) */}
      <section className="bg-white rounded-2xl p-4.5 border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-blue-600" />
            <h3 className="text-xs font-bold text-slate-900">
              {t('settings.vehicle_info')} və {t('settings.driving_license')}
            </h3>
          </div>

          <button
            onClick={() => setRequestModalOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1 transition-colors shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('settings.update_request')}</span>
          </button>
        </div>

        {/* Tractor details */}
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
          <div className="flex items-center justify-between font-bold text-slate-900">
            <span>TIR Dartıcı (Tractor)</span>
            <span className="font-mono text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
              {driver.tractor.plateNumber}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-slate-600">
            <div>
              <span className="text-[10px] text-slate-400 block font-medium">Marka, Model</span>
              <span className="font-semibold text-slate-800">{driver.tractor.brand} {driver.tractor.model}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block font-medium">İl / Ölkə</span>
              <span className="font-semibold text-slate-800">{driver.tractor.year} · {driver.tractor.country}</span>
            </div>
            <div className="col-span-2">
              <span className="text-[10px] text-slate-400 block font-medium">Texniki göstəricilər</span>
              <span className="text-slate-700">{driver.tractor.techInfo}</span>
            </div>
          </div>
        </div>

        {/* Trailer details */}
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
          <div className="flex items-center justify-between font-bold text-slate-900">
            <span>Yarımqoşqu (Trailer)</span>
            <span className="font-mono text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
              {driver.trailer.plateNumber}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-slate-600">
            <div>
              <span className="text-[10px] text-slate-400 block font-medium">Növ / Həcm</span>
              <span className="font-semibold text-slate-800">Tentli · {driver.trailer.capacityCbm} m³</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block font-medium">Maksimal yük çəkisi</span>
              <span className="font-bold text-slate-800 font-mono">{driver.trailer.maxCargoWeightTons} ton</span>
            </div>
            <div className="col-span-2">
              <span className="text-[10px] text-slate-400 block font-medium">Spesifikasiya</span>
              <span className="text-slate-700">{driver.trailer.specifications}</span>
            </div>
          </div>
        </div>

        {/* Driving License */}
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
          <div className="flex items-center justify-between font-bold text-slate-900">
            <span>Sürücülük Vəsiqəsi</span>
            <span className="font-mono text-slate-900">{driver.licenseNumber}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-slate-600">
            <div>
              <span className="text-[10px] text-slate-400 block font-medium">Kateqoriyalar</span>
              <span className="font-bold text-slate-900 font-mono">{driver.licenseCategories.join(', ')}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block font-medium">Bitmə tarixi</span>
              <span className="font-mono text-slate-800">{driver.licenseExpiry}</span>
            </div>
          </div>
        </div>

        {/* Carrier Company Info */}
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
          <div className="flex items-center justify-between font-bold text-slate-900">
            <span className="flex items-center gap-1.5">
              <Building className="w-4 h-4 text-slate-500" />
              <span>{t('settings.carrier_company')}</span>
            </span>
            <span className="text-slate-500 font-normal">
              {driver.ownsVehicle ? t('auth.own_vehicle') : t('auth.company_vehicle')}
            </span>
          </div>
          {driver.carrierCompany && (
            <div className="grid grid-cols-2 gap-2 text-slate-600 pt-1">
              <div>
                <span className="text-[10px] text-slate-400 block font-medium">Şirkət</span>
                <span className="font-bold text-slate-900">{driver.carrierCompany.companyName}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-medium">VÖEN</span>
                <span className="font-mono text-slate-800">{driver.carrierCompany.taxNumber}</span>
              </div>
              <div className="col-span-2">
                <span className="text-[10px] text-slate-400 block font-medium">Əlaqələndirici</span>
                <span className="text-slate-800">{driver.carrierCompany.contactPerson} · {driver.carrierCompany.phone}</span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 3. Pending Change Requests History */}
      <section className="bg-white rounded-2xl p-4.5 border border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-amber-600" />
          <h3 className="text-xs font-bold text-slate-900">
            {t('settings.pending_requests')} ({pendingRequests.length})
          </h3>
        </div>

        {pendingRequests.length === 0 ? (
          <p className="text-xs text-slate-400 p-3 bg-slate-50 rounded-xl text-center">
            {t('admin.no_pending')}
          </p>
        ) : (
          <div className="space-y-2.5">
            {pendingRequests.map((req) => (
              <div
                key={req.id}
                className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{req.fieldTitle}</span>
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

                <div className="text-[11px] text-slate-600 space-y-0.5">
                  <div>
                    <span className="text-slate-400">Əvvəlki: </span>
                    <span className="line-through">{req.oldValue}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Yeni tələb: </span>
                    <strong className="text-blue-700">{req.newValue}</strong>
                  </div>
                  {req.newDocumentName && (
                    <div className="text-slate-500 flex items-center gap-1 text-[10px] pt-0.5">
                      <FileText className="w-3 h-3 text-slate-400" />
                      <span>{req.newDocumentName}</span>
                    </div>
                  )}
                </div>

                <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-200 flex justify-between">
                  <span>Göndərilib: {req.submittedAt}</span>
                  {req.adminNote && <span className="text-rose-600">{req.adminNote}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Logout Action */}
      {onLogout && (
        <section className="pt-2">
          <button
            type="button"
            onClick={onLogout}
            className="w-full py-3.5 px-4 rounded-2xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs"
          >
            <LogOut className="w-4 h-4 text-rose-600" />
            <span>{t('auth.logout_btn')}</span>
          </button>
        </section>
      )}

      {/* Change Request Modal */}
      {requestModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-base font-bold text-slate-900">
                {t('settings.update_request')}
              </h3>
              <button
                onClick={() => setRequestModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {reqSubmitted ? (
              <div className="py-8 text-center flex flex-col items-center justify-center">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mb-2 animate-bounce" />
                <p className="text-sm font-bold text-slate-900">
                  {t('settings.request_submitted')}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitRequest} className="space-y-3.5 text-xs">
                {/* Category select */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Dəyişiklik kateqoriyası *
                  </label>
                  <select
                    value={reqCategory}
                    onChange={(e) =>
                      handleCategoryChange(e.target.value as ProfileChangeRequest['category'])
                    }
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-semibold focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    <option value="tractor">Dartıcı (Tractor) Məlumatları</option>
                    <option value="trailer">Yarımqoşqu (Trailer) Məlumatları</option>
                    <option value="license">Sürücülük Vəsiqəsi və Kateqoriyalar</option>
                    <option value="documents">Rəsmi Texniki Sənədlər / CMR</option>
                  </select>
                </div>

                {/* Field Title */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Dəyişdirilən parametr *
                  </label>
                  <input
                    type="text"
                    required
                    value={reqFieldTitle}
                    onChange={(e) => setReqFieldTitle(e.target.value)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-medium"
                  />
                </div>

                {/* Current Value */}
                <div>
                  <label className="block font-semibold text-slate-500 mb-1">
                    Hazırkı təsdiqlənmiş dəyər
                  </label>
                  <input
                    type="text"
                    disabled
                    value={reqOldVal}
                    className="w-full p-2.5 bg-slate-100 border border-slate-200 rounded-xl text-slate-600 font-mono"
                  />
                </div>

                {/* New Value */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Yeni təklif olunan məlumat *
                  </label>
                  <input
                    type="text"
                    required
                    value={reqNewVal}
                    onChange={(e) => setReqNewVal(e.target.value)}
                    placeholder="Məs: 99-ZZ-999 və ya yeni model"
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-medium focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>

                {/* Document attachment */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Təsdiqedici sənəd yüklə (Texpasport / Vəsiqə)
                  </label>
                  <div className="flex items-center gap-2">
                    <label className="flex-1 cursor-pointer p-2.5 bg-slate-50 hover:bg-slate-100 border border-dashed border-slate-300 rounded-xl text-center text-slate-600 transition-colors">
                      <span className="text-[11px] font-medium">
                        {reqDocName || 'Sənəd seçin (PDF, JPG)'}
                      </span>
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) setReqDocName(file.name);
                        }}
                      />
                    </label>
                    {reqDocName && (
                      <button
                        type="button"
                        onClick={() => setReqDocName('')}
                        className="p-2 text-slate-400 hover:text-rose-600 rounded-lg"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setRequestModalOpen(false)}
                    className="w-full h-11 rounded-xl text-slate-700 bg-slate-100 hover:bg-slate-200 font-semibold"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="submit"
                    className="w-full h-11 rounded-xl text-white bg-blue-600 hover:bg-blue-700 font-bold shadow-md shadow-blue-600/20"
                  >
                    {t('settings.submit_request')}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
