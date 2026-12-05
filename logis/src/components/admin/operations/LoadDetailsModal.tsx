/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Truck,
  MapPin,
  Calendar,
  DollarSign,
  Building2,
  User,
  Phone,
  Mail,
  FileText,
  CheckCircle2,
  AlertCircle,
  Copy,
  Send,
  Save,
  Scale,
  Box,
  Layers,
  ArrowRight,
  TrendingDown,
  Calculator,
  Lock,
  UserCheck,
} from 'lucide-react';
import { useTranslation } from '../../../i18n/LanguageContext';

export interface EnrichedInquiry {
  id: string;
  loadId: string;
  loadRef: string;
  driverId: string;
  driverName: string;
  driverPhone: string;
  carrierCompanyName: string;
  tractorPlate: string;
  trailerPlate: string;
  trailerType: string;
  requestedPrice: number;
  currency: string;
  message?: string;
  status: string;
  createdAt: string;
}

export interface ConfirmedCarrierInfo {
  driverId: string;
  driverName: string;
  carrierCompanyName?: string;
  tractorPlate?: string;
  trailerPlate?: string;
  trailerType?: string;
  agreedPrice?: number;
  currency?: string;
}

export interface LoadDetailItem {
  id: string;
  referenceNumber: string;
  customerId?: string;
  customerName?: string;
  customerTaxId?: string;
  customerContactId?: string;
  customerContactName?: string;
  customerContactPhone?: string;
  originCountry: string;
  originCity: string;
  originAddress?: string;
  destinationCountry: string;
  destinationCity: string;
  destAddress?: string;
  cargoName: string;
  cargoWeightTons: number;
  shipmentModel?: string; // 'FTL' | 'VOLUME'
  cbmVolume?: number;
  loadingDate: string;
  unloadingDate?: string;
  requiredTrailerType: string;
  temperatureRequirement?: string;
  cargoSpecifications?: string;
  specialRequirements?: string;
  instructions?: string;
  status: string;
  adminLifecycleStatus: 'Yeni yük' | 'Qiymətləndirilən' | 'Təsdiq' | 'Ləğv' | string;
  targetPrice: number;
  currency: string;
  salesPrice?: number;
  salesCurrency?: string;
  quoteMessage?: string;
  isLocked?: boolean;
  confirmedDriverId?: string;
  confirmedInquiryId?: string;
  confirmedCarrier?: ConfirmedCarrierInfo;
  inquiriesCount: number;
  validQuotationsCount: number;
  inquiries: EnrichedInquiry[];
  createdAt: string;
}

export type TabType = 'info' | 'carriers' | 'sales';

export interface LoadDetailsModalProps {
  isOpen: boolean;
  load: LoadDetailItem | null;
  onClose: () => void;
  onRefresh: () => void;
  onSelectDriverForConfirm?: (load: LoadDetailItem, inquiry: EnrichedInquiry) => void;
  onConfirmCarrierDirectly?: (loadId: string, inquiry: EnrichedInquiry) => void;
  onSaveSalesQuote?: (loadId: string, salesPrice: number | null, salesCurrency: string, quoteMessage?: string) => void;
  initialTab?: TabType;
}

