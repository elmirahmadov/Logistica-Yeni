/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  Building2,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Layers,
  DollarSign,
  FileText,
  User,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  Calculator,
  Briefcase,
  FileCheck,
} from 'lucide-react';
import { useTranslation } from '../../../i18n/LanguageContext';

interface CustomerDetailsModalProps {
  customerId: string;
  isOpen: boolean;
  onClose: () => void;
  onCustomerUpdated: () => void;
}

export const CustomerDetailsModal: React.FC<CustomerDetailsModalProps> = ({
  customerId,
  isOpen,
  onClose,
  onCustomerUpdated,
}) => {
  const { language } = useTranslation();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'profile' | 'orders' | 'finance'>('profile');

  const fetchCustomerDetails = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/customers/${customerId}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error('Failed to load customer details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && customerId) {
      fetchCustomerDetails();
    }
  }, [isOpen, customerId]);

  if (!isOpen) return null;

  const customer = data?.customer;
  const orders = data?.orders || [];
  const financialSummary = data?.financialSummary || {
    totalOrders: 0,
    totalSales: 0,
    invoicedAmount: 0,
    paidAmount: 0,
    outstandingBalance: 0,
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Top Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center font-bold">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  {customer?.name || customerId}
                </h3>
                <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-slate-100 text-slate-600 font-mono">
                  {customerId}
                </span>
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-full font-bold ${
                    customer?.status === 'ACTIVE'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}
                >
                  {customer?.status === 'ACTIVE' ? 'Aktiv Müştəri' : 'Deaktiv'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                VÖEN: <span className="font-mono font-bold text-slate-700">{customer?.taxId}</span> •{' '}
                {customer?.city}, {customer?.country}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Buttons */}
        <div className="flex border-b border-slate-200 px-6 bg-white gap-2">
          {[
            { id: 'profile' as const, label: 'Ümumi Məlumat və Əlaqə', icon: Building2 },
            { id: 'orders' as const, label: 'Sifarişlər Tarixçəsi', icon: Layers, count: orders.length },
            { id: 'finance' as const, label: 'Maliyyə Balansı', icon: DollarSign },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 py-3 px-3 text-xs font-semibold border-b-2 transition cursor-pointer ${
                  isActive
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className="ml-1 text-[10px] px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-600 font-bold">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-64 text-slate-400 gap-2">
              <div className="w-7 h-7 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <span className="text-xs">Müştəri məlumatları yüklənir...</span>
            </div>
          ) : !customer ? (
            <div className="p-8 text-center text-rose-500 text-sm">Müştəri tapılmadı.</div>
          ) : (
            <>
              {/* TAB 1: PROFILE & CONTACT */}
              {activeTab === 'profile' && (
                <div className="space-y-6 max-w-3xl">
                  {/* Company Info Card */}
                  <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
                      Hüquqi Şirkət Məlumatları
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div>
                        <span className="text-slate-400">Şirkətin Rəsmi Adı:</span>
                        <p className="font-bold text-slate-900 mt-0.5 text-sm">{customer.name}</p>
                      </div>

                      <div>
                        <span className="text-slate-400">Vergi Ödəyicisinin Eyniləşdirmə Nömrəsi (VÖEN):</span>
                        <p className="font-mono font-bold text-slate-900 mt-0.5 text-sm">
                          {customer.taxId}
                        </p>
                      </div>

                      <div>
                        <span className="text-slate-400">Ölkə və Şəhər:</span>
                        <p className="font-semibold text-slate-800 mt-0.5">
                          {customer.city}, {customer.country}
                        </p>
                      </div>

                      <div>
                        <span className="text-slate-400">Ödəniş Müddəti (Kredit limiti / Gün):</span>
                        <p className="font-semibold text-slate-800 mt-0.5">
                          {customer.paymentTermsDays || 30} təqvim günü
                        </p>
                      </div>

                      <div className="sm:col-span-2">
                        <span className="text-slate-400">Hüquqi / Faktiki Ünvan:</span>
                        <p className="font-semibold text-slate-800 mt-0.5">
                          {customer.billingAddress || 'Ünvan qeyd olunmayıb'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Contact Persons Card */}
                  <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
                      Əlaqədar Şəxs və Rabitə Vasitələri
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                      <div>
                        <span className="text-slate-400">Məsul Şəxs:</span>
                        <p className="font-bold text-slate-900 mt-0.5 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-blue-600" />
                          {customer.contactPerson || 'Təyin edilməyib'}
                        </p>
                      </div>

                      <div>
                        <span className="text-slate-400">Əlaqə Telefonu:</span>
                        <p className="font-bold text-slate-900 mt-0.5 flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-emerald-600" />
                          {customer.contactPhone}
                        </p>
                      </div>

                      <div>
                        <span className="text-slate-400">Elektron Poçt:</span>
                        <p className="font-bold text-slate-900 mt-0.5 flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-indigo-600" />
                          {customer.email || 'Email yoxdur'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Notes Card */}
                  {customer.notes && (
                    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                        Daxili İnzibatçı Qeydləri
                      </h4>
                      <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-100">
                        {customer.notes}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: RELATED ORDERS */}
              {activeTab === 'orders' && (
                <div className="space-y-4 max-w-4xl">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Müştəriyə Aid Sifarişlər ({orders.length})
                    </h4>
                    <span className="text-xs text-slate-500">
                      Cəmi Sifariş Həcmi: {financialSummary.totalSales.toLocaleString()} EUR
                    </span>
                  </div>

                  {orders.length === 0 ? (
                    <div className="p-12 text-center bg-white rounded-xl border border-slate-200 text-slate-400 text-xs">
                      Bu müştəri üçün hələ sifariş rəsmiləşdirilməyib.
                    </div>
                  ) : (
                    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-400">
                          <tr>
                            <th className="py-2.5 px-3">Sifariş №</th>
                            <th className="py-2.5 px-3">Marşrut</th>
                            <th className="py-2.5 px-3">Yük</th>
                            <th className="py-2.5 px-3 text-right">Satış Qiyməti</th>
                            <th className="py-2.5 px-3 text-center">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                          {orders.map((o: any) => (
                            <tr key={o.id} className="hover:bg-slate-50/60">
                              <td className="py-2.5 px-3 font-bold font-mono text-slate-900">
                                {o.referenceNumber}
                                <span className="block text-[10px] text-slate-400 font-normal">
                                  {o.orderDate}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-semibold">
                                {o.originCity} → {o.destinationCity}
                              </td>
                              <td className="py-2.5 px-3">
                                {o.cargoName} ({o.cargoWeightTons} t)
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono font-bold text-blue-600">
                                +{Number(o.agreedCommercialPrice)?.toLocaleString()}{' '}
                                {o.agreedPriceCurrency || 'EUR'}
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                                  {o.adminLifecycleStatus || 'Planlaşdırılır'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: FINANCIAL SUMMARY */}
              {activeTab === 'finance' && (
                <div className="space-y-6 max-w-3xl">
                  {/* Financial Metrics Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Cəmi Satışlar
                      </span>
                      <p className="text-lg font-bold text-blue-600 font-mono mt-0.5">
                        +{financialSummary.totalSales.toLocaleString()} EUR
                      </p>
                    </div>

                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        İnvoylanmış
                      </span>
                      <p className="text-lg font-bold text-slate-900 font-mono mt-0.5">
                        {financialSummary.invoicedAmount.toLocaleString()} EUR
                      </p>
                    </div>

                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Ödənilmiş
                      </span>
                      <p className="text-lg font-bold text-emerald-600 font-mono mt-0.5">
                        {financialSummary.paidAmount.toLocaleString()} EUR
                      </p>
                    </div>

                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Qalıq Borc
                      </span>
                      <p
                        className={`text-lg font-extrabold font-mono mt-0.5 ${
                          financialSummary.outstandingBalance > 0
                            ? 'text-rose-600'
                            : 'text-emerald-600'
                        }`}
                      >
                        {financialSummary.outstandingBalance.toLocaleString()} EUR
                      </p>
                    </div>
                  </div>

                  <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 text-xs text-blue-900">
                    <span className="font-bold block mb-1">Maliyyə Modulu ilə Əlaqə:</span>
                    Müştəriyə aid çoxxətli satış invoysları, debitor yaşlandırması və bank ödənişləri
                    növbəti Maliyyə mərhələsində tam inteqrasiya olunaraq avtomatik yenilənəcəkdir.
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-white flex items-center justify-between">
          <span className="text-xs text-slate-400 font-mono">ID: {customerId}</span>
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
          >
            Bağla
          </button>
        </div>
      </div>
    </div>
  );
};
