/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Wallet,
  Plus,
  Filter,
  Receipt,
  Info,
  Calendar,
  X,
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle,
  FileText,
  AlertTriangle,
} from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { useLogistics } from '../../context/LogisticsContext';
import { Expense, ExpenseCategory, ExpenseType, Currency } from '../../types';
import { formatCurrency, convertToAZN } from '../../services/currency';
import { ExchangeRatesModal } from './ExchangeRatesModal';

export const ExpensesView: React.FC = () => {
  const { t } = useTranslation();
  const {
    expenses,
    trips,
    totalRevenueAZN,
    totalExpensesAZN,
    netEarningsAZN,
    pendingTripExpensesAZN,
    addExpense,
    deleteExpense,
  } = useLogistics();

  const [ratesModalOpen, setRatesModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);

  // Filters
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [tripFilter, setTripFilter] = useState<string>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  // Form state
  const [formType, setFormType] = useState<ExpenseType>('TRIP_SPECIFIC');
  const [formTripId, setFormTripId] = useState<string>('');
  const [formCategory, setExpenseCategory] = useState<ExpenseCategory>('fuel');
  const [formAmount, setFormAmount] = useState<string>('');
  const [formCurrency, setFormCurrency] = useState<Currency>('AZN');
  const [formDate, setFormDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [formDesc, setFormDesc] = useState<string>('');
  const [receiptFileName, setReceiptFileName] = useState<string>('');

  // Filtered expense list with date range (inclusive boundary)
  const filteredExpenses = expenses.filter((exp) => {
    const matchesType = typeFilter === 'all' || exp.type === typeFilter;
    const matchesCat = categoryFilter === 'all' || exp.category === categoryFilter;
    const matchesTrip = tripFilter === 'all' || exp.tripId === tripFilter;
    const matchesDateRange =
      (!startDate || exp.date >= startDate) &&
      (!endDate || exp.date <= endDate);

    return matchesType && matchesCat && matchesTrip && matchesDateRange;
  });

  const finishedTripIds = new Set(
    trips
      .filter((t) => t.status === 'completed' || t.status === 'cancelled')
      .map((t) => t.id)
  );

  const handleOpenAddModal = () => {
    if (trips.length > 0) {
      setFormTripId(trips[0].id);
    }
    setFormAmount('');
    setFormDesc('');
    setReceiptFileName('');
    setAddModalOpen(true);
  };

  const handleSaveExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formAmount) return;

    addExpense({
      type: formType,
      tripId: formType === 'TRIP_SPECIFIC' ? formTripId || undefined : undefined,
      category: formCategory,
      amount: parseFloat(formAmount),
      currency: formCurrency,
      date: formDate,
      description: formDesc,
      receiptName: receiptFileName || undefined,
    });

    setAddModalOpen(false);
  };

  return (
    <div className="space-y-4 pb-20">
      {/* 1. Top Financial Dashboard Summary Card */}
      <section className="bg-slate-900 text-white rounded-2xl p-5 shadow-lg border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-blue-400" />
            <h2 className="text-base font-bold text-white tracking-tight">
              {t('expenses.title')}
            </h2>
          </div>

          <button
            onClick={() => setRatesModalOpen(true)}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Info className="w-3.5 h-3.5 text-blue-400" />
            <span>{t('expenses.rates_btn')}</span>
          </button>
        </div>

        {/* 3 Summary Values Grid */}
        <div className="grid grid-cols-3 gap-2.5 pt-1">
          {/* 1. Ümumi gəlir */}
          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/60">
            <div className="flex items-center gap-1 text-[11px] text-slate-400 font-semibold mb-1">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t('expenses.summary.revenue')}</span>
            </div>
            <div className="text-sm sm:text-base font-bold text-emerald-400 font-mono tabular-nums truncate">
              {formatCurrency(totalRevenueAZN, 'AZN')}
            </div>
            <span className="text-[9px] text-slate-500 block truncate mt-0.5">
              {t('expenses.summary.revenue_desc')}
            </span>
          </div>

          {/* 2. Total xərc */}
          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/60">
            <div className="flex items-center gap-1 text-[11px] text-slate-400 font-semibold mb-1">
              <TrendingDown className="w-3.5 h-3.5 text-rose-400" />
              <span>{t('expenses.summary.expense')}</span>
            </div>
            <div className="text-sm sm:text-base font-bold text-rose-400 font-mono tabular-nums truncate">
              {formatCurrency(totalExpensesAZN, 'AZN')}
            </div>
            <span className="text-[9px] text-slate-500 block truncate mt-0.5">
              {t('expenses.summary.expense_desc')}
            </span>
          </div>

          {/* 3. Qazanc */}
          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/60">
            <div className="flex items-center gap-1 text-[11px] text-slate-400 font-semibold mb-1">
              <Wallet className="w-3.5 h-3.5 text-blue-400" />
              <span>{t('expenses.summary.profit')}</span>
            </div>
            <div
              className={`text-sm sm:text-base font-bold font-mono tabular-nums truncate ${
                netEarningsAZN >= 0 ? 'text-blue-300' : 'text-rose-400'
              }`}
            >
              {formatCurrency(netEarningsAZN, 'AZN')}
            </div>
            <span className="text-[9px] text-slate-500 block truncate mt-0.5">
              {t('expenses.summary.profit_desc')}
            </span>
          </div>
        </div>

        {/* Informational Callout: Pending trip expenses */}
        {pendingTripExpensesAZN > 0 && (
          <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-800/60 flex items-start gap-2.5 text-xs text-amber-200">
            <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <span className="font-bold text-amber-300">
                {t('expenses.summary.pending_alert')}: {formatCurrency(pendingTripExpensesAZN, 'AZN')}
              </span>
              <p className="text-[11px] text-amber-200/80 mt-0.5">
                {t('expenses.summary.pending_note')}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Header & "+ Xərc əlavə et" action */}
      <div className="flex items-center justify-between pt-1">
        <h3 className="text-sm font-bold text-slate-900">
          Qeydə Alınmış Bütün Xərclər ({filteredExpenses.length})
        </h3>

        <button
          onClick={handleOpenAddModal}
          className="h-10 px-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-600/20 flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>{t('expenses.add_btn')}</span>
        </button>
      </div>

      {/* Filter Controls Bar */}
      <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-xs space-y-2 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {/* Type Filter */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              {t('expenses.filter.type')}
            </label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-medium"
            >
              <option value="all">{t('expenses.filter.all')}</option>
              <option value="TRIP_SPECIFIC">{t('expenses.type.trip')}</option>
              <option value="GENERAL">{t('expenses.type.general')}</option>
            </select>
          </div>

          {/* Category Filter */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              {t('expenses.filter.category')}
            </label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-medium"
            >
              <option value="all">{t('expenses.filter.all')}</option>
              <option value="fuel">{t('cat.fuel')}</option>
              <option value="toll">{t('cat.toll')}</option>
              <option value="parking">{t('cat.parking')}</option>
              <option value="repairs_trip">{t('cat.repairs_trip')}</option>
              <option value="general_repairs">{t('cat.general_repairs')}</option>
              <option value="vehicle_loan">{t('cat.vehicle_loan')}</option>
              <option value="insurance">{t('cat.insurance')}</option>
              <option value="other">{t('cat.other')}</option>
            </select>
          </div>

          {/* Trip Filter */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              {t('expenses.filter.trip')}
            </label>
            <select
              value={tripFilter}
              onChange={(e) => setTripFilter(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-medium"
            >
              <option value="all">{t('expenses.filter.all')}</option>
              {trips.map((tr) => (
                <option key={tr.id} value={tr.id}>
                  {tr.referenceNumber} ({tr.originCity.slice(0, 3)} ➔ {tr.destinationCity.slice(0, 3)})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Date Range Filter: Başlanğıc tarixi & Bitiş tarixi */}
        <div className="pt-1.5 border-t border-slate-100">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-bold text-slate-700">
              {t('expenses.filter.date_range')}
            </span>
            {(startDate || endDate) && (
              <button
                type="button"
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
                className="text-[10px] text-blue-600 hover:text-blue-800 font-semibold"
              >
                {t('expenses.filter.reset_dates')}
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] text-slate-500 mb-1">
                {t('expenses.filter.start_date')}
              </label>
              <input
                type="date"
                value={startDate}
                max={endDate || undefined}
                onChange={(e) => {
                  const newStart = e.target.value;
                  setStartDate(newStart);
                  if (endDate && newStart && newStart > endDate) {
                    setEndDate(newStart);
                  }
                }}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-medium font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 mb-1">
                {t('expenses.filter.end_date')}
              </label>
              <input
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(e) => {
                  const newEnd = e.target.value;
                  if (startDate && newEnd && newEnd < startDate) {
                    setEndDate(startDate);
                  } else {
                    setEndDate(newEnd);
                  }
                }}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-medium font-mono"
              />
            </div>
          </div>
        </div>

        {Boolean(typeFilter !== 'all' || categoryFilter !== 'all' || tripFilter !== 'all' || startDate || endDate) && (
          <button
            onClick={() => {
              setTypeFilter('all');
              setCategoryFilter('all');
              setTripFilter('all');
              setStartDate('');
              setEndDate('');
            }}
            className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 pt-1 block"
          >
            Filterləri sıfırla
          </button>
        )}
      </div>

      {/* Complete Expense Feed */}
      <div className="space-y-2.5">
        {filteredExpenses.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
            <p className="text-xs text-slate-500">{t('expenses.empty')}</p>
          </div>
        ) : (
          filteredExpenses.map((exp) => {
            const isGeneral = exp.type === 'GENERAL';
            const relatedTrip = trips.find((t) => t.id === exp.tripId);
            const isIncludedInSummary = isGeneral || (relatedTrip && finishedTripIds.has(relatedTrip.id));
            const aznEquivalent = convertToAZN(exp.amount, exp.currency);

            return (
              <div
                key={exp.id}
                className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-2"
              >
                <div className="flex items-start justify-between gap-3 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">
                        {t(`cat.${exp.category}`)}
                      </span>
                      {/* Financial Status Badge */}
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isIncludedInSummary
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {isIncludedInSummary
                          ? t('expenses.in_summary')
                          : t('expenses.pending_trip_complete')}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-1">
                      <span>{exp.date}</span>
                      <span aria-hidden="true">·</span>
                      {isGeneral ? (
                        <span className="font-semibold text-slate-700">
                          {t('expenses.type.general')}
                        </span>
                      ) : (
                        <span className="font-mono text-blue-600 font-semibold">
                          {relatedTrip?.referenceNumber || exp.tripId}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Expense Amount */}
                  <div className="text-right shrink-0">
                    <span className="font-bold text-slate-900 text-sm sm:text-base font-mono tabular-nums">
                      {formatCurrency(exp.amount, exp.currency)}
                    </span>
                    {exp.currency !== 'AZN' && (
                      <span className="text-[10px] text-slate-500 block font-mono">
                        ≈ {formatCurrency(aznEquivalent, 'AZN')}
                      </span>
                    )}
                  </div>
                </div>

                {/* Description and Receipt */}
                <div className="flex items-center justify-between text-[11px] text-slate-600 pt-1 border-t border-slate-100">
                  <p className="truncate mr-2">
                    {exp.description || 'Xüsusi qeyd yoxdur'}
                  </p>

                  <div className="flex items-center gap-2 shrink-0">
                    {exp.receiptName && (
                      <span className="text-blue-600 font-medium flex items-center gap-1 text-[10px] bg-blue-50 px-2 py-0.5 rounded">
                        <Receipt className="w-3 h-3" />
                        <span>{t('expenses.receipt_attached')}</span>
                      </span>
                    )}
                    <button
                      onClick={() => deleteExpense(exp.id)}
                      className="text-slate-400 hover:text-rose-600 text-[10px] p-1 rounded"
                    >
                      {t('common.delete')}
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* "+ Xərc əlavə et" Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-base font-bold text-slate-900">
                {t('expenses.modal_title')}
              </h3>
              <button
                onClick={() => setAddModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveExpense} className="space-y-3.5 text-xs">
              {/* Type Toggle: Type A vs Type B */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  {t('expenses.filter.type')} *
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setFormType('TRIP_SPECIFIC')}
                    className={`py-2 rounded-lg font-bold transition-all ${
                      formType === 'TRIP_SPECIFIC'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t('expenses.type.trip')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormType('GENERAL')}
                    className={`py-2 rounded-lg font-bold transition-all ${
                      formType === 'GENERAL'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t('expenses.type.general')}
                  </button>
                </div>
              </div>

              {/* Conditional Trip Selector for Type A */}
              {formType === 'TRIP_SPECIFIC' && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {t('expenses.select_trip')} *
                  </label>
                  <select
                    value={formTripId}
                    onChange={(e) => setFormTripId(e.target.value)}
                    required
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-semibold focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    {trips.map((tr) => (
                      <option key={tr.id} value={tr.id}>
                        {tr.referenceNumber} — {tr.originCity} ➔ {tr.destinationCity} ({t(`trips.status.${tr.status}`)})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Category */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {t('expenses.filter.category')} *
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setExpenseCategory(e.target.value as ExpenseCategory)}
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-semibold focus:ring-2 focus:ring-blue-500 outline-hidden"
                >
                  <option value="fuel">{t('cat.fuel')}</option>
                  <option value="toll">{t('cat.toll')}</option>
                  <option value="parking">{t('cat.parking')}</option>
                  <option value="repairs_trip">{t('cat.repairs_trip')}</option>
                  <option value="per_diem">{t('cat.per_diem')}</option>
                  <option value="vehicle_loan">{t('cat.vehicle_loan')}</option>
                  <option value="general_repairs">{t('cat.general_repairs')}</option>
                  <option value="owner_payout">{t('cat.owner_payout')}</option>
                  <option value="insurance">{t('cat.insurance')}</option>
                  <option value="customs">{t('cat.customs')}</option>
                  <option value="fines">{t('cat.fines')}</option>
                  <option value="other">{t('cat.other')}</option>
                </select>
              </div>

              {/* Amount and Currency */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {t('expenses.amount')} *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={formAmount}
                    onChange={(e) => setFormAmount(e.target.value)}
                    placeholder="Məbləğ"
                    className="col-span-2 p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-mono focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                  <select
                    value={formCurrency}
                    onChange={(e) => setFormCurrency(e.target.value as Currency)}
                    className="p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-bold focus:ring-2 focus:ring-blue-500 outline-hidden"
                  >
                    <option value="AZN">AZN (₼)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="USD">USD ($)</option>
                    <option value="RUB">RUB (₽)</option>
                    <option value="TRY">TRY (₺)</option>
                  </select>
                </div>
              </div>

              {/* Date */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {t('expenses.date')} *
                </label>
                <input
                  type="date"
                  required
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-mono focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {t('expenses.description')}
                </label>
                <input
                  type="text"
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Məs: SOCAR Dizel yanacağı 400L"
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              {/* Mock Receipt Upload */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {t('expenses.receipt_upload')}
                </label>
                <div className="flex items-center gap-2">
                  <label className="flex-1 cursor-pointer p-2.5 bg-slate-50 hover:bg-slate-100 border border-dashed border-slate-300 rounded-xl text-center text-slate-600 transition-colors">
                    <span className="text-[11px] font-medium">
                      {receiptFileName || t('common.upload')}
                    </span>
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) setReceiptFileName(file.name);
                      }}
                    />
                  </label>
                  {receiptFileName && (
                    <button
                      type="button"
                      onClick={() => setReceiptFileName('')}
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
                  onClick={() => setAddModalOpen(false)}
                  className="w-full h-11 rounded-xl text-slate-700 bg-slate-100 hover:bg-slate-200 font-semibold"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="w-full h-11 rounded-xl text-white bg-blue-600 hover:bg-blue-700 font-bold shadow-md shadow-blue-600/20"
                >
                  {t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Demonstration Exchange Rate Modal */}
      <ExchangeRatesModal
        isOpen={ratesModalOpen}
        onClose={() => setRatesModalOpen(false)}
      />
    </div>
  );
};
