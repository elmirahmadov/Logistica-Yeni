/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Search,
  MapPin,
  ArrowRight,
  ShieldAlert,
  ExternalLink,
  Calendar,
  X,
  FileCheck,
  UserCheck,
} from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { useLogistics } from '../../context/LogisticsContext';
import { Order, OrderStatus } from '../../types';
import { formatCurrency } from '../../services/currency';

interface OrdersViewProps {
  onNavigateToTrip?: (tripId: string) => void;
}

export const OrdersView: React.FC<OrdersViewProps> = ({ onNavigateToTrip }) => {
  const { t } = useTranslation();
  const { orders, trips } = useLogistics();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const filteredOrders = orders.filter((order) => {
    return (
      order.referenceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.originCity.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.destinationCity.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.cargoName.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'assigned':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'in_transit':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'completed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'cancelled':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-4 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            {t('orders.title')}
          </h2>
          <p className="text-xs text-slate-500">
            {filteredOrders.length} {t('common.all').toLowerCase()}
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t('orders.search_placeholder')}
          className="w-full pl-10 pr-4 py-2.5 text-xs text-slate-900 bg-white rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Orders List */}
      <div className="space-y-3">
        {filteredOrders.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
            <p className="text-xs text-slate-500">{t('orders.empty')}</p>
          </div>
        ) : (
          filteredOrders.map((order) => {
            const linkedTrip = trips.find((t) => t.id === order.tripId);

            return (
              <div
                key={order.id}
                className="bg-white rounded-2xl p-4.5 border border-slate-200 shadow-xs hover:border-slate-300 transition-all space-y-3"
              >
                {/* Header: Reference & Order Status */}
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                      {order.referenceNumber}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {order.orderDate}
                    </span>
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${getStatusBadge(
                      order.status
                    )}`}
                  >
                    {t(`orders.status.${order.status}`)}
                  </span>
                </div>

                {/* Route */}
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      {order.originCity}, {order.originCountry}
                    </span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>
                      {order.destinationCity}, {order.destinationCountry}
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
                      {order.cargoName}
                    </span>
                  </div>
                  <div className="text-right shrink-0 ml-3">
                    <span className="text-[10px] text-slate-400 block font-medium">
                      Çəki
                    </span>
                    <span className="font-bold text-slate-900 font-mono">
                      {order.cargoWeightTons} {t('loads.tons')}
                    </span>
                  </div>
                </div>

                {/* Pricing Separation Display */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {/* Administrator's Agreed Commercial Price */}
                  <div className="p-2.5 rounded-xl bg-blue-50/60 border border-blue-100">
                    <span className="text-[10px] font-semibold text-blue-700 block">
                      {t('orders.admin_price')}
                    </span>
                    <span className="text-sm font-bold text-blue-900 font-mono tabular-nums">
                      {formatCurrency(order.agreedCommercialPrice, order.agreedPriceCurrency)}
                    </span>
                  </div>

                  {/* Driver's Trip Price (Linked Trip) */}
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-semibold text-slate-500 block">
                      {t('orders.driver_trip_price')}
                    </span>
                    {linkedTrip ? (
                      <span className="text-sm font-bold text-emerald-700 font-mono tabular-nums">
                        {formatCurrency(linkedTrip.driverTripPrice, linkedTrip.driverPriceCurrency)}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">
                        {t('orders.no_linked_trip')}
                      </span>
                    )}
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="pt-1 flex items-center justify-between text-xs">
                  <div className="text-[11px] text-slate-500">
                    {order.dispatcherName && (
                      <span>Dispetçer: <strong>{order.dispatcherName}</strong></span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition-colors"
                    >
                      Təfərrüatlar
                    </button>
                    {linkedTrip && onNavigateToTrip && (
                      <button
                        type="button"
                        onClick={() => onNavigateToTrip(linkedTrip.id)}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold transition-colors flex items-center gap-1 shadow-xs"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>{t('orders.view_trip')}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <span className="text-xs font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                  {selectedOrder.referenceNumber}
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-1">
                  {t('orders.details_title')}
                </h3>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {/* Route */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <div>
                    <span className="text-[10px] text-slate-400 block font-medium">Yüklənmə</span>
                    <span className="font-bold text-slate-900">{selectedOrder.originCity}, {selectedOrder.originCountry}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <div>
                    <span className="text-[10px] text-slate-400 block font-medium">Boşaldılma</span>
                    <span className="font-bold text-slate-900">{selectedOrder.destinationCity}, {selectedOrder.destinationCountry}</span>
                  </div>
                </div>
              </div>

              {/* Pricing isolation banner */}
              <div className="p-3 bg-blue-50/70 rounded-xl border border-blue-200 space-y-2">
                <div className="flex items-center gap-1.5 text-blue-900 font-bold">
                  <ShieldAlert className="w-4 h-4 text-blue-600" />
                  <span>Qiymət İzləmə və Qorunma</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[10px] text-blue-700 block font-semibold">{t('orders.admin_price')}</span>
                    <span className="text-sm font-bold text-blue-950 font-mono">
                      {formatCurrency(selectedOrder.agreedCommercialPrice, selectedOrder.agreedPriceCurrency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-600 block font-semibold">{t('orders.driver_trip_price')}</span>
                    {(() => {
                      const linked = trips.find((t) => t.id === selectedOrder.tripId);
                      return linked ? (
                        <span className="text-sm font-bold text-emerald-700 font-mono">
                          {formatCurrency(linked.driverTripPrice, linked.driverPriceCurrency)}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">{t('orders.no_linked_trip')}</span>
                      );
                    })()}
                  </div>
                </div>
                <p className="text-[11px] text-blue-800 leading-relaxed pt-1 border-t border-blue-100">
                  {t('orders.price_note')}
                </p>
              </div>

              {/* Instructions */}
              {selectedOrder.specialInstructions && (
                <div>
                  <span className="font-bold text-slate-800 block mb-1">Xüsusi Təlimat</span>
                  <p className="text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    {selectedOrder.specialInstructions}
                  </p>
                </div>
              )}

              {/* Dispatcher info */}
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between text-slate-600">
                <span className="flex items-center gap-1.5 font-medium">
                  <UserCheck className="w-4 h-4 text-slate-400" />
                  <span>{t('orders.dispatcher')}</span>
                </span>
                <span className="font-bold text-slate-900">{selectedOrder.dispatcherName}</span>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="w-full h-11 rounded-xl text-slate-700 bg-slate-100 hover:bg-slate-200 text-xs font-semibold transition-colors"
              >
                {t('common.close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
