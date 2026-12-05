/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  Truck,
  FileText,
  DollarSign,
  User,
  Calendar,
  MapPin,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Download,
  ExternalLink,
  Calculator,
  Layers,
  Building2,
  Phone,
  FileCheck,
  Percent,
} from 'lucide-react';
import { useTranslation } from '../../../i18n/LanguageContext';

interface OrderDetailsModalProps {
  orderId: string;
  isOpen: boolean;
  onClose: () => void;
  onOrderUpdated: () => void;
}

type TabType = 'cargo' | 'carrier' | 'finance' | 'documents';

export const OrderDetailsModal: React.FC<OrderDetailsModalProps> = ({
  orderId,
  isOpen,
  onClose,
  onOrderUpdated,
}) => {
  const { language } = useTranslation();
  const [activeTab, setActiveTab] = useState<TabType>('cargo');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  // New financial line modal state
  const [finModalOpen, setFinModalOpen] = useState(false);
  const [finType, setFinType] = useState('SALES_EXTRA');
  const [finDesc, setFinDesc] = useState('');
  const [finAmount, setFinAmount] = useState('');
  const [finCurrency, setFinCurrency] = useState('EUR');

  // New internal expense modal state
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [expType, setExpType] = useState('TAX_WITHHOLDING');
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCurrency, setExpCurrency] = useState('EUR');

  // New document modal state
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docType, setDocType] = useState('CMR');
  const [docName, setDocName] = useState('');
  const [docFileUrl, setDocFileUrl] = useState('');

  // Status update state
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Customer selection state
  const [customersList, setCustomersList] = useState<any[]>([]);
  const [updatingCustomer, setUpdatingCustomer] = useState(false);

  const fetchOrderDetails = async () => {
    try {
      setLoading(true);
      const [orderRes, custRes] = await Promise.all([
        fetch(`/api/admin/orders/${orderId}`),
        fetch('/api/customers'),
      ]);
      if (orderRes.ok) {
        const json = await orderRes.json();
        setData(json);
      }
      if (custRes.ok) {
        const custs = await custRes.json();
        setCustomersList(custs);
      }
    } catch (err) {
      console.error('Failed to load order details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && orderId) {
      fetchOrderDetails();
    }
  }, [isOpen, orderId]);

  if (!isOpen) return null;

  const handleStatusChange = async (newStatus: string) => {
    try {
      setUpdatingStatus(true);
      const res = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminLifecycleStatus: newStatus }),
      });
      if (res.ok) {
        await fetchOrderDetails();
        onOrderUpdated();
      }
    } catch (err) {
      console.error('Failed to update status:', err);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleCustomerChange = async (newCustomerId: string) => {
    try {
      setUpdatingCustomer(true);
      const res = await fetch(`/api/admin/orders/${orderId}/customer`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerId: newCustomerId }),
      });
      if (res.ok) {
        await fetchOrderDetails();
        onOrderUpdated();
      }
    } catch (err) {
      console.error('Failed to update order customer:', err);
    } finally {
      setUpdatingCustomer(false);
    }
  };

  const handleAddFinancialLine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!finDesc || !finAmount) return;

    try {
      const res = await fetch(`/api/admin/orders/${orderId}/financial-lines`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lineType: finType,
          description: finDesc,
          amount: parseFloat(finAmount),
          currency: finCurrency,
        }),
      });
      if (res.ok) {
        setFinModalOpen(false);
        setFinDesc('');
        setFinAmount('');
        await fetchOrderDetails();
        onOrderUpdated();
      }
    } catch (err) {
      console.error('Error adding financial line:', err);
    }
  };

  const handleDeleteFinancialLine = async (lineId: string) => {
    if (!confirm('Bu maliyyə xəttini silmək istədiyinizdən əminsiniz?')) return;
    try {
      const res = await fetch(`/api/admin/orders/financial-lines/${lineId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        await fetchOrderDetails();
        onOrderUpdated();
      }
    } catch (err) {
      console.error('Error deleting financial line:', err);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expDesc || !expAmount) return;

    try {
      const res = await fetch(`/api/admin/orders/${orderId}/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          expenseType: expType,
          description: expDesc,
          amount: parseFloat(expAmount),
          currency: expCurrency,
        }),
      });
      if (res.ok) {
        setExpModalOpen(false);
        setExpDesc('');
        setExpAmount('');
        await fetchOrderDetails();
        onOrderUpdated();
      }
    } catch (err) {
      console.error('Error adding internal expense:', err);
    }
  };

  const handleDeleteExpense = async (expId: string) => {
    if (!confirm('Bu daxili xərci silmək istədiyinizdən əminsiniz?')) return;
    try {
      const res = await fetch(`/api/admin/orders/expenses/${expId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        await fetchOrderDetails();
        onOrderUpdated();
      }
    } catch (err) {
      console.error('Error deleting expense:', err);
    }
  };

  const handleAddDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName) return;

    try {
      const res = await fetch(`/api/admin/orders/${orderId}/documents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          docType,
          name: docName,
          fileUrl: docFileUrl || `https://storage.azlogistics.com/orders/${orderId}/${encodeURIComponent(docName)}.pdf`,
        }),
      });
      if (res.ok) {
        setDocModalOpen(false);
        setDocName('');
        setDocFileUrl('');
        await fetchOrderDetails();
        onOrderUpdated();
      }
    } catch (err) {
      console.error('Error adding document:', err);
    }
  };

  const statusOptions = ['Planlaşdırılır', 'Davam edir', 'Boşaltmada', 'Ödəmədə', 'Tamamlandı'];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Top Header Bar */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center font-bold">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  {data?.order?.referenceNumber || orderId}
                </h3>
                <span className="text-xs px-2.5 py-0.5 rounded-full font-medium bg-blue-50 text-blue-700 border border-blue-200">
                  {data?.order?.adminLifecycleStatus || 'Planlaşdırılır'}
                </span>
                {data?.metrics?.profit !== undefined && (
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                      data.metrics.profit >= 0
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    Mənfəət: {data.metrics.profit.toLocaleString()} {data.metrics.currency}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {data?.order?.originCity}, {data?.order?.originCountry} → {data?.order?.destinationCity}, {data?.order?.destinationCountry} • Tarix: {data?.order?.orderDate}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Status Selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-medium">Status:</span>
              <select
                value={data?.order?.adminLifecycleStatus || 'Planlaşdırılır'}
                onChange={(e) => handleStatusChange(e.target.value)}
                disabled={updatingStatus}
                className="text-xs font-semibold bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800 shadow-xs focus:ring-2 focus:ring-blue-500"
              >
                {statusOptions.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 4 Tabs Selector */}
        <div className="flex border-b border-slate-200 px-6 bg-white gap-2">
          {[
            { id: 'cargo' as TabType, label: '1. Yük Məlumatları', icon: Layers },
            { id: 'carrier' as TabType, label: '2. Daşıyıcı və Nəqliyyat', icon: User },
            { id: 'finance' as TabType, label: '3. Maliyyə və Mənfəət', icon: DollarSign },
            { id: 'documents' as TabType, label: '4. Sənədlər', icon: FileText, count: data?.documents?.length },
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

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-64 text-slate-400 gap-2">
              <div className="w-7 h-7 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <span className="text-xs">Sifariş məlumatları yüklənir...</span>
            </div>
          ) : !data ? (
            <div className="p-8 text-center text-rose-500 text-sm">Sifariş tapılmadı.</div>
          ) : (
            <>
              {/* TAB 1: CARGO DETAILS */}
              {activeTab === 'cargo' && (
                <div className="space-y-6 max-w-4xl">
                  {/* Route Card */}
                  <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
                      Marşrut və Tarixlər
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                          <MapPin className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-[11px] font-semibold text-slate-400 uppercase">
                            Yükləmə Məntəqəsi
                          </span>
                          <p className="text-sm font-bold text-slate-900">
                            {data.order.originCity}, {data.order.originCountry}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">Tarix: {data.order.orderDate}</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 mt-0.5">
                          <MapPin className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-[11px] font-semibold text-slate-400 uppercase">
                            Boşaltma Məntəqəsi
                          </span>
                          <p className="text-sm font-bold text-slate-900">
                            {data.order.destinationCity}, {data.order.destinationCountry}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">Məsafə: Beynəlxalq Tranzit</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Cargo Specifications */}
                  <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
                      Yükün Texniki Göstəriciləri
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                        <span className="text-[11px] text-slate-400 font-medium">Yükün Adı</span>
                        <p className="text-sm font-bold text-slate-900 truncate mt-0.5">
                          {data.order.cargoName}
                        </p>
                      </div>

                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                        <span className="text-[11px] text-slate-400 font-medium">Çəki</span>
                        <p className="text-sm font-bold text-slate-900 mt-0.5">
                          {data.order.cargoWeightTons} Ton
                        </p>
                      </div>

                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                        <span className="text-[11px] text-slate-400 font-medium">Tələb Olunan Qoşqu</span>
                        <p className="text-sm font-bold text-slate-900 mt-0.5">
                          Tentli (Curtain 92 m³)
                        </p>
                      </div>

                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                        <span className="text-[11px] text-slate-400 font-medium">Dispetçer</span>
                        <p className="text-sm font-bold text-slate-900 mt-0.5">
                          {data.order.dispatcherName || 'Baş Dispetçer'}
                        </p>
                      </div>
                    </div>

                    {data.order.specialInstructions && (
                      <div className="mt-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                        <span className="font-bold">Xüsusi Təlimat:</span> {data.order.specialInstructions}
                      </div>
                    )}
                  </div>

                  {/* Customer Card with Directory Selection */}
                  <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Building2 className="w-4 h-4 text-blue-600" />
                        Sifarişçi Müştəri (Customer)
                      </h4>
                      <span className="text-[11px] font-mono font-bold text-slate-500">
                        {data.order.customerId ? `ID: ${data.order.customerId}` : 'Müştəri təyin edilməyib'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Müştərini Seçin / Dəyişdirin:
                        </label>
                        <select
                          value={data.order.customerId || ''}
                          disabled={updatingCustomer}
                          onChange={(e) => handleCustomerChange(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">Müştəri seçin...</option>
                          {customersList.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} ({c.id}) • VÖEN: {c.taxId}
                            </option>
                          ))}
                        </select>
                      </div>

                      {data.customer ? (
                        <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-100 flex flex-col justify-center">
                          <p className="font-bold text-slate-900 text-sm">{data.customer.name}</p>
                          <div className="flex items-center gap-3 text-slate-600 mt-1">
                            <span>
                              VÖEN: <strong className="font-mono text-slate-900">{data.customer.taxId}</strong>
                            </span>
                            <span>
                              Əlaqə: <strong className="text-slate-900">{data.customer.contactPhone}</strong>
                            </span>
                          </div>
                          {data.customer.billingAddress && (
                            <p className="text-[11px] text-slate-400 mt-1 truncate">
                              {data.customer.billingAddress}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="bg-amber-50 p-3.5 rounded-lg border border-amber-200 text-amber-800 text-xs flex items-center">
                          Bu sifariş üçün hələ müştəri təyin edilməyib. Yuxarıdakı menyudan müştəri seçə bilərsiniz.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: CARRIER DETAILS */}
              {activeTab === 'carrier' && (
                <div className="space-y-6 max-w-4xl">
                  {data.driver ? (
                    <>
                      {/* Driver Card */}
                      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                            Təyin Olunmuş Sürücü
                          </h4>
                          <span className="text-xs px-2.5 py-0.5 rounded-full font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Aktiv / Doğrulanmış
                          </span>
                        </div>

                        <div className="flex items-start gap-4">
                          <div className="w-14 h-14 rounded-full bg-slate-200 overflow-hidden shrink-0 border-2 border-white shadow-xs">
                            {data.driver.avatarUrl ? (
                              <img src={data.driver.avatarUrl} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <User className="w-full h-full p-3 text-slate-400" />
                            )}
                          </div>
                          <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                              <span className="text-[11px] text-slate-400 font-medium">Sürücü Adı & ID</span>
                              <p className="text-sm font-bold text-slate-900">
                                {data.driver.firstName} {data.driver.lastName}
                              </p>
                              <span className="text-xs text-blue-600 font-mono font-bold">
                                {data.driver.id}
                              </span>
                            </div>
                            <div>
                              <span className="text-[11px] text-slate-400 font-medium">Telefon Əlaqəsi</span>
                              <p className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                                <Phone className="w-3.5 h-3.5 text-slate-400" />
                                {data.driver.phone}
                              </p>
                              <p className="text-xs text-slate-500">{data.driver.email || 'Email yoxdur'}</p>
                            </div>
                            <div>
                              <span className="text-[11px] text-slate-400 font-medium">Sürücülük Vəsiqəsi</span>
                              <p className="text-sm font-bold text-slate-900">
                                {data.driver.licenseNumber || 'AZE 990142'}
                              </p>
                              <p className="text-xs text-slate-500">
                                Kat: {data.driver.licenseCategories || 'B, C, CE'}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Vehicle & Trailer Details */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
                          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                            <Truck className="w-4 h-4 text-blue-600" />
                            Dartıcı (Tractor)
                          </h4>
                          <div className="space-y-2 text-xs">
                            <div className="flex justify-between py-1 border-b border-slate-100">
                              <span className="text-slate-500">Qeydiyyat Nömrəsi:</span>
                              <span className="font-bold font-mono text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                                {data.tractor?.plateNumber || 'Təyin edilməyib'}
                              </span>
                            </div>
                            <div className="flex justify-between py-1 border-b border-slate-100">
                              <span className="text-slate-500">Marka / Model:</span>
                              <span className="font-semibold text-slate-800">
                                {data.tractor?.brand || 'Volvo'} {data.tractor?.model || 'FH 500'}
                              </span>
                            </div>
                            <div className="flex justify-between py-1">
                              <span className="text-slate-500">Buraxılış İli / Ölkə:</span>
                              <span className="text-slate-700">
                                {data.tractor?.year || 2022} • {data.tractor?.country || 'Azərbaycan'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
                          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                            <Layers className="w-4 h-4 text-indigo-600" />
                            Yarımqoşqu (Trailer)
                          </h4>
                          <div className="space-y-2 text-xs">
                            <div className="flex justify-between py-1 border-b border-slate-100">
                              <span className="text-slate-500">Qeydiyyat Nömrəsi:</span>
                              <span className="font-bold font-mono text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                                {data.trailer?.plateNumber || 'Təyin edilməyib'}
                              </span>
                            </div>
                            <div className="flex justify-between py-1 border-b border-slate-100">
                              <span className="text-slate-500">Növü:</span>
                              <span className="font-semibold text-slate-800">
                                {data.trailer?.trailerType === 'curtain' ? 'Tentli (Curtain)' : data.trailer?.trailerType || 'Tentli'}
                              </span>
                            </div>
                            <div className="flex justify-between py-1">
                              <span className="text-slate-500">Maksimum Yük / Həcm:</span>
                              <span className="text-slate-700">
                                {data.trailer?.maxCargoWeightTons || 24} Ton • {data.trailer?.capacityCbm || 92} m³
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Carrier Company */}
                      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                          <Building2 className="w-4 h-4 text-emerald-600" />
                          Daşıyıcı Şirkət Məlumatları
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                          <div>
                            <span className="text-slate-400">Şirkət Adı:</span>
                            <p className="font-bold text-slate-900 mt-0.5">
                              {data.carrierCompany?.name || 'Fərdi Sahibkar (Sürücü)'}
                            </p>
                          </div>
                          <div>
                            <span className="text-slate-400">VÖEN (Tax ID):</span>
                            <p className="font-mono font-bold text-slate-800 mt-0.5">
                              {data.carrierCompany?.taxId || '1402948121'}
                            </p>
                          </div>
                          <div>
                            <span className="text-slate-400">Əlaqədar Şəxs / Telefon:</span>
                            <p className="font-semibold text-slate-800 mt-0.5">
                              {data.carrierCompany?.contactPerson || `${data.driver.firstName} ${data.driver.lastName}`}
                            </p>
                          </div>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="p-8 text-center bg-white rounded-xl border border-slate-200 text-slate-500 text-xs">
                      Bu sifarişə hələ sürücü təyin edilməyib.
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: FINANCIAL DETAILS & LIVE FORMULA */}
              {activeTab === 'finance' && (
                <div className="space-y-6 max-w-4xl">
                  {/* Live Calculation Formula Banner */}
                  <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white rounded-xl p-5 shadow-md">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-semibold text-blue-300 flex items-center gap-1.5">
                        <Calculator className="w-4 h-4 text-blue-400" />
                        Sifarişin Canlı Maliyyə Balansı və Mənfəət Düsturu
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-blue-500/20 text-blue-200 border border-blue-400/30 font-mono">
                        Mənfəət = Cəmi Satış - Cəmi Alış - Daxili Xərclər
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-800/80">
                      <div>
                        <span className="text-[11px] text-slate-400">Cəmi Satışlar (+)</span>
                        <p className="text-lg font-bold text-blue-400 font-mono">
                          +{data.metrics.totalSales.toLocaleString()} {data.metrics.currency}
                        </p>
                      </div>

                      <div>
                        <span className="text-[11px] text-slate-400">Cəmi Alışlar (-)</span>
                        <p className="text-lg font-bold text-rose-400 font-mono">
                          -{data.metrics.totalPurchases.toLocaleString()} {data.metrics.currency}
                        </p>
                      </div>

                      <div>
                        <span className="text-[11px] text-slate-400">Daxili Xərclər (-)</span>
                        <p className="text-lg font-bold text-amber-400 font-mono">
                          -{data.metrics.totalOrderExpenses.toLocaleString()} {data.metrics.currency}
                        </p>
                      </div>

                      <div className="bg-white/5 p-2 rounded-lg border border-white/10">
                        <span className="text-[11px] text-slate-300 font-semibold">Xalis Mənfəət (=)</span>
                        <p
                          className={`text-lg font-extrabold font-mono ${
                            data.metrics.profit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {data.metrics.profit >= 0 ? '+' : ''}
                          {data.metrics.profit.toLocaleString()} {data.metrics.currency}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Section A: Sales Lines */}
                  <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                          <DollarSign className="w-4 h-4 text-blue-600" />
                          Satış Xətləri (Customer Sales Lines)
                        </h4>
                        <p className="text-[11px] text-slate-500">Müştəriyə kəsiləcək satış invoysu üçün əsas və əlavə ödənişlər</p>
                      </div>
                      <button
                        onClick={() => {
                          setFinType('SALES_EXTRA');
                          setFinModalOpen(true);
                        }}
                        className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 px-2.5 py-1.5 rounded-lg border border-blue-200 transition cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Satış Xətti Əlavə Et
                      </button>
                    </div>

                    <div className="divide-y divide-slate-100 text-xs">
                      {data.financialLines.filter((l: any) => l.lineType.startsWith('SALES_')).length === 0 ? (
                        <p className="py-3 text-slate-400 text-center">Satış xətti daxil edilməyib.</p>
                      ) : (
                        data.financialLines
                          .filter((l: any) => l.lineType.startsWith('SALES_'))
                          .map((line: any) => (
                            <div key={line.id} className="py-2.5 flex items-center justify-between">
                              <div>
                                <span className="font-semibold text-slate-900">{line.description}</span>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-mono">
                                    {line.lineType}
                                  </span>
                                  {line.invoiceId ? (
                                    <span className="text-[10px] text-emerald-600 flex items-center gap-1 font-medium">
                                      <FileCheck className="w-3 h-3" /> İnvoyda sənədləşdirilib ({line.invoiceId})
                                    </span>
                                  ) : (
                                    <span className="text-[10px] text-amber-600">Sənədləşmə gözləyir</span>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="font-bold font-mono text-blue-600 text-sm">
                                  +{line.amount.toLocaleString()} {line.currency}
                                </span>
                                <button
                                  onClick={() => handleDeleteFinancialLine(line.id)}
                                  className="text-slate-400 hover:text-rose-600 p-1 rounded transition cursor-pointer"
                                  title="Sil"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))
                      )}
                    </div>
                  </div>

                  {/* Section B: Purchase Lines */}
                  <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                          <DollarSign className="w-4 h-4 text-rose-600" />
                          Alış Xətləri (Carrier Purchase Lines)
                        </h4>
                        <p className="text-[11px] text-slate-500">Daşıyıcıya və ya podratçıya ödəniləcək nəqliyyat və demurrage xərcləri</p>
                      </div>
                      <button
                        onClick={() => {
                          setFinType('PURCHASE_EXTRA');
                          setFinModalOpen(true);
                        }}
                        className="flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 px-2.5 py-1.5 rounded-lg border border-rose-200 transition cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Alış Xətti Əlavə Et
                      </button>
                    </div>

                    <div className="divide-y divide-slate-100 text-xs">
                      {data.financialLines.filter((l: any) => l.lineType.startsWith('PURCHASE_')).length === 0 ? (
                        <p className="py-3 text-slate-400 text-center">Alış xətti daxil edilməyib.</p>
                      ) : (
                        data.financialLines
                          .filter((l: any) => l.lineType.startsWith('PURCHASE_'))
                          .map((line: any) => (
                            <div key={line.id} className="py-2.5 flex items-center justify-between">
                              <div>
                                <span className="font-semibold text-slate-900">{line.description}</span>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 font-mono">
                                    {line.lineType}
                                  </span>
                                  {line.invoiceId ? (
                                    <span className="text-[10px] text-emerald-600 flex items-center gap-1 font-medium">
                                      <FileCheck className="w-3 h-3" /> İnvoyda sənədləşdirilib ({line.invoiceId})
                                    </span>
                                  ) : (
                                    <span className="text-[10px] text-amber-600">Sənədləşmə gözləyir</span>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="font-bold font-mono text-rose-600 text-sm">
                                  -{line.amount.toLocaleString()} {line.currency}
                                </span>
                                <button
                                  onClick={() => handleDeleteFinancialLine(line.id)}
                                  className="text-slate-400 hover:text-rose-600 p-1 rounded transition cursor-pointer"
                                  title="Sil"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))
                      )}
                    </div>
                  </div>

                  {/* Section C: Internal Non-Invoiced Expenses */}
                  <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                          <Percent className="w-4 h-4 text-amber-600" />
                          Daxili Sifariş Xərcləri (İnvoyssuz Əməliyyat Xərcləri)
                        </h4>
                        <p className="text-[11px] text-slate-500">Mənfəəti birbaşa azaldan vergi tutulmaları, bank komissiyaları və daxili düzəlişlər</p>
                      </div>
                      <button
                        onClick={() => setExpModalOpen(true)}
                        className="flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-800 bg-amber-50 px-2.5 py-1.5 rounded-lg border border-amber-200 transition cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Daxili Xərc Əlavə Et
                      </button>
                    </div>

                    <div className="divide-y divide-slate-100 text-xs">
                      {data.internalExpenses.length === 0 ? (
                        <p className="py-3 text-slate-400 text-center">Daxili xərc qeydə alınmayıb.</p>
                      ) : (
                        data.internalExpenses.map((exp: any) => (
                          <div key={exp.id} className="py-2.5 flex items-center justify-between">
                            <div>
                              <span className="font-semibold text-slate-900">{exp.description}</span>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 font-mono">
                                  {exp.expenseType}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="font-bold font-mono text-amber-700 text-sm">
                                -{exp.amount.toLocaleString()} {exp.currency}
                              </span>
                              <button
                                onClick={() => handleDeleteExpense(exp.id)}
                                className="text-slate-400 hover:text-rose-600 p-1 rounded transition cursor-pointer"
                                title="Sil"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: DOCUMENTS */}
              {activeTab === 'documents' && (
                <div className="space-y-6 max-w-4xl">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Sifariş Sənədləri və Fayllar</h4>
                      <p className="text-xs text-slate-500">CMR, Təhvil-təslim aktları, Gömrük bəyannamələri və İnvoyslar</p>
                    </div>
                    <button
                      onClick={() => setDocModalOpen(true)}
                      className="flex items-center gap-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded-lg shadow-xs transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Yeni Sənəd Əlavə Et
                    </button>
                  </div>

                  {data.documents.length === 0 ? (
                    <div className="p-12 text-center bg-white rounded-xl border border-slate-200">
                      <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                      <p className="text-xs text-slate-500">Bu sifariş üçün hələ sənəd yüklənməyib.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {data.documents.map((doc: any) => (
                        <div
                          key={doc.id}
                          className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs flex items-center justify-between"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                              <FileText className="w-5 h-5" />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-900">{doc.name}</p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 font-semibold uppercase">
                                  {doc.docType}
                                </span>
                                <span className="text-[10px] text-slate-400">PDF • Doğrulanıb</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1">
                            <a
                              href={doc.fileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="p-2 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition"
                              title="Bax"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                            <a
                              href={doc.fileUrl}
                              download
                              className="p-2 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition"
                              title="Yüklə"
                            >
                              <Download className="w-4 h-4" />
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-white flex items-center justify-between">
          <span className="text-xs text-slate-400">
            Sifariş ID: <span className="font-mono text-slate-600">{orderId}</span>
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
          >
            Bağla
          </button>
        </div>
      </div>

      {/* SUB-MODAL 1: ADD FINANCIAL LINE */}
      {finModalOpen && (
        <div className="fixed inset-0 z-60 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-md w-full p-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-bold text-slate-900">Maliyyə Xətti Əlavə Et</h4>
              <button onClick={() => setFinModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddFinancialLine} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Xətt Növü</label>
                <select
                  value={finType}
                  onChange={(e) => setFinType(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-lg p-2 font-medium"
                >
                  <option value="SALES_BASE">Satış: Əsas Nəqliyyat Haqqı (SALES_BASE)</option>
                  <option value="SALES_EXTRA">Satış: Demurrage / Boşdayanma (SALES_EXTRA)</option>
                  <option value="SALES_EXTRA">Satış: Əlavə Xidmət (SALES_EXTRA)</option>
                  <option value="PURCHASE_BASE">Alış: Daşıyıcı Əsas Qiymət (PURCHASE_BASE)</option>
                  <option value="PURCHASE_EXTRA">Alış: Daşıyıcı Demurrage (PURCHASE_EXTRA)</option>
                  <option value="PURCHASE_EXTRA">Alış: Digər Təchizatçı Xərci (PURCHASE_EXTRA)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Açıqlama</label>
                <input
                  type="text"
                  required
                  placeholder="Məsələn: Gömrükdə 2 gün boşdayanma cəriməsi"
                  value={finDesc}
                  onChange={(e) => setFinDesc(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-lg p-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Məbləğ</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="200"
                    value={finAmount}
                    onChange={(e) => setFinAmount(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Valyuta</label>
                  <select
                    value={finCurrency}
                    onChange={(e) => setFinCurrency(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2"
                  >
                    <option value="EUR">EUR</option>
                    <option value="USD">USD</option>
                    <option value="AZN">AZN</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFinModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Ləğv et
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs"
                >
                  Yadda saxla
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SUB-MODAL 2: ADD INTERNAL EXPENSE */}
      {expModalOpen && (
        <div className="fixed inset-0 z-60 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-md w-full p-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-bold text-slate-900">Daxili Sifariş Xərci Əlavə Et</h4>
              <button onClick={() => setExpModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddExpense} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Xərc Növü</label>
                <select
                  value={expType}
                  onChange={(e) => setExpType(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-lg p-2 font-medium"
                >
                  <option value="TAX_WITHHOLDING">Vergi Tutulması (14% / Ödəmə Mənbəyində)</option>
                  <option value="ESTIMATED_BANK_FEE">Bank Komissiyası & Transfer Rüsumu</option>
                  <option value="INTERNAL_ADJUSTMENT">Daxili Korreksiya & Əməliyyat Xərci</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Açıqlama</label>
                <input
                  type="text"
                  required
                  placeholder="Məsələn: Beynəlxalq SWIFT komissiyası"
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-lg p-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Məbləğ</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="35"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Valyuta</label>
                  <select
                    value={expCurrency}
                    onChange={(e) => setExpCurrency(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2"
                  >
                    <option value="EUR">EUR</option>
                    <option value="USD">USD</option>
                    <option value="AZN">AZN</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setExpModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Ləğv et
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-xs"
                >
                  Xərci Qeyd Et
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SUB-MODAL 3: ADD ORDER DOCUMENT */}
      {docModalOpen && (
        <div className="fixed inset-0 z-60 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-md w-full p-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-bold text-slate-900">Yeni Sənəd Əlavə Et</h4>
              <button onClick={() => setDocModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddDocument} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Sənəd Növü</label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-lg p-2 font-medium"
                >
                  <option value="CMR">CMR Beynəlxalq Nəqliyyat Qaiməsi</option>
                  <option value="INVOICE">Hesab-faktura / Invoys</option>
                  <option value="DELIVERY_ACT">Təhvil-təslim Aktı</option>
                  <option value="CUSTOMS">Gömrük Bəyannaməsi</option>
                  <option value="OTHER">Digər Müşayiət Sənədi</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Sənədin Adı</label>
                <input
                  type="text"
                  required
                  placeholder="Məsələn: CMR_Sifaris_2026_072.pdf"
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-lg p-2"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Fayl URL (Könüllü)</label>
                <input
                  type="url"
                  placeholder="https://storage.azlogistics.com/..."
                  value={docFileUrl}
                  onChange={(e) => setDocFileUrl(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-lg p-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDocModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Ləğv et
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs"
                >
                  Sənədi Əlavə Et
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