export const LoadDetailsModal: React.FC<LoadDetailsModalProps> = ({
  isOpen,
  load,
  onClose,
  onRefresh,
  onSelectDriverForConfirm,
  onConfirmCarrierDirectly,
  onSaveSalesQuote,
  initialTab = 'info',
}) => {
  const { language } = useTranslation();
  const [activeTab, setActiveTab] = useState<TabType>(initialTab);
  const [offerToConfirm, setOfferToConfirm] = useState<EnrichedInquiry | null>(null);

  // Sales Tab State
  const [salesPrice, setSalesPrice] = useState<string>('');
  const [salesCurrency, setSalesCurrency] = useState<string>('EUR');
  const [quoteMessage, setQuoteMessage] = useState<string>('');
  const [savingQuote, setSavingQuote] = useState(false);
  const [copiedQuote, setCopiedQuote] = useState(false);
  const [quoteSentNotice, setQuoteSentNotice] = useState(false);

  // Multi-Currency Exchange Rate state
  const [conversionRateUSDToEUR, setConversionRateUSDToEUR] = useState<string>('0.92');
  const [conversionRateAZNToEUR, setConversionRateAZNToEUR] = useState<string>('0.54');
  const [conversionDate, setConversionDate] = useState<string>(() => new Date().toISOString().split('T')[0]);

  // Synchronize initialTab when modal opens or load changes
  useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
    }
    setOfferToConfirm(null);
  }, [isOpen, initialTab, load?.id]);

  useEffect(() => {
    if (load) {
      // Requirement 3: If no sales price has been entered, display '—'. Do not automatically calculate or invent a sales price.
      setSalesPrice(load.salesPrice ? String(load.salesPrice) : '');
      setSalesCurrency(load.salesCurrency || load.currency || 'EUR');

      if (load.quoteMessage) {
        setQuoteMessage(load.quoteMessage);
      } else {
        const defaultMessage =
          `HÖRMƏTLİ ${load.customerName || 'MÜŞTƏRİ'},\n` +
          `Əlaqə şəxsi: ${load.customerContactName || 'Səlahiyyətli nümayəndə'} (${load.customerContactPhone || ''})\n\n` +
          `AzLogistics ERP tərəfindən ${load.referenceNumber} saylı yük sorğunuz üzrə kommersiya təklifi təqdim edilir:\n\n` +
          `• Marşrut: ${load.originCity}, ${load.originCountry} (${load.originAddress || 'Ünvan dəqiqləşdirilir'}) → ` +
          `${load.destinationCity}, ${load.destinationCountry} (${load.destAddress || 'Ünvan dəqiqləşdirilir'})\n` +
          `• Yükün növü və çəkisi: ${load.cargoName} • ${load.cargoWeightTons} Ton (${load.shipmentModel === 'VOLUME' ? `${load.cbmVolume || '-'} CBM Həcmli` : 'FTL / Tam Maşın'})\n` +
          `• Nəqliyyat tipi: ${load.requiredTrailerType} qoşqu\n` +
          `• Yüklənmə tarixi: ${load.loadingDate}\n` +
          `• Təklif olunan daşıma tarifi: ${load.salesPrice ? `${load.salesPrice} ${load.salesCurrency || load.currency || 'EUR'}` : 'Razılaşma əsasında'}\n` +
          `• Şərtlər: Standart beynəlxalq CMR konvensiyası, 100% sığorta və GPS izləmə təmin olunur.\n\n` +
          `Təklifin qüvvədə olma müddəti: 3 iş günü.\n` +
          `AzLogistics Əməliyyat Departamenti`;
        setQuoteMessage(defaultMessage);
      }
    }
  }, [load]);

  // Resolve confirmed carrier either from load.confirmedCarrier or matching confirmedDriverId
  const confirmedCarrier = useMemo(() => {
    if (!load) return null;
    if (load.confirmedCarrier) return load.confirmedCarrier;
    if (load.confirmedDriverId) {
      const match = (load.inquiries || []).find((i) => i.driverId === load.confirmedDriverId);
      if (match) {
        return {
          driverId: match.driverId,
          driverName: match.driverName,
          carrierCompanyName: match.carrierCompanyName,
          tractorPlate: match.tractorPlate,
          trailerPlate: match.trailerPlate,
          trailerType: match.trailerType,
          agreedPrice: match.requestedPrice,
          currency: match.currency,
        };
      }
    }
    return null;
  }, [load]);

  // Requirement 2: Calculate lowest and average only among comparable quotations in the same currency;
  // do not combine different currencies without conversion.
  const stats = useMemo(() => {
    const allOffers = load?.inquiries || [];
    if (allOffers.length === 0) {
      return {
        count: 0,
        lowest: null,
        average: null,
        currency: load?.currency || 'EUR',
        isMixed: false,
        comparableCount: 0,
        allCurrencies: [],
      };
    }

    const currencies = Array.from(new Set(allOffers.map((o) => o.currency || load?.currency || 'EUR')));
    const isMixed = currencies.length > 1;
    const baseCurr = load?.currency || currencies[0] || 'EUR';

    // Offers in the same base currency with a valid positive price
    const sameCurrencyOffers = allOffers.filter(
      (o) => (o.currency || load?.currency || 'EUR') === baseCurr && Number(o.requestedPrice) > 0
    );

    if (sameCurrencyOffers.length > 0) {
      const prices = sameCurrencyOffers.map((o) => Number(o.requestedPrice));
      const lowest = Math.min(...prices);
      const sum = prices.reduce((a, b) => a + b, 0);
      const average = Math.round(sum / prices.length);
      return {
        count: allOffers.length,
        lowest,
        average,
        currency: baseCurr,
        isMixed,
        comparableCount: sameCurrencyOffers.length,
        allCurrencies: currencies,
      };
    }

    // Fallback if no offers in baseCurr: take first available currency
    const firstCurr = currencies[0];
    const fallbackOffers = allOffers.filter(
      (o) => (o.currency || 'EUR') === firstCurr && Number(o.requestedPrice) > 0
    );
    const prices = fallbackOffers.map((o) => Number(o.requestedPrice));
    const lowest = prices.length > 0 ? Math.min(...prices) : null;
    const average = prices.length > 0 ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : null;
    return {
      count: allOffers.length,
      lowest,
      average,
      currency: firstCurr,
      isMixed,
      comparableCount: fallbackOffers.length,
      allCurrencies: currencies,
    };
  }, [load?.inquiries, load?.currency]);

  if (!isOpen || !load) return null;

  const handleSaveSalesQuote = async () => {
    setSavingQuote(true);
    const parsedPrice = salesPrice ? parseFloat(salesPrice) : null;
    try {
      if (onSaveSalesQuote) {
        onSaveSalesQuote(load.id, parsedPrice, salesCurrency, quoteMessage);
      }
      const res = await fetch(`/api/admin/loads/${load.id}/sales-quote`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          salesPrice: parsedPrice,
          salesCurrency,
          quoteMessage,
        }),
      });
      if (res.ok) {
        onRefresh();
        alert('Müştəri satış qiyməti və təklif mətni uğurla yadda saxlanıldı!');
      }
    } catch (err) {
      console.error('Failed to save sales quote:', err);
    } finally {
      setSavingQuote(false);
    }
  };

  const handleCopyQuote = () => {
    navigator.clipboard.writeText(quoteMessage);
    setCopiedQuote(true);
    setTimeout(() => setCopiedQuote(false), 2500);
  };

  const handleSendQuoteExplicit = () => {
    if (
      confirm(
        `DİQQƏT: Təklif mesajı ${load.customerName} (${load.customerContactName || 'Əlaqə şəxsi'}) ünvanına göndəriləcək.\n\nQiymət: ${salesPrice} ${salesCurrency}\n\nDavam edilsin?`
      )
    ) {
      handleSaveSalesQuote();
      setQuoteSentNotice(true);
      setTimeout(() => setQuoteSentNotice(false), 4000);
    }
  };

  // Status badge styling
  const renderStatusBadge = () => {
    const s = load.adminLifecycleStatus;
    if (s === 'Təsdiq') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
          <Lock className="w-3.5 h-3.5" />
          Təsdiq (Bağlı)
        </span>
      );
    }
    if (s === 'Qiymətləndirilən') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
          <TrendingDown className="w-3.5 h-3.5" />
          Qiymətləndirilən
        </span>
      );
    }
    if (s === 'Ləğv') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-200 text-slate-700 border border-slate-300">
          Ləğv edilib
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-300">
        Yeni yük
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Top Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/90">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center font-bold">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-slate-900 font-mono">
                  {load.referenceNumber}
                </h3>
                {renderStatusBadge()}
                {load.isLocked && (
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-rose-700 px-2 py-0.5 rounded border border-rose-200">
                    Kilitlənib
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 font-medium">
                <span>{load.originCity}, {load.originCountry}</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                <span>{load.destinationCity}, {load.destinationCountry}</span>
                <span className="text-slate-300">•</span>
                <span className="font-semibold text-slate-700">{load.cargoName}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 flex items-center justify-center transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Selected / Confirmed Carrier Banner (Requirement 3) */}
        {confirmedCarrier && (
          <div className="mx-6 mt-4 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-200/60 px-2 py-0.5 rounded border border-emerald-300">
                    Təsdiqlənmiş Daşıyıcı
                  </span>
                  <span className="text-xs font-mono font-bold text-slate-700">
                    {confirmedCarrier.driverId}
                  </span>
                </div>
                <p className="text-xs font-extrabold text-slate-900 mt-0.5">
                  {confirmedCarrier.driverName} • <span className="text-slate-600 font-semibold">{confirmedCarrier.carrierCompanyName || 'Fərdi Daşıyıcı'}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs font-medium text-slate-700 bg-white/90 px-3.5 py-2 rounded-lg border border-emerald-200 shadow-2xs">
              <div>
                <span className="text-[10px] text-slate-400 block">Dartıcı / Qoşqu</span>
                <span className="font-mono font-bold text-slate-900">
                  {confirmedCarrier.tractorPlate} / {confirmedCarrier.trailerPlate}
                </span>
              </div>
              <div className="border-l border-slate-200 pl-3">
                <span className="text-[10px] text-slate-400 block">Razılaşdırılmış Qiymət</span>
                <span className="font-mono font-extrabold text-emerald-700">
                  {confirmedCarrier.agreedPrice?.toLocaleString()} {confirmedCarrier.currency}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 3 Main Tabs Bar */}
        <div className="px-6 border-b border-slate-200 bg-white flex items-center gap-6">
          <button
            onClick={() => setActiveTab('info')}
            className={`py-3.5 text-xs font-bold border-b-2 flex items-center gap-2 transition ${
              activeTab === 'info'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>A. Yük Məlumatları</span>
          </button>

          <button
            onClick={() => setActiveTab('carriers')}
            className={`py-3.5 text-xs font-bold border-b-2 flex items-center gap-2 transition relative ${
              activeTab === 'carriers'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>B. Daşıyıcılar və Təkliflər</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                (load.inquiries?.length || 0) > 0
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {load.inquiries?.length || 0}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('sales')}
            className={`py-3.5 text-xs font-bold border-b-2 flex items-center gap-2 transition ${
              activeTab === 'sales'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <DollarSign className="w-4 h-4" />
            <span>C. Satış və Kommersiya Təklifi</span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB A: YÜK MƏLUMATLARI */}
          {activeTab === 'info' && (
            <div className="space-y-6">
              {/* Confirmed Carrier in Tab A if available */}
              {confirmedCarrier && (
                <div className="bg-emerald-50/70 rounded-xl p-4 border border-emerald-200 space-y-2">
                  <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider block">
                    Təyin Edilmiş Daşıyıcı və Nəqliyyat
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-emerald-200 text-emerald-800 flex items-center justify-center shrink-0">
                        <UserCheck className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">
                          {confirmedCarrier.driverName} ({confirmedCarrier.driverId})
                        </h4>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Şirkət: <span className="font-semibold text-slate-800">{confirmedCarrier.carrierCompanyName || 'Fərdi Daşıyıcı'}</span>
                        </p>
                      </div>
                    </div>

                    <div className="text-xs space-y-1">
                      <p className="text-slate-600">
                        Nəqliyyat: <strong className="font-mono text-slate-900">{confirmedCarrier.tractorPlate}</strong> / <strong className="font-mono text-slate-900">{confirmedCarrier.trailerPlate}</strong> ({confirmedCarrier.trailerType || 'Tentli'})
                      </p>
                      <p className="text-slate-600">
                        Razılaşdırılmış tarif: <strong className="font-mono text-emerald-700 font-bold">{confirmedCarrier.agreedPrice?.toLocaleString()} {confirmedCarrier.currency}</strong>
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Customer and Contact Card */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-3">
                  Sifarişçi Müştəri və Əlaqə Şəxsi
                </span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        {load.customerName || 'Müştəri qeyd edilməyib'}
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        VÖEN: <span className="font-mono font-semibold text-slate-700">{load.customerTaxId || '-'}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <User className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        {load.customerContactName || 'Birbaşa nümayəndə'}
                      </h4>
                      {load.customerContactPhone && (
                        <a
                          href={`tel:${load.customerContactPhone}`}
                          className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-semibold mt-0.5"
                        >
                          <Phone className="w-3 h-3" />
                          <span>{load.customerContactPhone}</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Full Route Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Origin */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                  <div className="flex items-center gap-2 text-xs font-bold text-blue-700 uppercase tracking-wider mb-2">
                    <MapPin className="w-4 h-4" />
                    <span>Yüklənmə Yeri (Çıxış)</span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">
                    {load.originCity}, {load.originCountry}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    Dəqiq ünvan: <span className="font-medium text-slate-800">{load.originAddress || 'Gömrük terminalı / Zavod'}</span>
                  </p>
                  <div className="mt-3 flex items-center gap-2 text-xs text-slate-500 font-medium">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Tarix: {load.loadingDate}</span>
                  </div>
                </div>

                {/* Destination */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 uppercase tracking-wider mb-2">
                    <MapPin className="w-4 h-4" />
                    <span>Boşaltma Yeri (Təyinat)</span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">
                    {load.destinationCity}, {load.destinationCountry}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    Dəqiq ünvan: <span className="font-medium text-slate-800">{load.destAddress || 'Müştəri anbarı / Logistika mərkəzi'}</span>
                  </p>
                  <div className="mt-3 flex items-center gap-2 text-xs text-slate-500 font-medium">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Tarix: {load.unloadingDate || 'Çatdırılma qrafiki üzrə'}</span>
                  </div>
                </div>
              </div>

              {/* Cargo & Equipment Characteristics */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-4">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Yükün Texniki Xarakteristikası və Tələblər
                </span>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block mb-0.5">Yükün Çəkisi</span>
                    <span className="font-extrabold text-slate-900 font-mono text-sm">
                      {load.cargoWeightTons} Ton
                    </span>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block mb-0.5">Daşıma Modeli</span>
                    <span className="font-bold text-blue-700">
                      {load.shipmentModel === 'VOLUME' ? 'Həcmli (Volume)' : 'FTL (Tam Maşın)'}
                    </span>
                    {load.shipmentModel === 'VOLUME' && load.cbmVolume && (
                      <span className="block text-[11px] font-mono text-slate-600">
                        {load.cbmVolume} m³ (CBM)
                      </span>
                    )}
                  </div>

                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block mb-0.5">Qoşqu Tipi</span>
                    <span className="font-bold text-slate-800 capitalize">
                      {load.requiredTrailerType}
                    </span>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block mb-0.5">Büdcə / Hədəf Qiymət</span>
                    <span className="font-extrabold text-emerald-700 font-mono text-sm">
                      {load.targetPrice?.toLocaleString()} {load.currency}
                    </span>
                  </div>
                </div>

                {/* Special Requirements & Cargo Specs */}
                {(load.cargoSpecifications || load.specialRequirements || load.instructions) && (
                  <div className="p-3.5 rounded-lg bg-amber-50/60 border border-amber-200 text-xs space-y-2">
                    <div className="flex items-center gap-1.5 font-bold text-amber-900">
                      <AlertCircle className="w-4 h-4 text-amber-600" />
                      <span>Xüsusi Tələblər və Təlimatlar:</span>
                    </div>
                    <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {load.specialRequirements || load.cargoSpecifications || load.instructions}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB B: DAŞIYICILAR VƏ TƏKLİFLƏR (Requirements 1, 2, 3) */}
          {activeTab === 'carriers' && (
            <div className="space-y-6">
              {/* Mixed Currency Notification (Requirement 2: Do not combine different currencies without conversion) */}
              {stats.isMixed && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-amber-900">
                      Fərqli Valyutalarda Təkliflər Mövcuddur ({stats.allCurrencies?.join(', ')})
                    </h4>
                    <p className="text-amber-800 mt-0.5 leading-relaxed">
                      Ən aşağı və orta qiymətlər yalnız eyni valyutaya (<strong>{stats.currency}</strong>) malik {stats.comparableCount} təklif əsasında hesablanıb. Fərqli valyutalar konversiyasız qarışdırılmır.
                    </p>
                  </div>
                </div>
              )}

              {/* Mathematical Top Metrics Cards (Requirement 2) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Total Offers Count */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Cəmi Təkliflər
                    </span>
                    <Truck className="w-4 h-4 text-blue-600" />
                  </div>
                  <p className="text-xl font-black text-slate-900 font-mono mt-1">
                    {stats.count} Təklif
                  </p>
                  <span className="text-[10px] text-slate-400">Daxil olmuş daşıyıcı qiymətləri</span>
                </div>

                {/* Lowest Price in Comparable Currency */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Ən Aşağı Təklif
                    </span>
                    <TrendingDown className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="text-xl font-black text-emerald-600 font-mono mt-1">
                    {stats.lowest !== null
                      ? `${stats.lowest.toLocaleString()} ${stats.currency}`
                      : 'Mövcud deyil'}
                  </p>
                  <span className="text-[10px] text-slate-400">
                    {stats.isMixed
                      ? `Yalnız ${stats.currency} üzrə (${stats.comparableCount} təklif)`
                      : 'Minimal daşıyıcı tarifi'}
                  </span>
                </div>

                {/* Average Price in Comparable Currency */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Ədədi Orta Qiymət
                    </span>
                    <Calculator className="w-4 h-4 text-blue-600" />
                  </div>
                  <p className="text-xl font-black text-blue-600 font-mono mt-1">
                    {stats.average !== null
                      ? `${stats.average.toLocaleString()} ${stats.currency}`
                      : 'Mövcud deyil'}
                  </p>
                  <span className="text-[10px] text-slate-400">
                    {stats.isMixed
                      ? `Yalnız ${stats.currency} üzrə (${stats.comparableCount} təklif)`
                      : 'Orta daşıyıcı tarifi'}
                  </span>
                </div>
              </div>

              {/* Quotations List */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center justify-between">
                  <span>Daxil Olmuş Daşıyıcı Təklifləri</span>
                  <span className="text-slate-400 font-normal">Cəmi: {load.inquiries?.length || 0}</span>
                </h4>

                {(!load.inquiries || load.inquiries.length === 0) ? (
                  /* Requirement 2: Clear empty state when no offers exist */
                  <div className="p-10 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                    <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                      <Truck className="w-6 h-6" />
                    </div>
                    <h4 className="text-sm font-bold text-slate-800">Hələlik heç bir daşıyıcı təklifi daxil olmayıb</h4>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 leading-relaxed">
                      Bu yük üzrə daşıyıcılar tərəfindən hələ qiymət təklifi təqdim edilməyib. Sürücülər tətbiq vasitəsilə təklif göndərdikdə burada siyahıya alınacaq.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {load.inquiries.map((inq) => {
                      const isThisConfirmed =
                        (load.confirmedInquiryId && inq.id === load.confirmedInquiryId) ||
                        (confirmedCarrier && inq.driverId === confirmedCarrier.driverId);
                      const isOtherConfirmed = load.isLocked && !isThisConfirmed;
                      const isLowest = stats.lowest === inq.requestedPrice && inq.currency === stats.currency;

                      return (
                        <div
                          key={inq.id || inq.driverId}
                          className={`p-4 rounded-xl border transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                            isThisConfirmed
                              ? 'bg-emerald-50/50 border-emerald-300 ring-2 ring-emerald-500/40 shadow-xs'
                              : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
                          }`}
                        >
                          <div className="space-y-1.5 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-extrabold text-sm text-slate-900">
                                {inq.driverName}
                              </span>
                              <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                                {inq.driverId}
                              </span>

                              {/* Offer Selection Status Badge */}
                              {isThisConfirmed ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                  Seçilmiş Daşıyıcı
                                </span>
                              ) : isOtherConfirmed ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-500 border border-slate-200">
                                  Seçilməyib
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-200">
                                  Gözləmədə
                                </span>
                              )}

                              {isLowest && !isThisConfirmed && (
                                <span className="text-[10px] font-black bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full border border-blue-200">
                                  Ən sərfəli təklif
                                </span>
                              )}
                            </div>

                            {/* Carrier Company & Vehicle & Trailer */}
                            <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1 font-medium">
                              <span>Şirkət: <strong className="text-slate-800">{inq.carrierCompanyName || 'Fərdi Daşıyıcı'}</strong></span>
                              <span className="text-slate-300">•</span>
                              <span>Dartıcı: <strong className="font-mono text-slate-800">{inq.tractorPlate || 'Qeyd edilməyib'}</strong></span>
                              <span className="text-slate-300">•</span>
                              <span>Qoşqu: <strong className="font-mono text-slate-800">{inq.trailerPlate || 'Qeyd edilməyib'}</strong> ({inq.trailerType || 'Tentli'})</span>
                            </div>

                            {inq.driverPhone && (
                              <p className="text-xs text-blue-600 font-medium flex items-center gap-1">
                                <Phone className="w-3 h-3" />
                                <span>{inq.driverPhone}</span>
                              </p>
                            )}

                            {/* Driver Notes / Message */}
                            {inq.message && (
                              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs text-slate-700 italic flex items-start gap-1.5">
                                <span className="text-slate-400 font-serif text-sm">“</span>
                                <span className="flex-1">{inq.message}</span>
                                <span className="text-slate-400 font-serif text-sm">”</span>
                              </div>
                            )}

                            {/* Date */}
                            <span className="text-[10px] text-slate-400 block">
                              Təklif tarixi: {inq.createdAt}
                            </span>
                          </div>

                          {/* Price & Action (Requirement 3: "Daşıyıcını seç" action) */}
                          <div className="flex sm:flex-col items-end justify-between w-full sm:w-auto gap-2.5 shrink-0">
                            <span className="text-lg font-black font-mono text-blue-700">
                              {inq.requestedPrice?.toLocaleString()} {inq.currency}
                            </span>

                            {isThisConfirmed ? (
                              <span className="text-xs font-bold text-emerald-800 flex items-center gap-1.5 bg-emerald-100 px-3 py-1.5 rounded-xl border border-emerald-300">
                                <Lock className="w-3.5 h-3.5 text-emerald-700" />
                                <span>Təsdiqlənib</span>
                              </span>
                            ) : isOtherConfirmed ? (
                              <span className="text-xs text-slate-400 font-semibold px-2 py-1">
                                Təsdiqlənmədi
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setOfferToConfirm(inq)}
                                className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 transition shadow-xs flex items-center gap-1.5 cursor-pointer hover:scale-[1.02]"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Daşıyıcını seç</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB C: SATIŞ VƏ KOMMERSİYA TƏKLİFİ */}
          {activeTab === 'sales' && (
            <div className="space-y-6">
              {/* Sales Pricing Inputs */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-3">
                  Müştəri Satış Qiyməti və Marja Hesabatı
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Müştəri Satış Qiyməti (Gəlir)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={salesPrice}
                        onChange={(e) => setSalesPrice(e.target.value)}
                        placeholder="Məs: 2200"
                        className="w-full bg-white border border-slate-200 rounded-lg p-2.5 font-mono font-bold text-slate-900"
                      />
                      <select
                        value={salesCurrency}
                        onChange={(e) => setSalesCurrency(e.target.value)}
                        className="bg-white border border-slate-200 rounded-lg px-2 text-xs font-bold text-slate-800"
                      >
                        <option value="EUR">EUR</option>
                        <option value="USD">USD</option>
                        <option value="AZN">AZN</option>
                      </select>
                    </div>
                  </div>

                  <div className="p-3 bg-white rounded-lg border border-slate-200">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">
                      Hədəf / Ən Aşağı Alış Qiyməti
                    </span>
                    <p className="text-base font-bold font-mono text-slate-800 mt-1">
                      {stats.lowest !== null
                        ? `${stats.lowest.toLocaleString()} ${stats.currency}`
                        : `${load.targetPrice?.toLocaleString()} ${load.currency}`}
                    </p>
                    <span className="text-[10px] text-slate-400">Daşıyıcı xərci</span>
                  </div>

                  <div className="p-3 bg-white rounded-lg border border-slate-200">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">
                      Təxmini Gözlənilən Marja
                    </span>
                    {salesPrice && (
                      <p className="text-base font-bold font-mono text-emerald-600 mt-1">
                        +{(parseFloat(salesPrice) - (stats.lowest || load.targetPrice || 1600)).toLocaleString()}{' '}
                        {salesCurrency}
                      </p>
                    )}
                    <span className="text-[10px] text-slate-400">Təklif qəbul edildikdə</span>
                  </div>
                </div>
              </div>

              {/* Editable Commercial Quote Message */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-blue-600" />
                    <span>Müştəri üçün Kommersiya Təklif Mətni (Redaktə oluna bilər)</span>
                  </label>
                  <span className="text-[11px] text-slate-400">
                    Admin təsdiqi olmadan avtomatik göndərilmir
                  </span>
                </div>

                <textarea
                  rows={10}
                  value={quoteMessage}
                  onChange={(e) => setQuoteMessage(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs font-mono leading-relaxed text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-inner"
                />

                {/* Explicit Admin Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSaveSalesQuote}
                      disabled={savingQuote}
                      className="px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 transition"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{savingQuote ? 'Saxlanılır...' : 'Yadda Saxla'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyQuote}
                      className="px-4 py-2 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg flex items-center gap-1.5 transition border border-blue-200"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedQuote ? 'Kopyalandı!' : 'Mətni Kopyala'}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {quoteSentNotice && (
                      <span className="text-xs font-bold text-emerald-600 flex items-center gap-1 animate-pulse">
                        <CheckCircle2 className="w-4 h-4" />
                        Təklif uğurla hazırlandı və müştəriyə yönləndirildi!
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={handleSendQuoteExplicit}
                      className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1.5 transition shadow-xs cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Müştəriyə Təklif Göndər (Təsdiqlə)</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
          <span className="text-slate-400 font-mono">
            ID: {load.id} • Yaradılma: {load.createdAt?.split('T')[0]}
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 font-semibold text-slate-700 hover:bg-slate-200/60 rounded-lg transition"
          >
            Bağla
          </button>
        </div>
      </div>

      {/* Requirement 3: Carrier Selection Confirmation Dialog */}
      {offerToConfirm && (
        <div className="fixed inset-0 z-60 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Daşıyıcının Seçilməsi və Təsdiqi</h3>
                  <p className="text-[11px] text-slate-500 font-mono">{load.referenceNumber}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOfferToConfirm(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                <div className="flex justify-between items-start">
                  <span className="text-slate-500 font-medium">Seçilmiş Sürücü:</span>
                  <span className="font-bold text-slate-900 text-right">
                    {offerToConfirm.driverName} <span className="font-mono text-slate-500 font-normal">({offerToConfirm.driverId})</span>
                  </span>
                </div>

                <div className="flex justify-between items-start">
                  <span className="text-slate-500 font-medium">Daşıyıcı Şirkət:</span>
                  <span className="font-semibold text-slate-800 text-right">
                    {offerToConfirm.carrierCompanyName || 'Fərdi Daşıyıcı'}
                  </span>
                </div>

                <div className="flex justify-between items-start">
                  <span className="text-slate-500 font-medium">Nəqliyyat Vasitəsi:</span>
                  <span className="font-mono font-semibold text-slate-800 text-right">
                    {offerToConfirm.tractorPlate || '-'} • Qoşqu: {offerToConfirm.trailerPlate || '-'}
                    <span className="block text-[10px] text-slate-500 font-sans">{offerToConfirm.trailerType || 'Tentli'}</span>
                  </span>
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                  <span className="text-slate-700 font-bold">Razılaşdırılan Qiymət:</span>
                  <span className="font-mono font-extrabold text-blue-700 text-sm">
                    {offerToConfirm.requestedPrice?.toLocaleString()} {offerToConfirm.currency}
                  </span>
                </div>
              </div>

              <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800 block">
                  Daşıma Marşrutu və Yük
                </span>
                <p className="font-bold text-slate-900 text-xs">
                  {load.originCity}, {load.originCountry} → {load.destinationCity}, {load.destinationCountry}
                </p>
                <p className="text-[11px] text-slate-600">
                  {load.cargoName} • {load.cargoWeightTons} Ton • {load.requiredTrailerType}
                </p>
              </div>

              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
                <strong>Diqqət:</strong> Təsdiq edildikdən sonra bu yük üçün daşıyıcı təyin olunacaq, statusu <strong>Təsdiq</strong> olaraq dəyişəcək və parametr dəyişikliklərinə qarşı kilitlənəcək.
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4 mt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setOfferToConfirm(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
              >
                İmtina
              </button>
              <button
                type="button"
                onClick={() => {
                  const chosen = offerToConfirm;
                  setOfferToConfirm(null);
                  if (onConfirmCarrierDirectly) {
                    onConfirmCarrierDirectly(load.id, chosen);
                  } else if (onSelectDriverForConfirm) {
                    onSelectDriverForConfirm(load, chosen);
                  }
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition cursor-pointer flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Bəli, Daşıyıcını Təsdiqlə</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
