/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  Search,
  MapPin,
  Calendar,
  Thermometer,
  Truck,
  CheckCircle2,
  X,
  FileQuestion,
  ArrowRight,
  SlidersHorizontal,
  RotateCcw,
} from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { useLogistics } from '../../context/LogisticsContext';
import { Load, TrailerType, Currency } from '../../types';

export const ActiveLoadsView: React.FC = () => {
  const { t } = useTranslation();
  const { loads, submitLoadInquiry } = useLogistics();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLoad, setSelectedLoad] = useState<Load | null>(null);

  // Filter modal & applied filters state
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [appliedCountry, setAppliedCountry] = useState<string>('all');
  const [appliedCity, setAppliedCity] = useState<string>('all');
  const [appliedTrailer, setAppliedTrailer] = useState<string>('all');

  // Draft filters inside the modal
  const [draftCountry, setDraftCountry] = useState<string>('all');
  const [draftCity, setDraftCity] = useState<string>('all');
  const [draftTrailer, setDraftTrailer] = useState<string>('all');

  // Inquiry modal state
  const [inquiryModalOpen, setInquiryModalOpen] = useState(false);
  const [inquiryPrice, setInquiryPrice] = useState<string>('');
  const [inquiryCurrency, setInquiryCurrency] = useState<Currency>('EUR');
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [inquirySubmitted, setInquirySubmitted] = useState(false);

  // Available countries derived from loads
  const availableCountries = useMemo(() => {
    const set = new Set<string>();
    loads.forEach((l) => {
      if (l.originCountry) set.add(l.originCountry);
      if (l.destinationCountry) set.add(l.destinationCountry);
    });
    return Array.from(set).sort();
  }, [loads]);

  // Available cities dependent on selected draft country
  const availableCities = useMemo(() => {
    const set = new Set<string>();
    loads.forEach((l) => {
      if (draftCountry === 'all') {
        if (l.originCity) set.add(l.originCity);
        if (l.destinationCity) set.add(l.destinationCity);
      } else {
        if (l.originCountry === draftCountry && l.originCity) set.add(l.originCity);
        if (l.destinationCountry === draftCountry && l.destinationCity) set.add(l.destinationCity);
      }
    });
    return Array.from(set).sort();
  }, [loads, draftCountry]);

  // When draft country changes, if draft city is not in new available cities, reset draft city
  const handleCountryChange = (country: string) => {
    setDraftCountry(country);
    if (country === 'all') {
      // keep city if still valid, or reset
    } else {
      const validCities = new Set<string>();
      loads.forEach((l) => {
        if (l.originCountry === country && l.originCity) validCities.add(l.originCity);
        if (l.destinationCountry === country && l.destinationCity) validCities.add(l.destinationCity);
      });
      if (draftCity !== 'all' && !validCities.has(draftCity)) {
        setDraftCity('all');
      }
    }
  };

  const handleOpenFilterModal = () => {
    setDraftCountry(appliedCountry);
    setDraftCity(appliedCity);
    setDraftTrailer(appliedTrailer);
    setFilterModalOpen(true);
  };

  const handleApplyFilters = () => {
    setAppliedCountry(draftCountry);
    setAppliedCity(draftCity);
    setAppliedTrailer(draftTrailer);
    setFilterModalOpen(false);
  };

  const handleResetFilters = () => {
    setDraftCountry('all');
    setDraftCity('all');
    setDraftTrailer('all');
    setAppliedCountry('all');
    setAppliedCity('all');
    setAppliedTrailer('all');
    setFilterModalOpen(false);
  };

  // Count active filters
  const activeFilterCount =
    (appliedCountry !== 'all' ? 1 : 0) +
    (appliedCity !== 'all' ? 1 : 0) +
    (appliedTrailer !== 'all' ? 1 : 0);

  // Filtered loads list
  const filteredLoads = loads.filter((load) => {
    const matchesSearch =
      !searchQuery ||
      load.originCity.toLowerCase().includes(searchQuery.toLowerCase()) ||
      load.originCountry.toLowerCase().includes(searchQuery.toLowerCase()) ||
      load.destinationCity.toLowerCase().includes(searchQuery.toLowerCase()) ||
      load.destinationCountry.toLowerCase().includes(searchQuery.toLowerCase()) ||
      load.cargoName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      load.referenceNumber.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCountry =
      appliedCountry === 'all' ||
      load.originCountry === appliedCountry ||
      load.destinationCountry === appliedCountry;

    const matchesCity =
      appliedCity === 'all' ||
      load.originCity === appliedCity ||
      load.destinationCity === appliedCity;

    const matchesTrailer =
      appliedTrailer === 'all' || load.requiredTrailerType === appliedTrailer;

    return matchesSearch && matchesCountry && matchesCity && matchesTrailer;
  });

  const handleOpenInquiry = (load: Load) => {
    setSelectedLoad(load);
    setInquiryModalOpen(true);
  };

  const handleSendInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLoad) return;

    submitLoadInquiry(
      selectedLoad.id,
      inquiryPrice ? parseFloat(inquiryPrice) : undefined,
      inquiryCurrency,
      inquiryMessage
    );

    setInquirySubmitted(true);
    setTimeout(() => {
      setInquirySubmitted(false);
      setInquiryPrice('');
      setInquiryMessage('');
      setInquiryModalOpen(false);
    }, 1600);
  };

  const trailerTypeLabels: Record<TrailerType, string> = {
    curtain: 'Tentli (Curtain-side)',
    refrigerated: 'Soyuduculu (Ref)',
    flatbed: 'Açıq bortlu (Flatbed)',
    lowbed: 'Ağırtonnajlı (Lowbed)',
    container: 'Konteyner daşıyıcı',
    other: 'Digər',
  };

  return (
    <div className="space-y-4 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            {t('loads.title')}
          </h2>
          <p className="text-xs text-slate-500">
            {filteredLoads.length} {t('common.all').toLowerCase()}
          </p>
        </div>
      </div>

      {/* Search & Single Unified Filter Control */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          {/* Search bar */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('loads.search_placeholder')}
              className="w-full pl-10 pr-4 py-2.5 text-xs text-slate-900 bg-white rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Single Unified "Filtr" Button */}
          <button
            type="button"
            onClick={handleOpenFilterModal}
            className={`h-10 px-3.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
              activeFilterCount > 0
                ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-600/20'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{t('loads.filter_btn')}</span>
            {activeFilterCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-white text-blue-700 text-[10px] font-extrabold flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Active Filters Summary Chips */}
        {activeFilterCount > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5 text-[11px]">
            {appliedCountry !== 'all' && (
              <span className="bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1">
                <span>{t('loads.filter_country')}: {appliedCountry}</span>
              </span>
            )}
            {appliedCity !== 'all' && (
              <span className="bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1">
                <span>{t('loads.filter_city')}: {appliedCity}</span>
              </span>
            )}
            {appliedTrailer !== 'all' && (
              <span className="bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1">
                <span>{trailerTypeLabels[appliedTrailer as TrailerType] || appliedTrailer}</span>
              </span>
            )}
            <button
              onClick={handleResetFilters}
              className="text-slate-500 hover:text-rose-600 font-semibold px-2 py-1 rounded hover:bg-slate-100 transition-colors flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{t('loads.filter_reset')}</span>
            </button>
          </div>
        )}
      </div>

      {/* Loads List */}
      <div className="space-y-3">
        {filteredLoads.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
            <p className="text-xs text-slate-500">{t('loads.empty')}</p>
          </div>
        ) : (
          filteredLoads.map((load) => (
            <div
              key={load.id}
              className="bg-white rounded-2xl p-4.5 border border-slate-200 shadow-xs hover:border-slate-300 transition-all space-y-3"
            >
              {/* Header: Ref & Trailer type */}
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                  {load.referenceNumber}
                </span>
                <span className="text-slate-500 font-medium flex items-center gap-1 text-[11px]">
                  <Truck className="w-3.5 h-3.5 text-slate-400" />
                  {trailerTypeLabels[load.requiredTrailerType] ?? load.requiredTrailerType}
                </span>
              </div>

              {/* Route */}
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    {load.originCity}, {load.originCountry}
                  </span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>
                    {load.destinationCity}, {load.destinationCountry}
                  </span>
                </div>
              </div>

              {/* Cargo name & Weight */}
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 flex items-center justify-between text-xs">
                <div>
                  <span className="text-[11px] text-slate-400 block font-medium">
                    {t('loads.specs')}
                  </span>
                  <span className="font-semibold text-slate-800">
                    {load.cargoName}
                  </span>
                </div>
                <div className="text-right shrink-0 ml-3">
                  <span className="text-[11px] text-slate-400 block font-medium">
                    {t('loads.cargo_weight')}
                  </span>
                  <span className="font-bold text-slate-900 text-sm font-mono tabular-nums">
                    {load.cargoWeightTons} {t('loads.tons')}
                  </span>
                </div>
              </div>

              {/* Special requirements badges */}
              <div className="flex items-center gap-3 text-xs text-slate-500 pt-1">
                <div className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>{load.loadingDate}</span>
                </div>
                {load.temperatureRequirement && (
                  <div className="flex items-center gap-1 text-blue-600 font-medium">
                    <Thermometer className="w-3.5 h-3.5 text-blue-500" />
                    <span>{load.temperatureRequirement}</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedLoad(load)}
                  className="flex-1 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors flex items-center justify-center"
                >
                  Təfərrüatlar
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenInquiry(load)}
                  className="flex-1 h-10 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-colors flex items-center justify-center gap-1.5"
                >
                  <FileQuestion className="w-3.5 h-3.5" />
                  <span>{t('loads.interested')}</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* UNIFIED FILTER MODAL / DRAWER */}
      {filterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">
                  {t('loads.filter_modal_title')}
                </h3>
              </div>
              <button
                onClick={() => setFilterModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              {/* 1. Country Filter (Ölkə) */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {t('loads.filter_country')}
                </label>
                <select
                  value={draftCountry}
                  onChange={(e) => handleCountryChange(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-semibold focus:ring-2 focus:ring-blue-500 outline-hidden"
                >
                  <option value="all">{t('loads.filter_all_countries')}</option>
                  {availableCountries.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. City Filter (Şəhər) - Dependent on selected country */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {t('loads.filter_city')}
                </label>
                <select
                  value={draftCity}
                  onChange={(e) => setDraftCity(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-semibold focus:ring-2 focus:ring-blue-500 outline-hidden"
                >
                  <option value="all">{t('loads.filter_all_cities')}</option>
                  {availableCities.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
                {draftCountry !== 'all' && (
                  <p className="text-[10px] text-blue-600 mt-1">
                    {draftCountry} üzrə mövcud yüklənmə/boşaldılma şəhərləri
                  </p>
                )}
              </div>

              {/* 3. Trailer Type Filter (Qoşqu növü) */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {t('loads.filter_trailer')}
                </label>
                <select
                  value={draftTrailer}
                  onChange={(e) => setDraftTrailer(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-semibold focus:ring-2 focus:ring-blue-500 outline-hidden"
                >
                  <option value="all">{t('loads.filter_all')}</option>
                  <option value="curtain">Tentli (Curtain-side)</option>
                  <option value="refrigerated">Soyuduculu (Ref)</option>
                  <option value="flatbed">Açıq bortlu (Flatbed)</option>
                  <option value="lowbed">Ağırtonnajlı (Lowbed)</option>
                  <option value="container">Konteyner daşıyıcı</option>
                  <option value="other">Digər</option>
                </select>
              </div>

              {/* Action Buttons: Sıfırla (Reset) & Tətbiq et (Apply) */}
              <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="w-full h-11 rounded-xl text-slate-700 bg-slate-100 hover:bg-slate-200 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t('loads.filter_reset')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleApplyFilters}
                  className="w-full h-11 rounded-xl text-white bg-blue-600 hover:bg-blue-700 text-xs font-bold shadow-md shadow-blue-600/20 transition-colors"
                >
                  {t('loads.filter_apply')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Load Details View Modal */}
      {selectedLoad && !inquiryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <span className="text-xs font-mono font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                  {selectedLoad.referenceNumber}
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-1">
                  {selectedLoad.cargoName}
                </h3>
              </div>
              <button
                onClick={() => setSelectedLoad(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              {/* Route */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <div>
                    <span className="text-[10px] text-slate-400 block font-medium">Yüklənmə</span>
                    <span className="font-bold text-slate-900">{selectedLoad.originCity}, {selectedLoad.originCountry}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <div>
                    <span className="text-[10px] text-slate-400 block font-medium">Boşaldılma</span>
                    <span className="font-bold text-slate-900">{selectedLoad.destinationCity}, {selectedLoad.destinationCountry}</span>
                  </div>
                </div>
              </div>

              {/* Specs */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 bg-white rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 block font-medium">Çəki</span>
                  <span className="font-bold text-slate-900 text-sm font-mono">{selectedLoad.cargoWeightTons} {t('loads.tons')}</span>
                </div>
                <div className="p-3 bg-white rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 block font-medium">Qoşqu növü</span>
                  <span className="font-bold text-slate-900">{trailerTypeLabels[selectedLoad.requiredTrailerType]}</span>
                </div>
              </div>

              {selectedLoad.temperatureRequirement && (
                <div className="p-3 bg-blue-50 text-blue-900 rounded-xl border border-blue-100 flex items-center gap-2">
                  <Thermometer className="w-4 h-4 text-blue-600 shrink-0" />
                  <div>
                    <span className="text-[10px] block font-bold uppercase text-blue-700">Temperatur Rejimi</span>
                    <span className="font-semibold">{selectedLoad.temperatureRequirement}</span>
                  </div>
                </div>
              )}

              {selectedLoad.cargoSpecifications && (
                <div>
                  <span className="font-bold text-slate-800 block mb-1">Əlavə Spesifikasiya</span>
                  <p className="text-slate-600 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    {selectedLoad.cargoSpecifications}
                  </p>
                </div>
              )}

              {selectedLoad.instructions && (
                <div>
                  <span className="font-bold text-slate-800 block mb-1">{t('loads.special_instructions')}</span>
                  <p className="text-slate-600 leading-relaxed bg-amber-50/50 p-2.5 rounded-xl border border-amber-100 text-amber-900">
                    {selectedLoad.instructions}
                  </p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-5 border-t border-slate-100 mt-4">
              <button
                type="button"
                onClick={() => setSelectedLoad(null)}
                className="w-full h-11 rounded-xl text-slate-700 bg-slate-100 hover:bg-slate-200 text-xs font-semibold transition-colors"
              >
                {t('common.close')}
              </button>
              <button
                type="button"
                onClick={() => handleOpenInquiry(selectedLoad)}
                className="w-full h-11 rounded-xl text-white bg-blue-600 hover:bg-blue-700 text-xs font-bold shadow-md shadow-blue-600/20 transition-colors flex items-center justify-center gap-1.5"
              >
                <FileQuestion className="w-3.5 h-3.5" />
                <span>{t('loads.interested')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* "Maraqlanıram" Inquiry Modal */}
      {inquiryModalOpen && selectedLoad && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <span className="text-xs font-mono font-bold text-blue-600">
                  {selectedLoad.referenceNumber}
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  {t('loads.inquiry_title')}
                </h3>
              </div>
              <button
                onClick={() => setInquiryModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {inquirySubmitted ? (
              <div className="py-8 text-center flex flex-col items-center justify-center">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mb-2 animate-bounce" />
                <p className="text-sm font-bold text-slate-900">
                  {t('loads.inquiry_success')}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSendInquiry} className="space-y-4">
                <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-600 border border-slate-100">
                  <span className="font-semibold text-slate-900">
                    {selectedLoad.originCity} ➔ {selectedLoad.destinationCity}
                  </span>{' '}
                  ({selectedLoad.cargoName}, {selectedLoad.cargoWeightTons} ton)
                </div>

                {/* Price Quote (Optional) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('loads.inquiry_price_label')}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      step="50"
                      value={inquiryPrice}
                      onChange={(e) => setInquiryPrice(e.target.value)}
                      placeholder="Məs: 1850"
                      className="col-span-2 p-2.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-hidden font-mono"
                    />
                    <select
                      value={inquiryCurrency}
                      onChange={(e) => setInquiryCurrency(e.target.value as Currency)}
                      className="p-2.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-hidden font-bold"
                    >
                      <option value="EUR">EUR (€)</option>
                      <option value="AZN">AZN (₼)</option>
                      <option value="USD">USD ($)</option>
                      <option value="RUB">RUB (₽)</option>
                      <option value="TRY">TRY (₺)</option>
                    </select>
                  </div>
                </div>

                {/* Message notes */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('loads.inquiry_message_label')}
                  </label>
                  <textarea
                    rows={3}
                    value={inquiryMessage}
                    onChange={(e) => setInquiryMessage(e.target.value)}
                    placeholder="Məs: Yükü sabah səhər saat 10:00-da yükləməyə hazıram..."
                    className="w-full p-2.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-hidden resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setInquiryModalOpen(false)}
                    className="w-full h-11 rounded-xl text-slate-700 bg-slate-100 hover:bg-slate-200 text-xs font-semibold transition-colors"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="submit"
                    className="w-full h-11 rounded-xl text-white bg-blue-600 hover:bg-blue-700 text-xs font-bold shadow-md shadow-blue-600/20 transition-colors"
                  >
                    {t('loads.inquiry_submit')}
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
