/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Search,
  Plus,
  MapPin,
  ArrowRight,
  Calendar,
  Receipt,
  X,
  Thermometer,
  Ban,
  CheckCircle2,
  AlertCircle,
  Clock,
  Check,
} from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { useLogistics } from '../../context/LogisticsContext';
import { Trip, TripStatus, Currency, ExpenseCategory } from '../../types';
import { formatCurrency, convertToAZN } from '../../services/currency';

interface TripsViewProps {
  initialTripId?: string | null;
  onClearInitialTrip?: () => void;
}

export const TripsView: React.FC<TripsViewProps> = ({
  initialTripId,
  onClearInitialTrip,
}) => {
  const { t } = useTranslation();
  const {
    trips,
    expenses,
    createTrip,
    updateTripStatus,
    cancelTrip,
    updateTripPrice,
    addExpense,
  } = useLogistics();

  const [activeTab, setActiveTab] = useState<'active' | 'completed'>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(() => {
    if (initialTripId) {
      return trips.find((tr) => tr.id === initialTripId) ?? null;
    }
    return null;
  });

  // Create Trip modal state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [originCity, setOriginCity] = useState('');
  const [originCountry, setOriginCountry] = useState('Azərbaycan');
  const [destCity, setDestCity] = useState('');
  const [destCountry, setDestCountry] = useState('Gürcüstan');
  const [cargoName, setCargoName] = useState('');
  const [cargoWeight, setCargoWeight] = useState('');
  const [tripPrice, setTripPrice] = useState('');
  const [currency, setCurrency] = useState<Currency>('EUR');
  const [loadingDate, setLoadingDate] = useState(new Date().toISOString().split('T')[0]);
  const [tempReq, setTempReq] = useState('');
  const [notes, setNotes] = useState('');

  // Trip details editing state
  const [editingPrice, setEditingPrice] = useState(false);
  const [tempPriceVal, setTempPriceVal] = useState('');
  const [tempCurrVal, setTempCurrVal] = useState<Currency>('EUR');

  // Add expense to trip state
  const [addExpenseModalOpen, setAddExpenseModalOpen] = useState(false);
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseCurrency, setExpenseCurrency] = useState<Currency>('AZN');
  const [expenseCategory, setExpenseCategory] = useState<ExpenseCategory>('fuel');
  const [expenseDesc, setExpenseDesc] = useState('');
  const [receiptFileName, setReceiptFileName] = useState('');

  // Cancellation Modal state
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelActualRevenue, setCancelActualRevenue] = useState('0');
  const [cancelRevenueCurrency, setCancelRevenueCurrency] = useState<Currency>('EUR');
  const [cancelAddExpense, setCancelAddExpense] = useState('');
  const [cancelExpenseCurrency, setCancelExpenseCurrency] = useState<Currency>('AZN');
  const [cancelExpenseCategory, setCancelExpenseCategory] = useState<ExpenseCategory>('other');
  const [cancelExpenseDesc, setCancelExpenseDesc] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [cancelReceiptFileName, setCancelReceiptFileName] = useState('');

  // Filter trips: Active (planned, in_progress) vs Finished (completed, cancelled)
  const filteredTrips = trips.filter((trip) => {
    const isTabMatch =
      activeTab === 'active'
        ? trip.status === 'planned' || trip.status === 'in_progress'
        : trip.status === 'completed' || trip.status === 'cancelled';

    const matchesSearch =
      trip.referenceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      trip.originCity.toLowerCase().includes(searchQuery.toLowerCase()) ||
      trip.destinationCity.toLowerCase().includes(searchQuery.toLowerCase()) ||
      trip.cargoName.toLowerCase().includes(searchQuery.toLowerCase());

    return isTabMatch && matchesSearch;
  });

  // Calculate total expenses for a specific trip
  const getTripExpenses = (tripId: string) => {
    return expenses.filter((e) => e.tripId === tripId);
  };

  const getTripTotalExpenseAZN = (tripId: string) => {
    return getTripExpenses(tripId).reduce((sum, e) => {
      return sum + convertToAZN(e.amount, e.currency);
    }, 0);
  };

  const handleOpenCreate = () => {
    setOriginCity('');
    setDestCity('');
    setCargoName('');
    setCargoWeight('');
    setTripPrice('');
    setTempReq('');
    setNotes('');
    setCreateModalOpen(true);
  };

  const handleSaveTrip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!originCity || !destCity || !cargoName || !cargoWeight || !tripPrice) return;

    const newTrip = createTrip({
      originCity,
      originCountry,
      destinationCity: destCity,
      destinationCountry: destCountry,
      cargoName,
      cargoWeightTons: parseFloat(cargoWeight),
      driverTripPrice: parseFloat(tripPrice),
      driverPriceCurrency: currency,
      plannedLoadingDate: loadingDate,
      temperatureRequirement: tempReq || undefined,
      notes: notes || undefined,
      status: 'planned',
    });

    setCreateModalOpen(false);
    setSelectedTrip(newTrip);
  };

  const handleSavePriceEdit = () => {
    if (!selectedTrip || !tempPriceVal) return;
    updateTripPrice(selectedTrip.id, parseFloat(tempPriceVal), tempCurrVal);
    setSelectedTrip({
      ...selectedTrip,
      driverTripPrice: parseFloat(tempPriceVal),
      driverPriceCurrency: tempCurrVal,
    });
    setEditingPrice(false);
  };

  const handleAddTripExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrip || !expenseAmount) return;

    addExpense({
      tripId: selectedTrip.id,
      type: 'TRIP_SPECIFIC',
      category: expenseCategory,
      amount: parseFloat(expenseAmount),
      currency: expenseCurrency,
      date: new Date().toISOString().split('T')[0],
      description: expenseDesc,
      receiptName: receiptFileName || undefined,
    });

    setExpenseAmount('');
    setExpenseDesc('');
    setReceiptFileName('');
    setAddExpenseModalOpen(false);
  };

  // Open cancellation modal
  const handleOpenCancelModal = (trip: Trip) => {
    setSelectedTrip(trip);
    setCancelActualRevenue('0');
    setCancelRevenueCurrency(trip.driverPriceCurrency);
    setCancelAddExpense('');
    setCancelExpenseCurrency(trip.driverPriceCurrency);
    setCancelExpenseCategory('other');
    setCancelExpenseDesc('');
    setCancelReason('');
    setCancelReceiptFileName('');
    setCancelModalOpen(true);
  };

  // Confirm cancellation
  const handleConfirmCancellation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrip) return;

    const actualRev = parseFloat(cancelActualRevenue) || 0;
    const addExpAmount = parseFloat(cancelAddExpense) || 0;

    const additionalExpense =
      addExpAmount > 0
        ? {
            amount: addExpAmount,
            currency: cancelExpenseCurrency,
            category: cancelExpenseCategory,
            description: cancelExpenseDesc || 'Səfərin ləğvi zamanı yaranan əlavə xərc',
            receiptName: cancelReceiptFileName || undefined,
          }
        : undefined;

    cancelTrip(selectedTrip.id, actualRev, additionalExpense, cancelReason);

    // Update local state to reflect cancellation immediately
    setSelectedTrip({
      ...selectedTrip,
      status: 'cancelled',
      cancelledDate: new Date().toISOString().split('T')[0],
      originalPlannedPrice: selectedTrip.originalPlannedPrice ?? selectedTrip.driverTripPrice,
      actualCancelledRevenue: actualRev,
      cancellationReason: cancelReason || selectedTrip.cancellationReason,
    });

    setCancelModalOpen(false);
  };

  const getStatusColor = (status: TripStatus) => {
    switch (status) {
      case 'planned':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'in_progress':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'completed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'cancelled':
        return 'bg-rose-100 text-rose-800 border-rose-300 font-bold';
    }
  };

  return (
    <div className="space-y-4 pb-20">
      {/* Top Header & "+ Səfər yarat" button */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            {t('trips.title')}
          </h2>
          <p className="text-xs text-slate-500">
            {filteredTrips.length} {t('common.all').toLowerCase()}
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="h-10 px-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-600/20 flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>{t('trips.create_btn')}</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t('trips.search_placeholder')}
          className="w-full pl-10 pr-4 py-2.5 text-xs text-slate-900 bg-white rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Tabs: Aktiv səfərlər vs Bitmiş səfərlər */}
      <div className="grid grid-cols-2 p-1 bg-slate-200/80 rounded-xl text-xs font-semibold">
        <button
          onClick={() => setActiveTab('active')}
          className={`py-2 rounded-lg transition-all ${
            activeTab === 'active'
              ? 'bg-white text-slate-900 shadow-xs font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {t('trips.tab_active')}
        </button>
        <button
          onClick={() => setActiveTab('completed')}
          className={`py-2 rounded-lg transition-all ${
            activeTab === 'completed'
              ? 'bg-white text-slate-900 shadow-xs font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {t('trips.tab_completed')}
        </button>
      </div>

      {/* Trip Cards List */}
      <div className="space-y-3">
        {filteredTrips.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
            <p className="text-xs text-slate-500">
              {activeTab === 'active'
                ? t('trips.empty_active')
                : t('trips.empty_completed')}
            </p>
          </div>
        ) : (
          filteredTrips.map((trip) => {
            const tripExpenseAZN = getTripTotalExpenseAZN(trip.id);
            const isCancelled = trip.status === 'cancelled';
            const isCompleted = trip.status === 'completed';

            return (
              <div
                key={trip.id}
                onClick={() => setSelectedTrip(trip)}
                className={`bg-white rounded-2xl p-4.5 border shadow-xs hover:border-slate-300 cursor-pointer transition-all space-y-3 ${
                  isCancelled ? 'border-rose-200 bg-rose-50/10' : 'border-slate-200'
                }`}
              >
                {/* Header: Ref & Status */}
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                    {trip.referenceNumber}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${getStatusColor(
                      trip.status
                    )}`}
                  >
                    {t(`trips.status.${trip.status}`)}
                  </span>
                </div>

                {/* Route */}
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      {trip.originCity}, {trip.originCountry}
                    </span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>
                      {trip.destinationCity}, {trip.destinationCountry}
                    </span>
                  </div>
                </div>

                {/* Cargo & Weight */}
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-medium">
                      Yük
                    </span>
                    <span className="font-semibold text-slate-800">
                      {trip.cargoName}
                    </span>
                  </div>
                  <div className="text-right shrink-0 ml-3">
                    <span className="text-[10px] text-slate-400 block font-medium">
                      Çəki
                    </span>
                    <span className="font-bold text-slate-900 font-mono">
                      {trip.cargoWeightTons} {t('loads.tons')}
                    </span>
                  </div>
                </div>

                {/* Price and Expenses Section */}
                <div className="pt-1 flex items-center justify-between text-xs border-t border-slate-100">
                  {/* Left: Price display */}
                  <div>
                    {isCancelled ? (
                      <div>
                        <span className="text-[10px] text-rose-700 block font-semibold">
                          {t('trips.actual_received_revenue')}
                        </span>
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-sm font-bold text-slate-900 font-mono tabular-nums">
                            {formatCurrency(trip.actualCancelledRevenue ?? 0, trip.driverPriceCurrency)}
                          </span>
                          <span className="text-[10px] line-through text-slate-400 font-mono" title={t('trips.original_planned_price')}>
                            {formatCurrency(trip.originalPlannedPrice ?? trip.driverTripPrice, trip.driverPriceCurrency)}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <span className="text-[10px] text-slate-400 block font-medium">
                          {t('trips.driver_price')}
                        </span>
                        <span className="text-sm font-bold text-slate-900 font-mono tabular-nums">
                          {formatCurrency(trip.driverTripPrice, trip.driverPriceCurrency)}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Right: Expenses or Planned date */}
                  {isCompleted || isCancelled ? (
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block font-medium">
                        {t('trips.expenses_total')}
                      </span>
                      <span className="text-sm font-bold text-rose-600 font-mono tabular-nums">
                        {formatCurrency(tripExpenseAZN, 'AZN')}
                      </span>
                    </div>
                  ) : (
                    <div className="text-right text-[11px] text-slate-400 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      <span>{trip.plannedLoadingDate}</span>
                    </div>
                  )}
                </div>

                {/* Cancellation Note teaser if available */}
                {isCancelled && trip.cancellationReason && (
                  <div className="text-[11px] text-rose-800 bg-rose-50 p-2 rounded-lg border border-rose-100 truncate">
                    <span className="font-bold mr-1">Səbəb:</span>
                    {trip.cancellationReason}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Create Trip Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-base font-bold text-slate-900">
                {t('trips.create_title')}
              </h3>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTrip} className="space-y-3.5 text-xs">
              {/* Origin */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {t('trips.origin_city')} *
                  </label>
                  <input
                    type="text"
                    required
                    value={originCity}
                    onChange={(e) => setOriginCity(e.target.value)}
                    placeholder="Məs: Bakı"
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {t('trips.origin_country')} *
                  </label>
                  <input
                    type="text"
                    required
                    value={originCountry}
                    onChange={(e) => setOriginCountry(e.target.value)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
              </div>

              {/* Destination */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {t('trips.dest_city')} *
                  </label>
                  <input
                    type="text"
                    required
                    value={destCity}
                    onChange={(e) => setDestCity(e.target.value)}
                    placeholder="Məs: Tbilisi"
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {t('trips.dest_country')} *
                  </label>
                  <input
                    type="text"
                    required
                    value={destCountry}
                    onChange={(e) => setDestCountry(e.target.value)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
              </div>

              {/* Cargo & Weight */}
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">
                    {t('trips.cargo_name')} *
                  </label>
                  <input
                    type="text"
                    required
                    value={cargoName}
                    onChange={(e) => setCargoName(e.target.value)}
                    placeholder="Məs: Tikinti materialları"
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {t('trips.weight')} *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={cargoWeight}
                    onChange={(e) => setCargoWeight(e.target.value)}
                    placeholder="22.5"
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden font-mono"
                  />
                </div>
              </div>

              {/* Driver Trip Price & Currency */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {t('trips.driver_price')} *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    step="50"
                    required
                    value={tripPrice}
                    onChange={(e) => setTripPrice(e.target.value)}
                    placeholder="1800"
                    className="col-span-2 p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden font-mono"
                  />
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as Currency)}
                    className="p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden font-bold"
                  >
                    <option value="EUR">EUR (€)</option>
                    <option value="AZN">AZN (₼)</option>
                    <option value="USD">USD ($)</option>
                    <option value="RUB">RUB (₽)</option>
                    <option value="TRY">TRY (₺)</option>
                  </select>
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  {t('trips.price_helper')}
                </p>
              </div>

              {/* Loading Date */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {t('trips.planned_date')}
                </label>
                <input
                  type="date"
                  value={loadingDate}
                  onChange={(e) => setLoadingDate(e.target.value)}
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden font-mono"
                />
              </div>

              {/* Temp req & Notes */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {t('trips.temp_req')}
                </label>
                <input
                  type="text"
                  value={tempReq}
                  onChange={(e) => setTempReq(e.target.value)}
                  placeholder="Məs: +4°C sabit"
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {t('trips.notes')}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="w-full h-11 rounded-xl text-slate-700 bg-slate-100 hover:bg-slate-200 font-semibold"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="w-full h-11 rounded-xl text-white bg-blue-600 hover:bg-blue-700 font-bold shadow-md shadow-blue-600/20"
                >
                  {t('trips.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Trip Details Modal */}
      {selectedTrip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                    {selectedTrip.referenceNumber}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getStatusColor(
                      selectedTrip.status
                    )}`}
                  >
                    {t(`trips.status.${selectedTrip.status}`)}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-1">
                  {selectedTrip.originCity} ➔ {selectedTrip.destinationCity}
                </h3>
              </div>
              <button
                onClick={() => {
                  setSelectedTrip(null);
                  if (onClearInitialTrip) onClearInitialTrip();
                }}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* If Cancelled: Show prominent cancellation banner */}
              {selectedTrip.status === 'cancelled' ? (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-rose-800 text-sm flex items-center gap-1.5">
                      <Ban className="w-4 h-4 text-rose-600" />
                      <span>{t('trips.status.cancelled')}</span>
                    </span>
                    {selectedTrip.cancelledDate && (
                      <span className="text-[11px] text-rose-600 font-mono font-medium">
                        Tarix: {selectedTrip.cancelledDate}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-rose-100">
                    <div>
                      <span className="text-[10px] text-rose-600/80 block font-medium">
                        {t('trips.original_planned_price')}
                      </span>
                      <span className="font-mono line-through font-bold text-slate-600">
                        {formatCurrency(selectedTrip.originalPlannedPrice ?? selectedTrip.driverTripPrice, selectedTrip.driverPriceCurrency)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-rose-600/80 block font-medium">
                        {t('trips.actual_received_revenue')}
                      </span>
                      <span className="font-mono font-bold text-emerald-700 text-sm">
                        {formatCurrency(selectedTrip.actualCancelledRevenue ?? 0, selectedTrip.driverPriceCurrency)}
                      </span>
                    </div>
                  </div>
                  {selectedTrip.cancellationReason && (
                    <div className="text-[11px] text-rose-900 bg-white/70 p-2 rounded-lg border border-rose-100">
                      <span className="font-bold block text-rose-950">Ləğv səbəbi:</span>
                      {selectedTrip.cancellationReason}
                    </div>
                  )}
                </div>
              ) : (
                /* Active / Completed Stepper and Cancel Action */
                <div>
                  <span className="font-bold text-slate-700 block mb-2">
                    {t('trips.change_status')}
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(['planned', 'in_progress', 'completed', 'cancelled'] as TripStatus[]).map((st) => {
                      const isSelected = selectedTrip.status === st;
                      const isCancelledOption = st === 'cancelled';
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => {
                            if (isCancelledOption) {
                              handleOpenCancelModal(selectedTrip);
                            } else {
                              updateTripStatus(selectedTrip.id, st);
                              setSelectedTrip({ ...selectedTrip, status: st });
                            }
                          }}
                          className={`p-2.5 rounded-xl border text-center transition-all min-h-[44px] flex flex-col items-center justify-center ${
                            isSelected
                              ? isCancelledOption
                                ? 'bg-rose-600 text-white font-bold border-rose-600 shadow-sm'
                                : 'bg-blue-600 text-white font-bold border-blue-600 shadow-sm'
                              : isCancelledOption
                              ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 font-semibold'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <span className="text-xs">{t(`trips.status.${st}`)}</span>
                          {isSelected && (
                            <span className="text-[9px] opacity-90 mt-0.5">● Aktiv</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Price Editor Card (if not cancelled) */}
              {selectedTrip.status !== 'cancelled' && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-500 block font-semibold">
                        {t('trips.driver_price')}
                      </span>
                      <span className="text-base font-bold text-slate-900 font-mono">
                        {formatCurrency(selectedTrip.driverTripPrice, selectedTrip.driverPriceCurrency)}
                      </span>
                    </div>

                    {!editingPrice ? (
                      <button
                        onClick={() => {
                          setTempPriceVal(selectedTrip.driverTripPrice.toString());
                          setTempCurrVal(selectedTrip.driverPriceCurrency);
                          setEditingPrice(true);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-slate-100"
                      >
                        {t('common.edit')}
                      </button>
                    ) : null}
                  </div>

                  {editingPrice && (
                    <div className="pt-2 border-t border-slate-200 space-y-2">
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="number"
                          value={tempPriceVal}
                          onChange={(e) => setTempPriceVal(e.target.value)}
                          className="col-span-2 p-2 bg-white border border-slate-300 rounded-lg text-xs font-mono text-slate-900"
                        />
                        <select
                          value={tempCurrVal}
                          onChange={(e) => setTempCurrVal(e.target.value as Currency)}
                          className="p-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-900"
                        >
                          <option value="EUR">EUR (€)</option>
                          <option value="AZN">AZN (₼)</option>
                          <option value="USD">USD ($)</option>
                          <option value="RUB">RUB (₽)</option>
                          <option value="TRY">TRY (₺)</option>
                        </select>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => setEditingPrice(false)}
                          className="px-2.5 py-1 rounded-lg bg-slate-200 text-slate-700 font-semibold"
                        >
                          {t('common.cancel')}
                        </button>
                        <button
                          onClick={handleSavePriceEdit}
                          className="px-3 py-1 rounded-lg bg-blue-600 text-white font-bold"
                        >
                          {t('common.save')}
                        </button>
                      </div>
                    </div>
                  )}
                  <p className="text-[10px] text-slate-500">
                    {t('trips.price_helper')}
                  </p>
                </div>
              )}

              {/* Trip Cargo Specifications */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 block font-medium">Yük</span>
                  <span className="font-bold text-slate-900">{selectedTrip.cargoName}</span>
                </div>
                <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 block font-medium">Çəki</span>
                  <span className="font-bold text-slate-900 font-mono">{selectedTrip.cargoWeightTons} {t('loads.tons')}</span>
                </div>
              </div>

              {selectedTrip.temperatureRequirement && (
                <div className="p-2.5 bg-blue-50 text-blue-900 rounded-xl border border-blue-100 flex items-center gap-2">
                  <Thermometer className="w-4 h-4 text-blue-600" />
                  <span>{selectedTrip.temperatureRequirement}</span>
                </div>
              )}

              {/* Trip Expense History Section (accessible for both completed and cancelled trips!) */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-bold text-slate-900">
                    <Receipt className="w-4 h-4 text-slate-600" />
                    <span>{t('trips.expense_history')}</span>
                  </div>

                  <button
                    onClick={() => setAddExpenseModalOpen(true)}
                    className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold transition-colors flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t('trips.add_trip_expense')}</span>
                  </button>
                </div>

                {/* Expense List for this trip */}
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {getTripExpenses(selectedTrip.id).length === 0 ? (
                    <div className="p-3 text-center bg-slate-50 rounded-xl border border-slate-100 text-slate-400">
                      {t('trips.no_expenses')}
                    </div>
                  ) : (
                    getTripExpenses(selectedTrip.id).map((exp) => (
                      <div
                        key={exp.id}
                        className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between"
                      >
                        <div>
                          <span className="font-semibold text-slate-800 block">
                            {t(`cat.${exp.category}`)}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {exp.date} · {exp.description || 'Açıqlama yoxdur'}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-slate-900 font-mono">
                            {formatCurrency(exp.amount, exp.currency)}
                          </span>
                          {exp.currency !== 'AZN' && (
                            <span className="text-[10px] text-slate-500 block font-mono">
                              ≈ {formatCurrency(convertToAZN(exp.amount, exp.currency), 'AZN')}
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Total trip expenses footer */}
                <div className="p-2.5 bg-slate-100 rounded-xl flex items-center justify-between font-bold text-xs text-slate-800">
                  <span>{t('trips.expenses_total')} (AZN):</span>
                  <span className="font-mono text-rose-600">
                    {formatCurrency(getTripTotalExpenseAZN(selectedTrip.id), 'AZN')}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-end">
              <button
                type="button"
                onClick={() => {
                  setSelectedTrip(null);
                  if (onClearInitialTrip) onClearInitialTrip();
                }}
                className="w-full h-11 rounded-xl text-slate-700 bg-slate-100 hover:bg-slate-200 text-xs font-semibold transition-colors"
              >
                {t('common.close')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancellation Confirmation Modal */}
      {cancelModalOpen && selectedTrip && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div className="flex items-center gap-2">
                <Ban className="w-5 h-5 text-rose-600" />
                <h3 className="text-base font-bold text-slate-900">
                  {t('trips.cancel_modal_title')}
                </h3>
              </div>
              <button
                onClick={() => setCancelModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmCancellation} className="space-y-3.5 text-xs">
              <p className="text-slate-600 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                {t('trips.cancel_modal_desc')}
              </p>

              {/* Historical Price Reference */}
              <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-blue-700 font-semibold block">
                    {t('trips.original_planned_price')}
                  </span>
                  <span className="text-sm font-bold text-blue-950 font-mono">
                    {formatCurrency(selectedTrip.originalPlannedPrice ?? selectedTrip.driverTripPrice, selectedTrip.driverPriceCurrency)}
                  </span>
                </div>
                <span className="text-[10px] font-mono font-bold text-slate-600 bg-white px-2 py-1 rounded border border-blue-200">
                  {selectedTrip.referenceNumber}
                </span>
              </div>

              {/* 1. Actual Revenue Received (Compensation) */}
              <div>
                <label className="block font-semibold text-slate-800 mb-1">
                  {t('trips.actual_revenue_label')} *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    step="10"
                    min="0"
                    required
                    value={cancelActualRevenue}
                    onChange={(e) => setCancelActualRevenue(e.target.value)}
                    placeholder="0"
                    className="col-span-2 p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-mono font-bold focus:ring-2 focus:ring-rose-500 outline-hidden"
                  />
                  <select
                    value={cancelRevenueCurrency}
                    onChange={(e) => setCancelRevenueCurrency(e.target.value as Currency)}
                    className="p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-bold focus:ring-2 focus:ring-rose-500 outline-hidden"
                  >
                    <option value="EUR">EUR (€)</option>
                    <option value="AZN">AZN (₼)</option>
                    <option value="USD">USD ($)</option>
                    <option value="RUB">RUB (₽)</option>
                    <option value="TRY">TRY (₺)</option>
                  </select>
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  Müştəri və ya ekspeditor tərəfindən ödənilmiş ləğv haqqı (kompensasiya). Əgər ödəniş yoxdursa 0 yazın.
                </p>
              </div>

              {/* 2. Additional Expense Incurred */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                <span className="font-bold text-slate-800 block text-xs">
                  {t('trips.additional_expense_label')}
                </span>

                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={cancelAddExpense}
                    onChange={(e) => setCancelAddExpense(e.target.value)}
                    placeholder="Məbləğ (istəyə görə)"
                    className="col-span-2 p-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono"
                  />
                  <select
                    value={cancelExpenseCurrency}
                    onChange={(e) => setCancelExpenseCurrency(e.target.value as Currency)}
                    className="p-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-bold"
                  >
                    <option value="AZN">AZN (₼)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="USD">USD ($)</option>
                    <option value="RUB">RUB (₽)</option>
                    <option value="TRY">TRY (₺)</option>
                  </select>
                </div>

                {cancelAddExpense && parseFloat(cancelAddExpense) > 0 && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] text-slate-600 font-medium mb-1">
                          {t('trips.additional_expense_cat')}
                        </label>
                        <select
                          value={cancelExpenseCategory}
                          onChange={(e) => setCancelExpenseCategory(e.target.value as ExpenseCategory)}
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-800"
                        >
                          <option value="fuel">{t('cat.fuel')}</option>
                          <option value="toll">{t('cat.toll')}</option>
                          <option value="parking">{t('cat.parking')}</option>
                          <option value="fines">{t('cat.fines')}</option>
                          <option value="repairs_trip">{t('cat.repairs_trip')}</option>
                          <option value="other">{t('cat.other')}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] text-slate-600 font-medium mb-1">
                          {t('trips.additional_expense_desc')}
                        </label>
                        <input
                          type="text"
                          value={cancelExpenseDesc}
                          onChange={(e) => setCancelExpenseDesc(e.target.value)}
                          placeholder="Məs: Geri dönüş yanacağı"
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-900"
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* 3. Reason */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {t('trips.cancellation_reason_label')}
                </label>
                <textarea
                  rows={2}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Məs: Sifarişçi tərəfindən yüklənmə ləğv edildi..."
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-rose-500 outline-hidden resize-none"
                />
              </div>

              {/* Warning note */}
              <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 text-[11px] leading-relaxed">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p>{t('trips.cancel_warning')}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCancelModalOpen(false)}
                  className="w-full h-11 rounded-xl text-slate-700 bg-slate-100 hover:bg-slate-200 font-semibold"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="w-full h-11 rounded-xl text-white bg-rose-600 hover:bg-rose-700 font-bold shadow-md shadow-rose-600/20"
                >
                  {t('trips.confirm_cancel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Trip Expense Sub-Modal */}
      {addExpenseModalOpen && selectedTrip && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {t('trips.add_trip_expense')}
              </h3>
              <button
                onClick={() => setAddExpenseModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddTripExpense} className="space-y-3 text-xs">
              <div className="p-2 bg-slate-50 rounded-xl text-slate-600 border border-slate-100">
                Səfər: <strong>{selectedTrip.referenceNumber}</strong> ({selectedTrip.originCity} ➔ {selectedTrip.destinationCity})
              </div>

              {/* Category */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {t('expenses.filter.category')} *
                </label>
                <select
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value as ExpenseCategory)}
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-semibold focus:ring-2 focus:ring-blue-500 outline-hidden"
                >
                  <option value="fuel">{t('cat.fuel')}</option>
                  <option value="toll">{t('cat.toll')}</option>
                  <option value="parking">{t('cat.parking')}</option>
                  <option value="repairs_trip">{t('cat.repairs_trip')}</option>
                  <option value="per_diem">{t('cat.per_diem')}</option>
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
                    value={expenseAmount}
                    onChange={(e) => setExpenseAmount(e.target.value)}
                    placeholder="Məbləğ"
                    className="col-span-2 p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-mono focus:ring-2 focus:ring-blue-500 outline-hidden"
                  />
                  <select
                    value={expenseCurrency}
                    onChange={(e) => setExpenseCurrency(e.target.value as Currency)}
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

              {/* Description */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {t('expenses.description')}
                </label>
                <input
                  type="text"
                  value={expenseDesc}
                  onChange={(e) => setExpenseDesc(e.target.value)}
                  placeholder="Məs: SOCAR Dizel 300L"
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              {/* Receipt mock file */}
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

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddExpenseModalOpen(false)}
                  className="w-full h-10 rounded-xl text-slate-700 bg-slate-100 hover:bg-slate-200 font-semibold"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="w-full h-10 rounded-xl text-white bg-blue-600 hover:bg-blue-700 font-bold shadow-md shadow-blue-600/20"
                >
                  {t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
