/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Inbox,
  UserCheck,
  FileEdit,
  MessageSquare,
  Package,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  RefreshCw,
  Search,
  Filter,
  Truck,
  FileText,
  MapPin,
  Calendar,
  Phone,
  Mail,
  ShieldAlert,
} from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';

export type RequestCategory = 'registrations' | 'dataChanges' | 'messages' | 'loadInquiries';

export const RequestsInboxView: React.FC = () => {
  const { language } = useTranslation();
  const [activeCategory, setActiveCategory] = useState<RequestCategory>('registrations');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Data from backend
  const [data, setData] = useState<{
    registrations: any[];
    dataChanges: any[];
    messages: any[];
    loadInquiries: any[];
    counts: {
      registrations: number;
      dataChanges: number;
      messages: number;
      loadInquiries: number;
      totalPending: number;
    };
  }>({
    registrations: [],
    dataChanges: [],
    messages: [],
    loadInquiries: [],
    counts: {
      registrations: 0,
      dataChanges: 0,
      messages: 0,
      loadInquiries: 0,
      totalPending: 0,
    },
  });

  // Selected item for inspection modal
  const [selectedItem, setSelectedItem] = useState<{
    type: RequestCategory;
    item: any;
  } | null>(null);

  // Reject modal state
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectNote, setRejectNote] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editDetails, setEditDetails] = useState<Record<string, any>>({});
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const fetchOverview = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/requests/overview');
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error('Failed to fetch requests overview:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  const handleApprove = async (id: string, type: RequestCategory) => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/requests/${id}/approve`, { method: 'POST' });
      if (res.ok) {
        await fetchOverview();
        setSelectedItem(null);
      }
    } catch (err) {
      console.error('Error approving request:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const openItem = (type: RequestCategory, item: any) => {
    setSelectedItem({ type, item });
    setEditMode(false);
    setSaveMessage(null);
    if (type === 'registrations' && item.detailsJson) {
      try {
        setEditDetails(JSON.parse(item.detailsJson));
      } catch {
        setEditDetails({});
      }
    } else {
      setEditDetails({});
    }
  };

  const saveEditedDetails = async () => {
    if (!selectedItem) return;
    setActionLoading(true);
    setSaveMessage(null);
    try {
      const res = await fetch(`/api/admin/requests/${selectedItem.item.id}/details`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ details: editDetails, performedBy: 'Admin' }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Yadda saxlanılmadı');
      await fetchOverview();
      setSelectedItem({
        ...selectedItem,
        item: {
          ...selectedItem.item,
          detailsJson: JSON.stringify(json.details || editDetails),
          driverName: json.driverName || selectedItem.item.driverName,
        },
      });
      setEditMode(false);
      setSaveMessage('Sürücü məlumatları yeniləndi.');
    } catch (err: any) {
      setSaveMessage(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selectedItem) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/requests/${selectedItem.item.id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: rejectNote || 'Sənəd tələblərə cavab vermir.' }),
      });
      if (res.ok) {
        await fetchOverview();
        setRejectModalOpen(false);
        setRejectNote('');
        setSelectedItem(null);
      }
    } catch (err) {
      console.error('Error rejecting request:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleResolveMessage = async (id: string) => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/messages/${id}/resolve`, { method: 'POST' });
      if (res.ok) {
        await fetchOverview();
        setSelectedItem(null);
      }
    } catch (err) {
      console.error('Error resolving message:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleAcceptInquiry = async (id: string) => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/inquiries/${id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'replied' }),
      });
      if (res.ok) {
        await fetchOverview();
        setSelectedItem(null);
      }
    } catch (err) {
      console.error('Error updating inquiry:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const labels = {
    az: {
      pageTitle: 'Tələblər Qutusu',
      pageDesc: 'Sürücülərdən və daşıyıcılardan daxil olan müraciətlər, dəyişikliklər və mesajlar',
      catRegistrations: 'Qeydiyyat tələbləri',
      catDataChanges: 'Məlumat dəyişikliyi',
      catMessages: 'Sürücü mesajları',
      catLoadInquiries: 'Yük tələbləri',
      filterAll: 'Hamısı',
      filterPending: 'Gözləyən',
      filterApproved: 'Təsdiqlənmiş',
      filterRejected: 'Rədd edilmiş',
      searchPlaceholder: 'Sürücü adı, nömrə və ya sənəd üzrə axtarış...',
      refresh: 'Yenilə',
      empty: 'Bu kateqoriyada müraciət tapılmadı.',
      statusPending: 'Gözləyir',
      statusApproved: 'Təsdiqləndi',
      statusRejected: 'Rədd edildi',
      statusSent: 'Yeni mesaj',
      statusResolved: 'Cavablandı',
      btnInspect: 'Baxış',
      btnApprove: 'Təsdiq et',
      btnReject: 'Rədd et',
      btnResolve: 'Həll edildi kimi qeyd et',
      btnAcceptInquiry: 'Təklifi qəbul et',
      rejectPromptTitle: 'Müraciətin rədd edilməsi',
      rejectPromptDesc: 'Zəhmət olmasa sürücüyə göndəriləcək imtina səbəbini qeyd edin:',
      rejectReasonPlaceholder: 'Məsələn: Texniki pasportun surəti oxunmur və ya etibarlılıq müddəti bitib.',
      btnConfirmReject: 'İmtinanı təsdiqlə',
      btnCancel: 'İmtina',
    },
    ru: {
      pageTitle: 'Входящие Запросы',
      pageDesc: 'Заявки, изменения данных и сообщения от водителей и перевозчиков',
      catRegistrations: 'Заявки на регистрацию',
      catDataChanges: 'Изменение данных',
      catMessages: 'Сообщения водителей',
      catLoadInquiries: 'Запросы на груз',
      filterAll: 'Все',
      filterPending: 'Ожидающие',
      filterApproved: 'Одобренные',
      filterRejected: 'Отклоненные',
      searchPlaceholder: 'Поиск по имени водителя, номеру или документу...',
      refresh: 'Обновить',
      empty: 'Запросов в этой категории не найдено.',
      statusPending: 'Ожидает',
      statusApproved: 'Одобрено',
      statusRejected: 'Отклонено',
      statusSent: 'Новое сообщение',
      statusResolved: 'Решено',
      btnInspect: 'Просмотр',
      btnApprove: 'Одобрить',
      btnReject: 'Отклонить',
      btnResolve: 'Отметить решенным',
      btnAcceptInquiry: 'Принять ставку',
      rejectPromptTitle: 'Отклонение запроса',
      rejectPromptDesc: 'Пожалуйста, укажите причину отказа для водителя:',
      rejectReasonPlaceholder: 'Например: Скан техпаспорта не читается или просрочен.',
      btnConfirmReject: 'Подтвердить отказ',
      btnCancel: 'Отмена',
    },
    en: {
      pageTitle: 'Requests Inbox',
      pageDesc: 'Incoming registrations, data updates, and communications from drivers and carriers',
      catRegistrations: 'Registration Requests',
      catDataChanges: 'Data Changes',
      catMessages: 'Driver Messages',
      catLoadInquiries: 'Load Requests',
      filterAll: 'All',
      filterPending: 'Pending',
      filterApproved: 'Approved',
      filterRejected: 'Rejected',
      searchPlaceholder: 'Search by driver name, plate, or reference...',
      refresh: 'Refresh',
      empty: 'No requests found in this category.',
      statusPending: 'Pending',
      statusApproved: 'Approved',
      statusRejected: 'Rejected',
      statusSent: 'New Message',
      statusResolved: 'Resolved',
      btnInspect: 'Inspect',
      btnApprove: 'Approve',
      btnReject: 'Reject',
      btnResolve: 'Mark as Resolved',
      btnAcceptInquiry: 'Accept Quote',
      rejectPromptTitle: 'Reject Request',
      rejectPromptDesc: 'Please provide a reason to inform the driver:',
      rejectReasonPlaceholder: 'e.g. Technical passport scan is unreadable or expired.',
      btnConfirmReject: 'Confirm Rejection',
      btnCancel: 'Cancel',
    },
  }[language];

  // Filter items
  const getActiveItems = () => {
    let list: any[] = [];
    if (activeCategory === 'registrations') list = data.registrations || [];
    else if (activeCategory === 'dataChanges') list = data.dataChanges || [];
    else if (activeCategory === 'messages') list = data.messages || [];
    else if (activeCategory === 'loadInquiries') list = data.loadInquiries || [];

    return list.filter((item) => {
      // Status filter
      if (statusFilter !== 'all') {
        if (activeCategory === 'messages') {
          if (statusFilter === 'pending' && item.status !== 'sent') return false;
          if (statusFilter === 'approved' && item.status !== 'resolved') return false;
        } else if (activeCategory === 'loadInquiries') {
          if (statusFilter === 'pending' && item.status !== 'submitted') return false;
          if (statusFilter === 'approved' && item.status !== 'replied') return false;
        } else {
          if (item.status !== statusFilter) return false;
        }
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const str = JSON.stringify(item).toLowerCase();
        return str.includes(q);
      }

      return true;
    });
  };

  const items = getActiveItems();

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Inbox className="w-6 h-6 text-blue-600" />
            {labels.pageTitle}
            {data.counts.totalPending > 0 && (
              <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-amber-500/15 text-amber-700 border border-amber-300">
                {data.counts.totalPending} yeni
              </span>
            )}
          </h1>
          <p className="text-xs text-slate-500 mt-1">{labels.pageDesc}</p>
        </div>

        <button
          onClick={fetchOverview}
          disabled={loading}
          className="self-start sm:self-auto flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg shadow-xs hover:bg-slate-50 transition cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
          <span>{labels.refresh}</span>
        </button>
      </div>

      {/* Primary Category Selector Tabs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          {
            id: 'registrations' as RequestCategory,
            label: labels.catRegistrations,
            icon: UserCheck,
            count: data.counts.registrations,
            color: 'blue',
          },
          {
            id: 'dataChanges' as RequestCategory,
            label: labels.catDataChanges,
            icon: FileEdit,
            count: data.counts.dataChanges,
            color: 'amber',
          },
          {
            id: 'messages' as RequestCategory,
            label: labels.catMessages,
            icon: MessageSquare,
            count: data.counts.messages,
            color: 'purple',
          },
          {
            id: 'loadInquiries' as RequestCategory,
            label: labels.catLoadInquiries,
            icon: Package,
            count: data.counts.loadInquiries,
            color: 'emerald',
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeCategory === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveCategory(tab.id)}
              className={`p-4 rounded-xl border text-left transition flex flex-col justify-between cursor-pointer ${
                isActive
                  ? 'bg-blue-50/50 border-blue-500/80 shadow-xs ring-1 ring-blue-500/30'
                  : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                {tab.count > 0 ? (
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                    {tab.count}
                  </span>
                ) : (
                  <span className="text-xs text-slate-400 font-medium">0</span>
                )}
              </div>
              <div className="font-semibold text-sm text-slate-900">{tab.label}</div>
            </button>
          );
        })}
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`text-xs px-3 py-1.5 rounded-lg font-medium transition cursor-pointer shrink-0 ${
                statusFilter === st
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {st === 'all' && labels.filterAll}
              {st === 'pending' && labels.filterPending}
              {st === 'approved' && labels.filterApproved}
              {st === 'rejected' && labels.filterRejected}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={labels.searchPlaceholder}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
          />
        </div>
      </div>

      {/* Requests Content List */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
            Yüklənir...
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center">
            <Inbox className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <div className="text-sm font-medium text-slate-600">{labels.empty}</div>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {items.map((item) => {
              const isPending =
                item.status === 'pending' || item.status === 'sent' || item.status === 'submitted';
              const isApproved =
                item.status === 'approved' || item.status === 'resolved' || item.status === 'replied';
              const isRejected = item.status === 'rejected';

              return (
                <div
                  key={item.id}
                  className="p-4 hover:bg-slate-50/70 transition flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                        {item.id}
                      </span>

                      {/* Status Badge */}
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                          isPending
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : isApproved
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-red-50 text-red-700 border border-red-200'
                        }`}
                      >
                        {isPending && <Clock className="w-3 h-3" />}
                        {isApproved && <CheckCircle2 className="w-3 h-3" />}
                        {isRejected && <XCircle className="w-3 h-3" />}
                        {item.status === 'pending' && labels.statusPending}
                        {item.status === 'approved' && labels.statusApproved}
                        {item.status === 'rejected' && labels.statusRejected}
                        {item.status === 'sent' && labels.statusSent}
                        {item.status === 'resolved' && labels.statusResolved}
                        {item.status === 'submitted' && labels.statusPending}
                        {item.status === 'replied' && labels.statusApproved}
                      </span>

                      <span className="text-xs text-slate-400">
                        {item.submittedAt || item.createdAt}
                      </span>
                    </div>

                    {/* Category-Specific Title & Summary */}
                    {activeCategory === 'registrations' && (
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          {item.driverName} — {item.fieldTitle}
                        </div>
                        <div className="text-xs text-slate-600 flex items-center gap-3 mt-1">
                          <span className="flex items-center gap-1">
                            <FileText className="w-3.5 h-3.5 text-slate-400" />
                            {item.newDocumentName}
                          </span>
                        </div>
                      </div>
                    )}

                    {activeCategory === 'dataChanges' && (
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          {item.driverName} — {item.fieldTitle}
                        </div>
                        <div className="text-xs text-slate-600 mt-1 flex flex-wrap gap-2 items-center">
                          <span className="line-through text-slate-400">{item.oldValue}</span>
                          <span className="font-semibold text-blue-700">➔ {item.newValue}</span>
                          {item.newDocumentName && (
                            <span className="text-slate-400">({item.newDocumentName})</span>
                          )}
                        </div>
                      </div>
                    )}

                    {activeCategory === 'messages' && (
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          {item.driverName}{' '}
                          <span className="text-xs font-normal text-slate-500">
                            ({item.type === 'contact_admin' ? 'Əlaqə müraciəti' : 'Təcili bildiriş'})
                          </span>
                        </div>
                        <div className="text-xs text-slate-700 mt-1 bg-slate-50 p-2 rounded-lg border border-slate-100 max-w-2xl">
                          "{item.message}"
                        </div>
                        {item.locationAddress && (
                          <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-1">
                            <MapPin className="w-3 h-3 text-red-500" />
                            {item.locationAddress}
                          </div>
                        )}
                      </div>
                    )}

                    {activeCategory === 'loadInquiries' && (
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          {item.driverName} — Yük Kodu: {item.loadRef}
                        </div>
                        <div className="text-xs text-slate-600 mt-1 flex items-center gap-3">
                          <span className="font-semibold text-emerald-700">
                            Təklif edilən qiymət: {item.requestedPrice} {item.currency}
                          </span>
                          {item.message && (
                            <span className="text-slate-500">"{item.message}"</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => openItem(activeCategory, item)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-500" />
                      {labels.btnInspect}
                    </button>

                    {isPending && (
                      <>
                        {activeCategory === 'messages' ? (
                          <button
                            onClick={() => handleResolveMessage(item.id)}
                            disabled={actionLoading}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {labels.btnResolve}
                          </button>
                        ) : activeCategory === 'loadInquiries' ? (
                          <button
                            onClick={() => handleAcceptInquiry(item.id)}
                            disabled={actionLoading}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs transition flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {labels.btnAcceptInquiry}
                          </button>
                        ) : (
                          <>
                            <button
                              onClick={() => handleApprove(item.id, activeCategory)}
                              disabled={actionLoading}
                              className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs transition flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {labels.btnApprove}
                            </button>
                            <button
                              onClick={() => {
                                openItem(activeCategory, item);
                                setRejectModalOpen(true);
                              }}
                              disabled={actionLoading}
                              className="px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition flex items-center gap-1 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              {labels.btnReject}
                            </button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Detail Inspection Modal */}
      {selectedItem && !rejectModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-2xl p-6 relative max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                  {selectedItem.item.id}
                </span>
                <h3 className="font-bold text-base text-slate-900">
                  {selectedItem.item.driverName}
                </h3>
              </div>
              <button
                onClick={() => setSelectedItem(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="py-4 space-y-4">
              {/* Category-Specific Detailed Views */}
              {selectedItem.type === 'registrations' && (
                <div className="space-y-4">
                  <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-100 text-xs text-blue-900 flex items-center justify-between gap-3">
                    <span>
                      <span className="font-bold">Yeni Sürücü Qeydiyyatı Tələbi:</span> Sürücünün
                      şəxsi məlumatları, sürücülük vəsiqəsi və nəqliyyat vasitəsi qeydiyyatı aşağıda
                      təqdim edilmişdir.
                    </span>
                    <button
                      onClick={() => setEditMode((prev) => !prev)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-blue-700 font-semibold shrink-0"
                    >
                      {editMode ? 'Baxış' : 'Redaktə et'}
                    </button>
                  </div>

                  {saveMessage && <div className="text-xs text-emerald-700">{saveMessage}</div>}

                  {editMode ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      {[
                        ['firstName', 'Ad'],
                        ['lastName', 'Soyad'],
                        ['phone', 'Telefon'],
                        ['email', 'E-poçt'],
                        ['birthDate', 'Doğum tarixi'],
                        ['idNumber', 'FİN'],
                        ['licenseNumber', 'Vəsiqə №'],
                        ['licenseExpiry', 'Vəsiqə bitmə tarixi'],
                        ['tractorBrand', 'Marka'],
                        ['tractorPlate', 'TIR nömrəsi'],
                        ['tractorModel', 'Model'],
                        ['trailerPlate', 'Qoşqu nömrəsi'],
                        ['trailerType', 'Qoşqu növü'],
                        ['referralCode', 'Referans kodu'],
                      ].map(([key, label]) => (
                        <label key={key} className="text-[11px] font-semibold text-slate-500">
                          {label}
                          <input
                            className="mt-1 w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg"
                            value={editDetails[key] || ''}
                            onChange={(e) => setEditDetails((prev) => ({ ...prev, [key]: e.target.value }))}
                          />
                        </label>
                      ))}
                    </div>
                  ) : selectedItem.item.detailsJson ? (
                    (() => {
                      try {
                        const details = JSON.parse(selectedItem.item.detailsJson);
                        return (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                            <div className="p-3 bg-slate-50 rounded-xl space-y-2 border border-slate-100">
                              <div className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                                Şəxsi və Əlaqə Məlumatları
                              </div>
                              <div>Telefon: <span className="font-medium text-slate-900">{details.phone}</span></div>
                              <div>E-poçt: <span className="font-medium text-slate-900">{details.email}</span></div>
                              <div>Doğum tarixi: <span className="font-medium text-slate-900">{details.birthDate}</span></div>
                              <div>FİN: <span className="font-medium text-slate-900">{details.idNumber}</span></div>
                              <div>Şirkət növü: <span className="font-medium text-slate-900">{details.companyType}</span></div>
                              <div>Referans: <span className="font-medium text-slate-900">{details.referralCode || '—'}</span></div>
                            </div>

                            <div className="p-3 bg-slate-50 rounded-xl space-y-2 border border-slate-100">
                              <div className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                                Sürücülük Vəsiqəsi və Avtomobil
                              </div>
                              <div>Vəsiqə №: <span className="font-medium text-slate-900">{details.licenseNumber}</span></div>
                              <div>Kateqoriyalar: <span className="font-medium text-slate-900">{Array.isArray(details.licenseCategories) ? details.licenseCategories.join(', ') : details.licenseCategories}</span></div>
                              <div>Bitmə tarixi: <span className="font-medium text-slate-900">{details.licenseExpiry}</span></div>
                              <div>Dartıcı (TIR): <span className="font-medium text-slate-900">{details.tractorBrand} ({details.tractorPlate})</span></div>
                              <div>Qoşqu: <span className="font-medium text-slate-900">{details.trailerPlate} ({details.trailerType})</span></div>
                            </div>
                          </div>
                        );
                      } catch (e) {
                        return <div>Detallar oxunmadı</div>;
                      }
                    })()
                  ) : (
                    <div className="text-xs text-slate-600">Ətraflı məlumat yoxdur</div>
                  )}

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                    <span className="font-semibold text-slate-700">Əlavə edilmiş sənədlər paketi:</span>{' '}
                    <span className="font-medium text-blue-600 underline">
                      {selectedItem.item.newDocumentName}
                    </span>
                  </div>
                </div>
              )}

              {selectedItem.type === 'dataChanges' && (
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="text-slate-400 text-[10px] uppercase font-bold">Köhnə Dəyər</div>
                      <div className="text-slate-800 font-semibold mt-1">{selectedItem.item.oldValue}</div>
                    </div>
                    <div className="p-3 bg-blue-50 rounded-xl border border-blue-100">
                      <div className="text-blue-600 text-[10px] uppercase font-bold">Yeni Tələb Edilən Dəyər</div>
                      <div className="text-blue-900 font-bold mt-1">{selectedItem.item.newValue}</div>
                    </div>
                  </div>
                  {selectedItem.item.newDocumentName && (
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-slate-500">Təsdiqedici sənəd:</span>{' '}
                      <span className="font-medium text-blue-600">{selectedItem.item.newDocumentName}</span>
                    </div>
                  )}
                  {selectedItem.item.adminNote && (
                    <div className="p-3 bg-red-50 rounded-xl border border-red-100 text-red-800">
                      <span className="font-bold">İnzibatçı qeydi:</span> {selectedItem.item.adminNote}
                    </div>
                  )}
                </div>
              )}

              {selectedItem.type === 'messages' && (
                <div className="space-y-3 text-xs">
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="text-slate-500 text-[11px] mb-1">Sürücünün mesajı:</div>
                    <div className="text-slate-900 font-medium text-sm leading-relaxed">
                      "{selectedItem.item.message}"
                    </div>
                  </div>
                  {selectedItem.item.locationShared && (
                    <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 text-emerald-800 flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-emerald-600" />
                      <div>
                        <div className="font-bold">Məkan koordinatları göndərilib:</div>
                        <div>
                          {selectedItem.item.locationAddress} ({selectedItem.item.latitude},{' '}
                          {selectedItem.item.longitude})
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {selectedItem.type === 'loadInquiries' && (
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="text-slate-500">Yük İstinad Kodu:</div>
                      <div className="font-bold text-slate-900 text-sm">{selectedItem.item.loadRef}</div>
                    </div>
                    <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100">
                      <div className="text-emerald-700">Təklif Edilən Daşıma Qiyməti:</div>
                      <div className="font-bold text-emerald-900 text-sm">
                        {selectedItem.item.requestedPrice} {selectedItem.item.currency}
                      </div>
                    </div>
                  </div>
                  {selectedItem.item.message && (
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="text-slate-500">Sürücünün qeydləri:</div>
                      <div className="font-medium text-slate-800 mt-1">"{selectedItem.item.message}"</div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Modal Bottom Actions */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                onClick={() => setSelectedItem(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
              >
                {labels.btnCancel}
              </button>

              {selectedItem.type === 'registrations' && editMode && (
                <button
                  onClick={saveEditedDetails}
                  disabled={actionLoading}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-xl"
                >
                  Yadda saxla
                </button>
              )}

              {selectedItem.item.status === 'pending' && (
                <>
                  <button
                    onClick={() => {
                      setRejectModalOpen(true);
                    }}
                    className="px-4 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl transition cursor-pointer"
                  >
                    {labels.btnReject}
                  </button>
                  <button
                    onClick={() => handleApprove(selectedItem.item.id, selectedItem.type)}
                    disabled={actionLoading}
                    className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {labels.btnApprove}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Dialog */}
      {rejectModalOpen && selectedItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-red-600">
              <ShieldAlert className="w-5 h-5" />
              <h3 className="font-bold text-base text-slate-900">{labels.rejectPromptTitle}</h3>
            </div>
            <p className="text-xs text-slate-600">{labels.rejectPromptDesc}</p>
            <textarea
              rows={3}
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              placeholder={labels.rejectReasonPlaceholder}
              className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white"
            />
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setRejectModalOpen(false)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                {labels.btnCancel}
              </button>
              <button
                onClick={handleReject}
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-xs cursor-pointer"
              >
                {labels.btnConfirmReject}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
