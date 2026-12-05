/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Building2,
  Plus,
  Search,
  Filter,
  Phone,
  Mail,
  MapPin,
  Edit,
  Eye,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Layers,
  DollarSign,
  Briefcase,
  X,
} from 'lucide-react';
import { useTranslation } from '../../../i18n/LanguageContext';
import { CustomerDetailsModal } from './CustomerDetailsModal';

export interface AdminCustomer {
  id: string;
  name: string;
  taxId: string;
  country: string;
  city: string;
  billingAddress?: string;
  contactPerson?: string;
  contactPhone: string;
  email?: string;
  status: string;
  paymentTermsDays: number;
  notes?: string;
  createdAt: string;
  ordersCount: number;
  activeOrdersCount: number;
  totalSalesAmount: number;
}

export const CustomersManagementView: React.FC = () => {
  const { language } = useTranslation();
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<AdminCustomer | null>(null);
  const [formName, setFormName] = useState('');
  const [formTaxId, setFormTaxId] = useState('');
  const [formCountry, setFormCountry] = useState('Azərbaycan');
  const [formCity, setFormCity] = useState('Bakı');
  const [formAddress, setFormAddress] = useState('');
  const [formContactPerson, setFormContactPerson] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formStatus, setFormStatus] = useState('ACTIVE');
  const [formTerms, setFormTerms] = useState('30');
  const [formNotes, setFormNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Details Modal
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/customers');
      if (res.ok) {
        const data = await res.json();
        setCustomers(data);
      }
    } catch (err) {
      console.error('Failed to fetch customers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const openCreateModal = () => {
    setEditingCustomer(null);
    setFormName('');
    setFormTaxId('');
    setFormCountry('Azərbaycan');
    setFormCity('Bakı');
    setFormAddress('');
    setFormContactPerson('');
    setFormPhone('');
    setFormEmail('');
    setFormStatus('ACTIVE');
    setFormTerms('30');
    setFormNotes('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (c: AdminCustomer) => {
    setEditingCustomer(c);
    setFormName(c.name);
    setFormTaxId(c.taxId);
    setFormCountry(c.country || 'Azərbaycan');
    setFormCity(c.city || 'Bakı');
    setFormAddress(c.billingAddress || '');
    setFormContactPerson(c.contactPerson || '');
    setFormPhone(c.contactPhone);
    setFormEmail(c.email || '');
    setFormStatus(c.status || 'ACTIVE');
    setFormTerms(String(c.paymentTermsDays || 30));
    setFormNotes(c.notes || '');
    setFormError('');
    setModalOpen(true);
  };

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!formName.trim() || !formTaxId.trim() || !formPhone.trim()) {
      setFormError('Şirkət adı, VÖEN və əlaqə telefonu məcburidir');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        name: formName.trim(),
        taxId: formTaxId.trim(),
        country: formCountry,
        city: formCity,
        billingAddress: formAddress.trim(),
        contactPerson: formContactPerson.trim(),
        contactPhone: formPhone.trim(),
        email: formEmail.trim() || null,
        status: formStatus,
        paymentTermsDays: parseInt(formTerms) || 30,
        notes: formNotes.trim() || null,
      };

      const url = editingCustomer
        ? `/api/admin/customers/${editingCustomer.id}`
        : '/api/admin/customers';
      const method = editingCustomer ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error || 'Xəta baş verdi');
        return;
      }

      setModalOpen(false);
      fetchCustomers();
    } catch (err: any) {
      setFormError(err.message || 'Serverlə əlaqə xətası');
    } finally {
      setSubmitting(false);
    }
  };

  // Filtering
  const filteredCustomers = customers.filter((c) => {
    if (statusFilter !== 'ALL' && c.status !== statusFilter) {
      return false;
    }

    if (countryFilter !== 'ALL' && c.country !== countryFilter) {
      return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = c.name?.toLowerCase().includes(q);
      const matchTax = c.taxId?.toLowerCase().includes(q);
      const matchCity = c.city?.toLowerCase().includes(q);
      const matchPerson = c.contactPerson?.toLowerCase().includes(q);
      const matchPhone = c.contactPhone?.toLowerCase().includes(q);
      if (!matchName && !matchTax && !matchCity && !matchPerson && !matchPhone) return false;
    }

    return true;
  });

  // Cumulative Metrics
  const totalCustomersCount = customers.length;
  const activeCustomersCount = customers.filter((c) => c.status === 'ACTIVE').length;
  const totalOrdersCount = customers.reduce((sum, c) => sum + (c.ordersCount || 0), 0);
  const totalSalesSum = customers.reduce((sum, c) => sum + (c.totalSalesAmount || 0), 0);

  return (
    <div className="space-y-5">
      {/* Top Cumulative Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Cəmi Müştərilər
          </span>
          <p className="text-xl font-extrabold text-slate-900 font-mono mt-0.5">
            {totalCustomersCount} şirkət
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Aktiv Müştərilər
          </span>
          <p className="text-xl font-extrabold text-emerald-600 font-mono mt-0.5">
            {activeCustomersCount} aktiv
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Bağlı Sifarişlər
          </span>
          <p className="text-xl font-extrabold text-blue-600 font-mono mt-0.5">
            {totalOrdersCount} sifariş
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Cəmi Satış Həcmi
          </span>
          <p className="text-xl font-extrabold text-indigo-600 font-mono mt-0.5">
            +{totalSalesSum.toLocaleString()} EUR
          </p>
        </div>
      </div>

      {/* Action Bar & Filter */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Şirkət adı, VÖEN və ya şəhər..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
          />
        </div>

        {/* Filters & Add Customer Button */}
        <div className="flex items-center gap-2.5 w-full md:w-auto justify-between md:justify-end">
          <select
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-slate-700 font-medium"
          >
            <option value="ALL">Bütün Ölkələr</option>
            <option value="Azərbaycan">Azərbaycan</option>
            <option value="Gürcüstan">Gürcüstan</option>
            <option value="Türkiyə">Türkiyə</option>
            <option value="Qazaxıstan">Qazaxıstan</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-slate-700 font-medium"
          >
            <option value="ALL">Bütün Statuslar</option>
            <option value="ACTIVE">Aktiv</option>
            <option value="INACTIVE">Deaktiv</option>
          </select>

          <button
            onClick={openCreateModal}
            className="flex items-center gap-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg shadow-xs transition cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            Yeni Müştəri Əlavə Et
          </button>
        </div>
      </div>

      {/* Customers Data Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">Müştəri bazası yüklənir...</div>
        ) : filteredCustomers.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            Seçilmiş filtr üzrə müştəri tapılmadı.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Müştəri ID & Şirkət Adı</th>
                  <th className="py-3 px-4">VÖEN (Tax ID)</th>
                  <th className="py-3 px-4">Yerləşmə</th>
                  <th className="py-3 px-4">Əlaqədar Şəxs & Telefon</th>
                  <th className="py-3 px-4 text-center">Sifarişlər</th>
                  <th className="py-3 px-4 text-right">Satış Həcmi</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Fəaliyyət</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {filteredCustomers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs shrink-0">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="font-bold text-slate-900 block">{c.name}</span>
                          <span className="text-[10px] text-slate-400 font-mono font-semibold">
                            {c.id}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4 font-mono font-bold text-slate-800">{c.taxId}</td>

                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-900">{c.city}</span>
                      <span className="text-[11px] text-slate-400 block">{c.country}</span>
                    </td>

                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-900 block">
                        {c.contactPerson || 'Təyin edilməyib'}
                      </span>
                      <span className="text-[11px] text-slate-500 font-mono">
                        {c.contactPhone}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold text-xs">
                        <Layers className="w-3 h-3" />
                        {c.ordersCount || 0}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right font-mono font-bold text-blue-600">
                      +{(c.totalSalesAmount || 0).toLocaleString()} EUR
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          c.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {c.status === 'ACTIVE' ? 'Aktiv' : 'Deaktiv'}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setSelectedCustomerId(c.id)}
                          className="flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 rounded-lg border border-blue-200 transition cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Profil
                        </button>

                        <button
                          onClick={() => openEditModal(c)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                          title="Düzəliş et"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE / EDIT CUSTOMER MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-lg w-full p-6 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-900">
                {editingCustomer ? 'Müştəri Məlumatlarına Düzəliş Et' : 'Yeni Müştəri Əlavə Et'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveCustomer} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Şirkətin Rəsmi Adı <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Məsələn: SOCAR Polymer MMC"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    VÖEN (Tax ID) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="1402391001"
                    value={formTaxId}
                    onChange={(e) => setFormTaxId(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 font-medium"
                  >
                    <option value="ACTIVE">Aktiv (Sifariş qəbul edə bilər)</option>
                    <option value="INACTIVE">Deaktiv</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Ölkə</label>
                  <input
                    type="text"
                    required
                    value={formCountry}
                    onChange={(e) => setFormCountry(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Şəhər</label>
                  <input
                    type="text"
                    required
                    value={formCity}
                    onChange={(e) => setFormCity(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Hüquqi / Faktiki Ünvan</label>
                <input
                  type="text"
                  placeholder="Bakı şəhəri, Heydər Əliyev pr. 92"
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Məsul Əlaqədar Şəxs</label>
                  <input
                    type="text"
                    placeholder="Ad və soyad, vəzifə"
                    value={formContactPerson}
                    onChange={(e) => setFormContactPerson(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Əlaqə Telefonu <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="+994 12 525 88 00"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Elektron Poçt</label>
                  <input
                    type="email"
                    placeholder="logistics@company.az"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Ödəniş Müddəti (Gün)
                  </label>
                  <input
                    type="number"
                    value={formTerms}
                    onChange={(e) => setFormTerms(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Daxili Qeydlər</label>
                <textarea
                  rows={2}
                  placeholder="Müştəri haqqında xüsusi kommersiya şərtləri"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Ləğv et
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs"
                >
                  {submitting ? 'Saxlanılır...' : editingCustomer ? 'Yadda Saxla' : 'Müştərini Yarat'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CUSTOMER PROFILE DETAILS MODAL */}
      {selectedCustomerId && (
        <CustomerDetailsModal
          customerId={selectedCustomerId}
          isOpen={Boolean(selectedCustomerId)}
          onClose={() => setSelectedCustomerId(null)}
          onCustomerUpdated={fetchCustomers}
        />
      )}
    </div>
  );
};
