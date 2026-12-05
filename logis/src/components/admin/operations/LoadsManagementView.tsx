/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Truck,
  Plus,
  Search,
  Filter,
  CheckCircle,
  Archive,
  Edit,
  UserCheck,
  Eye,
  AlertCircle,
  DollarSign,
  Calendar,
  MapPin,
  ChevronRight,
  Layers,
  X,
  MessageSquare,
  Building2,
  User,
  Phone,
  Scale,
  Box,
  Lock,
  Clock,
  RotateCcw,
  ChevronDown,
  Check,
} from 'lucide-react';
import { useTranslation } from '../../../i18n/LanguageContext';
import { LoadDetailsModal, LoadDetailItem, EnrichedInquiry } from './LoadDetailsModal';

const STORAGE_KEY = 'azlogistics_admin_loads_cache';

const getCachedOverrides = (): Record<
  string,
  {
    status: string;
    isLocked?: boolean;
    confirmedDriverId?: string;
    confirmedInquiryId?: string;
    confirmedCarrier?: any;
    salesPrice?: number;
    salesCurrency?: string;
  }
> => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        const map: Record<string, any> = {};
        parsed.forEach((item) => {
          if (item && item.id && item.adminLifecycleStatus) {
            map[item.id] = {
              status: item.adminLifecycleStatus,
              isLocked: item.isLocked,
              confirmedDriverId: item.confirmedDriverId,
              confirmedInquiryId: item.confirmedInquiryId,
              confirmedCarrier: item.confirmedCarrier,
              salesPrice: item.salesPrice,
              salesCurrency: item.salesCurrency,
            };
          }
        });
        return map;
      }
    }
  } catch (e) {
    console.error(e);
  }
  return {};
};

const saveLoadsToStorage = (loadsToSave: LoadDetailItem[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(loadsToSave));
  } catch (e) {
    console.error(e);
  }
};

export const LoadsManagementView: React.FC = () => {
  const { language } = useTranslation();
  const [loads, setLoads] = useState<LoadDetailItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(true);

  // Status Menu Dropdown State
  const [activeStatusMenuLoadId, setActiveStatusMenuLoadId] = useState<string | null>(null);

  // Modals for Requirement 6 & Requirement 8
  const [noOffersAlertModal, setNoOffersAlertModal] = useState<{ open: boolean; loadRef: string } | null>(null);
  const [cancelConfirmModal, setCancelConfirmModal] = useState<{ open: boolean; load: LoadDetailItem } | null>(null);

  // Requirement 2: Exactly 5 status tabs
  const [activeStage, setActiveStage] = useState<string>('ALL'); // 'ALL' | 'Yeni yük' | 'Qiymətləndirilən' | 'Təsdiq' | 'Ləğv'

  // Requirement 2: Filters
  const [loadingLocationQuery, setLoadingLocationQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [minTonnage, setMinTonnage] = useState('');
  const [maxTonnage, setMaxTonnage] = useState('');

  // Active drivers and customers lists
  const [driversList, setDriversList] = useState<any[]>([]);
  const [customersList, setCustomersList] = useState<any[]>([]);

  // Load Details Inspector Modal
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [selectedLoadForDetails, setSelectedLoadForDetails] = useState<LoadDetailItem | null>(null);
  const [detailsModalTab, setDetailsModalTab] = useState<'info' | 'carriers' | 'sales'>('info');

  // Create / Edit Load Modal State
  const [loadModalOpen, setLoadModalOpen] = useState(false);
  const [editingLoad, setEditingLoad] = useState<LoadDetailItem | null>(null);

  // Form Fields
  const [formCustomerId, setFormCustomerId] = useState('');
  const [customerContactsList, setCustomerContactsList] = useState<any[]>([]);
  const [formContactId, setFormContactId] = useState('');
  const [formContactName, setFormContactName] = useState('');
  const [formContactPhone, setFormContactPhone] = useState('');

  // Inline Customer Creation Sub-modal
  const [showInlineNewCustomer, setShowInlineNewCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustTaxId, setNewCustTaxId] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustCountry, setNewCustCountry] = useState('Azərbaycan');
  const [newCustCity, setNewCustCity] = useState('Bakı');

  // Inline Contact Creation Sub-modal
  const [showInlineNewContact, setShowInlineNewContact] = useState(false);
  const [newContactName, setNewContactName] = useState('');
  const [newContactRole, setNewContactRole] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [newContactEmail, setNewContactEmail] = useState('');

  // Location & Cargo Fields
  const [formOriginCountry, setFormOriginCountry] = useState('Azərbaycan');
  const [formOriginCity, setFormOriginCity] = useState('Bakı');
  const [formOriginAddress, setFormOriginAddress] = useState('');
  const [formDestCountry, setFormDestCountry] = useState('Gürcüstan');
  const [formDestCity, setFormDestCity] = useState('Tbilisi');
  const [formDestAddress, setFormDestAddress] = useState('');
  const [formCargoName, setFormCargoName] = useState('');
  const [formWeight, setFormWeight] = useState('22');
  const [formShipmentModel, setFormShipmentModel] = useState<'FTL' | 'VOLUME'>('FTL');
  const [formCbmVolume, setFormCbmVolume] = useState('86');
  const [formTrailer, setFormTrailer] = useState('Tentli (Curtain)');
  const [formSpecialReqs, setFormSpecialReqs] = useState('');
  const [formPrice, setFormPrice] = useState('1800');
  const [formCurrency, setFormCurrency] = useState('EUR');
  const [formLoadingDate, setFormLoadingDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [formUnloadingDate, setFormUnloadingDate] = useState('');
  const [formInstructions, setFormInstructions] = useState('');

  // Confirm Load & Convert to Order Modal (Requirement 6)
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [selectedLoadToConfirm, setSelectedLoadToConfirm] = useState<LoadDetailItem | null>(null);
  const [assignedDriverId, setAssignedDriverId] = useState('');
  const [confirmCarrierPrice, setConfirmCarrierPrice] = useState('');
  const [confirmSalesPrice, setConfirmSalesPrice] = useState('');

  const fetchLoads = async () => {
    try {
      setLoading(true);
      const [loadsRes, carriersRes, customersRes] = await Promise.all([
        fetch('/api/admin/loads'),
        fetch('/api/carriers'),
        fetch('/api/customers'),
      ]);
      if (loadsRes.ok) {
        const data = await loadsRes.json();
        const overrides = getCachedOverrides();
        const merged = data.map((l: LoadDetailItem) => {
          const o = overrides[l.id];
          if (o) {
            return {
              ...l,
              adminLifecycleStatus: o.status,
              isLocked: o.isLocked !== undefined ? o.isLocked : l.isLocked,
              confirmedDriverId: o.confirmedDriverId !== undefined ? o.confirmedDriverId : l.confirmedDriverId,
              confirmedInquiryId: o.confirmedInquiryId !== undefined ? o.confirmedInquiryId : l.confirmedInquiryId,
              confirmedCarrier: o.confirmedCarrier || l.confirmedCarrier,
              salesPrice: o.salesPrice !== undefined ? o.salesPrice : l.salesPrice,
              salesCurrency: o.salesCurrency || l.salesCurrency,
            };
          }
          return l;
        });
        setLoads(merged);
        saveLoadsToStorage(merged);
      }
      if (carriersRes.ok) {
        const cData = await carriersRes.json();
        setDriversList(cData);
      }
      if (customersRes.ok) {
        const custData = await customersRes.json();
        setCustomersList(custData);
      }
    } catch (err) {
      console.error('Failed to fetch admin loads:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLoads();
  }, []);

  // When customer is selected, fetch their contacts
  const fetchCustomerContacts = async (custId: string) => {
    if (!custId) {
      setCustomerContactsList([]);
      return;
    }
    try {
      const res = await fetch(`/api/customers/${custId}/contacts`);
      if (res.ok) {
        const data = await res.json();
        setCustomerContactsList(data);
        if (data.length > 0) {
          const primary = data.find((c: any) => c.isPrimary) || data[0];
          setFormContactId(primary.id);
          setFormContactName(primary.name);
          setFormContactPhone(primary.phone);
        } else {
          setFormContactId('');
          setFormContactName('');
          setFormContactPhone('');
        }
      }
    } catch (err) {
      console.error('Failed to fetch contacts for customer:', err);
    }
  };

  const handleCustomerChange = (custId: string) => {
    setFormCustomerId(custId);
    fetchCustomerContacts(custId);
  };

  const handleContactChange = (contactId: string) => {
    setFormContactId(contactId);
    const found = customerContactsList.find((c) => c.id === contactId);
    if (found) {
      setFormContactName(found.name);
      setFormContactPhone(found.phone);
    }
  };

  // Inline Create Customer
  const handleCreateCustomerInline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName || !newCustTaxId || !newCustPhone) {
      alert('Şirkət adı, VÖEN və əlaqə nömrəsi tələb olunur');
      return;
    }
    try {
      const res = await fetch('/api/admin/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newCustName,
          taxId: newCustTaxId,
          contactPhone: newCustPhone,
          country: newCustCountry,
          city: newCustCity,
          status: 'ACTIVE',
        }),
      });
      if (res.ok) {
        const created = await res.json();
        setCustomersList((prev) => [created, ...prev]);
        setFormCustomerId(created.id);
        setShowInlineNewCustomer(false);
        setNewCustName('');
        setNewCustTaxId('');
        setNewCustPhone('');
        fetchCustomerContacts(created.id);
      } else {
        const errData = await res.json();
        alert(errData.error || 'Müştəri yaradıla bilmədi');
      }
    } catch (err) {
      console.error('Failed to create customer inline:', err);
    }
  };

  // Inline Create Contact
  const handleCreateContactInline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCustomerId) {
      alert('Əvvəlcə müştəri seçilməlidir');
      return;
    }
    if (!newContactName || !newContactPhone) {
      alert('Əlaqə şəxsinin adı və telefonu tələb olunur');
      return;
    }
    try {
      const res = await fetch(`/api/customers/${formCustomerId}/contacts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newContactName,
          role: newContactRole || 'Logistika Meneceri',
          phone: newContactPhone,
          email: newContactEmail || undefined,
          isPrimary: true,
        }),
      });
      if (res.ok) {
        const created = await res.json();
        setCustomerContactsList((prev) => [created, ...prev]);
        setFormContactId(created.id);
        setFormContactName(created.name);
        setFormContactPhone(created.phone);
        setShowInlineNewContact(false);
        setNewContactName('');
        setNewContactRole('');
        setNewContactPhone('');
        setNewContactEmail('');
      } else {
        const errData = await res.json();
        alert(errData.error || 'Əlaqə şəxsi yaradıla bilmədi');
      }
    } catch (err) {
      console.error('Failed to create contact inline:', err);
    }
  };

  const openCreateModal = () => {
    setEditingLoad(null);
    setFormCustomerId(customersList[0]?.id || '');
    if (customersList[0]?.id) {
      fetchCustomerContacts(customersList[0].id);
    }
    setFormOriginCountry('Azərbaycan');
    setFormOriginCity('Bakı');
    setFormOriginAddress('');
    setFormDestCountry('Gürcüstan');
    setFormDestCity('Tbilisi');
    setFormDestAddress('');
    setFormCargoName('');
    setFormWeight('22');
    setFormShipmentModel('FTL');
    setFormCbmVolume('86');
    setFormTrailer('Tentli (Curtain)');
    setFormSpecialReqs('');
    setFormPrice('1800');
    setFormCurrency('EUR');
    setFormLoadingDate(new Date().toISOString().split('T')[0]);
    setFormUnloadingDate('');
    setFormInstructions('');
    setLoadModalOpen(true);
  };

  const openEditModal = (load: LoadDetailItem) => {
    if (load.isLocked || load.adminLifecycleStatus === 'Təsdiq') {
      alert('Təsdiqlənmiş və kilitlənmiş yükün parametrləri dəyişdirilə bilməz!');
      return;
    }
    setEditingLoad(load);
    setFormCustomerId(load.customerId || '');
    if (load.customerId) {
      fetchCustomerContacts(load.customerId);
    }
    setFormContactId(load.customerContactId || '');
    setFormContactName(load.customerContactName || '');
    setFormContactPhone(load.customerContactPhone || '');
    setFormOriginCountry(load.originCountry);
    setFormOriginCity(load.originCity);
    setFormOriginAddress(load.originAddress || '');
    setFormDestCountry(load.destinationCountry);
    setFormDestCity(load.destinationCity);
    setFormDestAddress(load.destAddress || '');
    setFormCargoName(load.cargoName);
    setFormWeight(String(load.cargoWeightTons));
    setFormShipmentModel((load.shipmentModel as any) || 'FTL');
    setFormCbmVolume(load.cbmVolume ? String(load.cbmVolume) : '86');
    setFormTrailer(load.requiredTrailerType);
    setFormSpecialReqs(load.specialRequirements || '');
    setFormPrice(String(load.targetPrice || 1800));
    setFormCurrency(load.currency || 'EUR');
    setFormLoadingDate(load.loadingDate);
    setFormUnloadingDate(load.unloadingDate || '');
    setFormInstructions(load.instructions || '');
    setLoadModalOpen(true);
  };

  const handleSaveLoad = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCargoName || !formOriginCity || !formDestCity) {
      alert('Zəhmət olmasa marşrut və yük adını daxil edin');
      return;
    }

    const payload = {
      customerId: formCustomerId || null,
      customerContactId: formContactId || null,
      customerContactName: formContactName || null,
      customerContactPhone: formContactPhone || null,
      originCountry: formOriginCountry,
      originCity: formOriginCity,
      originAddress: formOriginAddress || null,
      destinationCountry: formDestCountry,
      destinationCity: formDestCity,
      destAddress: formDestAddress || null,
      cargoName: formCargoName,
      cargoWeightTons: parseFloat(formWeight) || 20,
      shipmentModel: formShipmentModel,
      cbmVolume: formShipmentModel === 'VOLUME' ? parseFloat(formCbmVolume) || 86 : null,
      requiredTrailerType: formTrailer,
      specialRequirements: formSpecialReqs || null,
      cargoSpecifications: formSpecialReqs || null,
      instructions: formInstructions || null,
      targetPrice: parseFloat(formPrice) || 1500,
      currency: formCurrency,
      loadingDate: formLoadingDate,
      unloadingDate: formUnloadingDate || null,
      adminLifecycleStatus: 'Yeni yük',
    };

    try {
      let res;
      if (editingLoad) {
        res = await fetch(`/api/admin/loads/${editingLoad.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch('/api/admin/loads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      if (res.ok) {
        setLoadModalOpen(false);
        fetchLoads();
      } else {
        const err = await res.json();
        alert(err.error || 'Yükü saxlamaq mümkün olmadı');
      }
    } catch (err) {
      console.error('Failed to save load:', err);
    }
  };

  const handleArchiveLoad = async (loadId: string) => {
    if (!confirm('Bu yükü ləğv etmək və Ləğv bölməsinə köçürmək istəyirsiniz? Sürücü tətbiqindən dərhal çıxarılacaq.')) return;
    try {
      const res = await fetch(`/api/admin/loads/${loadId}/archive`, { method: 'POST' });
      if (res.ok) {
        fetchLoads();
      } else {
        const err = await res.json();
        alert(err.error || 'Ləğv edilə bilmədi');
      }
    } catch (err) {
      console.error('Failed to archive load:', err);
    }
  };

  // Update single load status immediately in client-side state & cache (Requirement 3 & 9)
  const updateSingleLoadStatus = (loadId: string, newStatus?: string, extra?: Partial<LoadDetailItem>) => {
    setLoads((prev) => {
      const next = prev.map((l) => {
        if (l.id === loadId) {
          const finalStatus = newStatus || l.adminLifecycleStatus;
          return {
            ...l,
            adminLifecycleStatus: finalStatus,
            isLocked: finalStatus === 'Təsdiq' ? true : (extra?.isLocked !== undefined ? extra.isLocked : l.isLocked),
            ...extra,
          };
        }
        return l;
      });
      saveLoadsToStorage(next);
      return next;
    });
  };

  // Requirement 4 & 5: When a sales price is saved in the load details "Satış" tab,
  // immediately update the corresponding row in the Loads table using shared client-side prototype state.
  const handleSaveSalesQuote = (
    loadId: string,
    salesPrice: number | null,
    salesCurrency: string,
    quoteMessage?: string
  ) => {
    updateSingleLoadStatus(loadId, undefined, {
      salesPrice: salesPrice !== null ? salesPrice : undefined,
      salesCurrency,
      quoteMessage,
    });

    setSelectedLoadForDetails((prev) => {
      if (!prev || prev.id !== loadId) return prev;
      return {
        ...prev,
        salesPrice: salesPrice !== null ? salesPrice : undefined,
        salesCurrency,
        quoteMessage,
      };
    });
  };

  // Requirement 3: Directly select a carrier from the offers tab
  const handleConfirmCarrierDirectly = (loadId: string, inq: EnrichedInquiry) => {
    const carrierInfo = {
      driverId: inq.driverId,
      driverName: inq.driverName,
      carrierCompanyName: inq.carrierCompanyName,
      tractorPlate: inq.tractorPlate,
      trailerPlate: inq.trailerPlate,
      trailerType: inq.trailerType,
      agreedPrice: inq.requestedPrice,
      currency: inq.currency,
    };

    updateSingleLoadStatus(loadId, 'Təsdiq', {
      isLocked: true,
      confirmedDriverId: inq.driverId,
      confirmedInquiryId: inq.id,
      confirmedCarrier: carrierInfo,
    });

    // Reactively update the currently opened load details
    setSelectedLoadForDetails((prev) => {
      if (!prev || prev.id !== loadId) return prev;
      return {
        ...prev,
        adminLifecycleStatus: 'Təsdiq',
        isLocked: true,
        confirmedDriverId: inq.driverId,
        confirmedInquiryId: inq.id,
        confirmedCarrier: carrierInfo,
      };
    });

    fetch(`/api/admin/loads/${loadId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        adminLifecycleStatus: 'Təsdiq',
        isLocked: true,
        confirmedDriverId: inq.driverId,
      }),
    }).catch(console.error);
  };

  // Requirement 6: When selecting "Təsdiq", require choosing one carrier/driver from the submitted offers.
  // If no eligible offer exists, explain this and do not confirm the load.
  const handleInitiateConfirm = (load: LoadDetailItem) => {
    const submittedOffers = (load.inquiries || []).filter(
      (inq) => Number(inq.requestedPrice) > 0 || Boolean(inq.driverId)
    );

    if (submittedOffers.length === 0) {
      setNoOffersAlertModal({
        open: true,
        loadRef: load.referenceNumber,
      });
      return;
    }

    // Open confirmation modal with the first eligible submitted offer preselected
    openConfirmModal(load, submittedOffers[0].driverId, submittedOffers[0].requestedPrice);
  };

  // Requirement 1, 2, 3, 6, 7, 8: Interactive status badge dropdown selection
  const handleSelectStatus = (load: LoadDetailItem, newStatus: string) => {
    setActiveStatusMenuLoadId(null);

    if (load.adminLifecycleStatus === newStatus) {
      return;
    }

    if (newStatus === 'Təsdiq') {
      handleInitiateConfirm(load);
      return;
    }

    if (newStatus === 'Ləğv') {
      // Requirement 8: When selecting "Ləğv", show a simple confirmation dialog.
      setCancelConfirmModal({
        open: true,
        load,
      });
      return;
    }

    // "Yeni yük" or "Qiymətləndirilən": Immediately update in client-side state
    updateSingleLoadStatus(load.id, newStatus);
    fetch(`/api/admin/loads/${load.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminLifecycleStatus: newStatus }),
    }).catch(console.error);
  };

  // Open Confirm Dialog from Tab B or Table
  const openConfirmModal = (load: LoadDetailItem, preselectedDriverId?: string, quotePrice?: number) => {
    setSelectedLoadToConfirm(load);
    // Find eligible driver from submitted inquiries or fallback to preselected
    const submittedOffers = (load.inquiries || []).filter(
      (inq) => Number(inq.requestedPrice) > 0 || Boolean(inq.driverId)
    );
    const initialDriverId = preselectedDriverId || submittedOffers[0]?.driverId || driversList[0]?.id || '';
    setAssignedDriverId(initialDriverId);
    setConfirmCarrierPrice(String(quotePrice || load.targetPrice || 1600));
    setConfirmSalesPrice(String(load.salesPrice || Math.round((quotePrice || load.targetPrice || 1600) * 1.25)));
    setConfirmModalOpen(true);
  };

  const handleConfirmAndCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLoadToConfirm) return;
    if (!assignedDriverId) {
      alert('Zəhmət olmasa təsdiqləmək üçün konkret daşıyıcı/sürücü seçin');
      return;
    }

    try {
      // Requirement 7: After confirmation, keep the load status locked, as in the existing business rules.
      updateSingleLoadStatus(selectedLoadToConfirm.id, 'Təsdiq', {
        isLocked: true,
        confirmedDriverId: assignedDriverId,
      });
      setConfirmModalOpen(false);
      setDetailsModalOpen(false);

      const res = await fetch(`/api/admin/loads/${selectedLoadToConfirm.id}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          driverId: assignedDriverId,
          customerId: selectedLoadToConfirm.customerId || 'CUST-101',
          carrierPurchasePrice: parseFloat(confirmCarrierPrice) || selectedLoadToConfirm.targetPrice,
          agreedCommercialPrice: parseFloat(confirmSalesPrice) || selectedLoadToConfirm.targetPrice * 1.25,
        }),
      });

      if (res.ok) {
        fetchLoads();
        alert('Yük uğurla təsdiqləndi! Şirkət Sifarişi və sürücü Səfəri avtomatik yaradıldı.');
      } else {
        const err = await res.json();
        alert(err.error || 'Təsdiqləmə uğursuz oldu');
        fetchLoads();
      }
    } catch (err) {
      console.error('Failed to confirm load:', err);
    }
  };

  // Requirement 2: Exactly 5 status tabs
  const statusTabs = [
    { id: 'ALL', label: 'Hamısı' },
    { id: 'Yeni yük', label: 'Yeni yük' },
    { id: 'Qiymətləndirilən', label: 'Qiymətləndirilən' },
    { id: 'Təsdiq', label: 'Təsdiq' },
    { id: 'Ləğv', label: 'Ləğv' },
  ];

  // Multi-Criteria Filtering
  const filteredLoads = useMemo(() => {
    return loads.filter((l) => {
      // 1. Status Filter
      if (activeStage !== 'ALL') {
        if (l.adminLifecycleStatus?.toLowerCase() !== activeStage.toLowerCase()) {
          return false;
        }
      }

      // 2. Loading Location Filter (Country / City)
      if (loadingLocationQuery.trim()) {
        const q = loadingLocationQuery.trim().toLowerCase();
        const originMatch =
          l.originCountry?.toLowerCase().includes(q) ||
          l.originCity?.toLowerCase().includes(q) ||
          l.originAddress?.toLowerCase().includes(q);
        if (!originMatch) return false;
      }

      // 3. Date From / Date To Filter
      if (dateFrom && l.loadingDate < dateFrom) return false;
      if (dateTo && l.loadingDate > dateTo) return false;

      // 4. Minimum & Maximum Tonnage Filter
      const minT = parseFloat(minTonnage);
      if (!isNaN(minT) && l.cargoWeightTons < minT) return false;

      const maxT = parseFloat(maxTonnage);
      if (!isNaN(maxT) && l.cargoWeightTons > maxT) return false;

      return true;
    });
  }, [loads, activeStage, loadingLocationQuery, dateFrom, dateTo, minTonnage, maxTonnage]);

  const resetFilters = () => {
    setLoadingLocationQuery('');
    setDateFrom('');
    setDateTo('');
    setMinTonnage('');
    setMaxTonnage('');
  };

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Truck className="w-5 h-5 text-blue-600" />
            <span>Yüklər (Daşımalar) — Daşıyıcı Sorğuları və Kommersiya Danışıqları</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Sifarişdən öncəki mərhələ: müştəri yükünün qəbulu, sürücü təkliflərinin toplanması və təsdiq.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Yeni Yük Yarat +</span>
        </button>
      </div>

      {/* 5 Status Tabs Bar (Requirement 2) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {statusTabs.map((tab) => {
          const isActive = activeStage === tab.id;
          const count = loads.filter((l) => {
            if (tab.id === 'ALL') return true;
            return l.adminLifecycleStatus?.toLowerCase() === tab.id.toLowerCase();
          }).length;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveStage(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                isActive
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${
                  isActive ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Multi-Criteria Filters Bar (Requirement 2) */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
          {/* Loading Location Search */}
          <div className="relative">
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Çıxış ölkəsi / şəhər..."
              value={loadingLocationQuery}
              onChange={(e) => setLoadingLocationQuery(e.target.value)}
              className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            />
          </div>

          {/* Date From */}
          <div className="relative">
            <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="date"
              title="Başlanğıc Tarix"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            />
          </div>

          {/* Date To */}
          <div className="relative">
            <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="date"
              title="Son Tarix"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            />
          </div>

          {/* Min Tonnage */}
          <div className="relative">
            <Scale className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="number"
              placeholder="Min tonnaj (məs: 10)"
              value={minTonnage}
              onChange={(e) => setMinTonnage(e.target.value)}
              className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            />
          </div>

          {/* Max Tonnage */}
          <div className="relative">
            <Scale className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="number"
              placeholder="Maks tonnaj (məs: 24)"
              value={maxTonnage}
              onChange={(e) => setMaxTonnage(e.target.value)}
              className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            />
          </div>
        </div>

        {/* Filter reset helper */}
        {(loadingLocationQuery || dateFrom || dateTo || minTonnage || maxTonnage) && (
          <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
            <span className="text-slate-500">
              Filtrlənmiş nəticə: <strong>{filteredLoads.length}</strong> yük
            </span>
            <button
              onClick={resetFilters}
              className="text-blue-600 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Filtrləri Sıfırla</span>
            </button>
          </div>
        )}
      </div>

      {/* Loads Data Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">Yüklər siyahısı yüklənir...</div>
        ) : filteredLoads.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            Seçilmiş meyarlara uyğun yük tapılmadı.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  {/* Requirement 2: Display number of carriers who have submitted valid price quotations in the leftmost column */}
                  <th className="py-3 px-3 text-center">Təkliflər</th>
                  <th className="py-3 px-3">Yük № & Tarix</th>
                  <th className="py-3 px-3">Müştəri & Əlaqə</th>
                  <th className="py-3 px-3">Marşrut</th>
                  <th className="py-3 px-3">Yük & Tonnaj</th>
                  <th className="py-3 px-3">Qoşqu & Model</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Büdcə (Alış)</th>
                  {/* Requirement 1: Add a new table column titled "SATIŞ QİYMƏTİ" immediately after the existing "BÜDCƏ (ALIŞ)" column and before "STATUS" */}
                  <th className="py-3 px-3 text-right whitespace-nowrap text-blue-700">Satış Qiyməti</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-3 text-right">Fəaliyyət</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {filteredLoads.map((load) => {
                  const offersCount = load.inquiries?.length || 0;
                  return (
                    <tr key={load.id} className="hover:bg-slate-50/70 transition">
                      {/* Leftmost Column: Carrier Quotation Count Badge (Requirement 1) */}
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedLoadForDetails(load);
                            setDetailsModalTab('carriers');
                            setDetailsModalOpen(true);
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black transition cursor-pointer hover:scale-105 ${
                            offersCount > 0
                              ? 'bg-blue-100 text-blue-800 border border-blue-200 hover:bg-blue-200'
                              : 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200 hover:text-slate-700'
                          }`}
                          title="Daşıyıcı təkliflərinə bax"
                        >
                          <Truck className="w-3.5 h-3.5 shrink-0" />
                          <span>{offersCount} təklif</span>
                        </button>
                      </td>

                      {/* Load Ref & Date */}
                      <td className="py-3 px-3">
                        <span className="font-extrabold text-slate-900 font-mono">
                          {load.referenceNumber}
                        </span>
                        <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span>{load.loadingDate}</span>
                        </p>
                      </td>

                      {/* Customer & Contact */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5 font-bold text-slate-900">
                          <Building2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span className="truncate max-w-[130px]">{load.customerName}</span>
                        </div>
                        {load.customerContactName && (
                          <div className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[130px]">
                            {load.customerContactName}
                          </div>
                        )}
                      </td>

                      {/* Route */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1 font-semibold text-slate-900">
                          <span>{load.originCity}</span>
                          <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{load.destinationCity}</span>
                        </div>
                        <p className="text-[11px] text-slate-400">
                          {load.originCountry} → {load.destinationCountry}
                        </p>
                      </td>

                      {/* Cargo & Weight */}
                      <td className="py-3 px-3">
                        <span className="font-semibold text-slate-900 block truncate max-w-xs">
                          {load.cargoName}
                        </span>
                        <span className="text-[11px] font-extrabold text-blue-700 font-mono">
                          {load.cargoWeightTons} Ton
                        </span>
                      </td>

                      {/* Trailer & Shipment Model */}
                      <td className="py-3 px-3">
                        <span className="font-medium text-slate-800 capitalize">
                          {load.requiredTrailerType}
                        </span>
                        <div className="text-[10px] text-slate-400 mt-0.5 font-bold">
                          {load.shipmentModel === 'VOLUME' ? `${load.cbmVolume || '-'} CBM` : 'FTL (Tam)'}
                        </div>
                      </td>

                      {/* Target Purchase Price (Requirement 6: Preserve purchase budget separately) */}
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-800 whitespace-nowrap">
                        {load.targetPrice ? `${load.targetPrice.toLocaleString()} ${load.currency}` : '—'}
                      </td>

                      {/* Customer Sales Price (Requirement 1, 2, 3: Display customer sales price or "—") */}
                      <td className="py-3 px-3 text-right font-mono font-bold text-blue-700 whitespace-nowrap">
                        {load.salesPrice ? (
                          <span>{Number(load.salesPrice).toLocaleString()} {load.salesCurrency || load.currency || 'EUR'}</span>
                        ) : (
                          <span className="text-slate-300 font-sans font-normal">—</span>
                        )}
                      </td>

                      {/* 4 Canonical Statuses - Interactive Dropdown */}
                      <td className="py-3 px-3 text-center">
                        <div className="relative inline-block text-center">
                          {load.adminLifecycleStatus === 'Təsdiq' || load.isLocked ? (
                            <span
                              className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 inline-flex items-center gap-1 cursor-default select-none"
                              title="Təsdiqlənib və kilitlənib"
                            >
                              <Lock className="w-3 h-3 text-emerald-700" />
                              Təsdiq
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveStatusMenuLoadId(
                                    activeStatusMenuLoadId === load.id ? null : load.id
                                  );
                                }}
                                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 cursor-pointer transition select-none shadow-2xs hover:ring-2 hover:ring-offset-1 ${
                                  load.adminLifecycleStatus === 'Qiymətləndirilən'
                                    ? 'bg-amber-100 text-amber-800 border border-amber-300 hover:ring-amber-400'
                                    : load.adminLifecycleStatus === 'Ləğv'
                                    ? 'bg-slate-200 text-slate-700 border border-slate-300 hover:ring-slate-400'
                                    : 'bg-blue-100 text-blue-800 border border-blue-300 hover:ring-blue-400'
                                }`}
                                title="Statusu dəyişdirmək üçün klikləyin"
                              >
                                <span>{load.adminLifecycleStatus || 'Yeni yük'}</span>
                                <ChevronDown className="w-3 h-3 opacity-70 shrink-0" />
                              </button>

                              {/* Compact Status Dropdown (Requirement 2) */}
                              {activeStatusMenuLoadId === load.id && (
                                <>
                                  <div
                                    className="fixed inset-0 z-30"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveStatusMenuLoadId(null);
                                    }}
                                  />
                                  <div
                                    className="absolute z-40 mt-1 min-w-[160px] left-1/2 -translate-x-1/2 bg-white rounded-xl shadow-xl border border-slate-200 p-1.5 text-left text-xs animate-in fade-in zoom-in-95"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 mb-1">
                                      Statusu Seçin
                                    </div>

                                    {/* 1. Yeni yük */}
                                    <button
                                      type="button"
                                      onClick={() => handleSelectStatus(load, 'Yeni yük')}
                                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                                        load.adminLifecycleStatus === 'Yeni yük' || !load.adminLifecycleStatus
                                          ? 'bg-blue-50 text-blue-700'
                                          : 'text-slate-700 hover:bg-slate-50'
                                      }`}
                                    >
                                      <span className="flex items-center gap-2">
                                        <span className="w-2 h-2 rounded-full bg-blue-500" />
                                        Yeni yük
                                      </span>
                                      {(load.adminLifecycleStatus === 'Yeni yük' || !load.adminLifecycleStatus) && (
                                        <Check className="w-3.5 h-3.5 text-blue-600" />
                                      )}
                                    </button>

                                    {/* 2. Qiymətləndirilən */}
                                    <button
                                      type="button"
                                      onClick={() => handleSelectStatus(load, 'Qiymətləndirilən')}
                                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                                        load.adminLifecycleStatus === 'Qiymətləndirilən'
                                          ? 'bg-amber-50 text-amber-700'
                                          : 'text-slate-700 hover:bg-slate-50'
                                      }`}
                                    >
                                      <span className="flex items-center gap-2">
                                        <span className="w-2 h-2 rounded-full bg-amber-500" />
                                        Qiymətləndirilən
                                      </span>
                                      {load.adminLifecycleStatus === 'Qiymətləndirilən' && (
                                        <Check className="w-3.5 h-3.5 text-amber-600" />
                                      )}
                                    </button>

                                    {/* 3. Təsdiq */}
                                    <button
                                      type="button"
                                      onClick={() => handleSelectStatus(load, 'Təsdiq')}
                                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 hover:bg-emerald-50 transition cursor-pointer"
                                    >
                                      <span className="flex items-center gap-2">
                                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                                        Təsdiq
                                      </span>
                                      <Lock className="w-3 h-3 text-emerald-600" />
                                    </button>

                                    {/* 4. Ləğv */}
                                    <button
                                      type="button"
                                      onClick={() => handleSelectStatus(load, 'Ləğv')}
                                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                                        load.adminLifecycleStatus === 'Ləğv'
                                          ? 'bg-slate-100 text-slate-800'
                                          : 'text-rose-600 hover:bg-rose-50'
                                      }`}
                                    >
                                      <span className="flex items-center gap-2">
                                        <span className="w-2 h-2 rounded-full bg-slate-400" />
                                        Ləğv
                                      </span>
                                      {load.adminLifecycleStatus === 'Ləğv' && (
                                        <Check className="w-3.5 h-3.5 text-slate-600" />
                                      )}
                                    </button>
                                  </div>
                                </>
                              )}
                            </>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Details / 3-Tab Inspector */}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedLoadForDetails(load);
                              setDetailsModalTab('info');
                              setDetailsModalOpen(true);
                            }}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                            title="Yük detalları və təkliflər"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Edit (if not locked) */}
                          {!load.isLocked && load.adminLifecycleStatus !== 'Təsdiq' && (
                            <button
                              onClick={() => openEditModal(load)}
                              className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-slate-100 rounded-lg transition"
                              title="Düzəliş et"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          )}

                          {/* Confirm Load & Convert to Order */}
                          {!load.isLocked && load.adminLifecycleStatus !== 'Təsdiq' && (
                            <button
                              onClick={() => handleInitiateConfirm(load)}
                              className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                              title="Təsdiqlə və Sifarişə Çevir"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                          )}

                          {/* Archive / Cancel */}
                          {!load.isLocked && load.adminLifecycleStatus !== 'Təsdiq' && load.adminLifecycleStatus !== 'Ləğv' && (
                            <button
                              onClick={() => handleSelectStatus(load, 'Ləğv')}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                              title="Ləğv et"
                            >
                              <Archive className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 3-TAB LOAD DETAILS INSPECTOR MODAL */}
      <LoadDetailsModal
        isOpen={detailsModalOpen}
        load={selectedLoadForDetails}
        onClose={() => setDetailsModalOpen(false)}
        onRefresh={fetchLoads}
        initialTab={detailsModalTab}
        onConfirmCarrierDirectly={handleConfirmCarrierDirectly}
        onSaveSalesQuote={handleSaveSalesQuote}
        onSelectDriverForConfirm={(l, inq) => {
          setDetailsModalOpen(false);
          openConfirmModal(l, inq.driverId, inq.requestedPrice);
        }}
      />

      {/* CREATE / EDIT LOAD MODAL WITH INLINE CUSTOMER & CONTACT (Requirement 1) */}
      {loadModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-2xl w-full p-6 my-8 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Truck className="w-4 h-4 text-blue-600" />
                <span>{editingLoad ? 'Yük Parametrlərində Düzəliş' : 'Yeni Yük Yarat (Pre-Order)'}</span>
              </h3>
              <button onClick={() => setLoadModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveLoad} className="space-y-4 text-xs">
              {/* SECTION 1: CUSTOMER & CONTACT SELECTION (With + Actions) */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Müştəri və Əlaqə Şəxsi
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Customer Select with inline + */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-semibold text-slate-700">Sifarişçi Müştəri</label>
                      <button
                        type="button"
                        onClick={() => setShowInlineNewCustomer(!showInlineNewCustomer)}
                        className="text-[11px] text-blue-600 font-bold hover:underline flex items-center gap-0.5"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Yeni Müştəri</span>
                      </button>
                    </div>

                    <select
                      value={formCustomerId}
                      onChange={(e) => handleCustomerChange(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg p-2 font-medium bg-white text-slate-900"
                    >
                      <option value="">Müştəri seçin...</option>
                      {customersList.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.id}) • VÖEN: {c.taxId || '-'}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Contact Person Select with inline + */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-semibold text-slate-700">Əlaqə Şəxsi</label>
                      <button
                        type="button"
                        onClick={() => setShowInlineNewContact(!showInlineNewContact)}
                        disabled={!formCustomerId}
                        className="text-[11px] text-blue-600 font-bold hover:underline flex items-center gap-0.5 disabled:opacity-50"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Yeni Əlaqə</span>
                      </button>
                    </div>

                    <select
                      value={formContactId}
                      onChange={(e) => handleContactChange(e.target.value)}
                      disabled={!formCustomerId}
                      className="w-full border border-slate-200 rounded-lg p-2 font-medium bg-white text-slate-900 disabled:bg-slate-100"
                    >
                      <option value="">Əlaqə şəxsi seçin...</option>
                      {customerContactsList.map((contact) => (
                        <option key={contact.id} value={contact.id}>
                          {contact.name} ({contact.role || 'Əlaqə'}) • {contact.phone}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Sub-form: Add Customer Inline */}
                {showInlineNewCustomer && (
                  <div className="p-3 bg-white rounded-lg border border-blue-200 space-y-2 animate-in fade-in">
                    <span className="text-[11px] font-bold text-blue-700 block">Sürətli Müştəri Əlavə Et</span>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Şirkət adı (məs: Gilan MMC)"
                        value={newCustName}
                        onChange={(e) => setNewCustName(e.target.value)}
                        className="border border-slate-200 rounded p-1.5"
                      />
                      <input
                        type="text"
                        placeholder="VÖEN (məs: 1400239999)"
                        value={newCustTaxId}
                        onChange={(e) => setNewCustTaxId(e.target.value)}
                        className="border border-slate-200 rounded p-1.5"
                      />
                      <input
                        type="text"
                        placeholder="Əlaqə telefonu"
                        value={newCustPhone}
                        onChange={(e) => setNewCustPhone(e.target.value)}
                        className="border border-slate-200 rounded p-1.5"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={handleCreateCustomerInline}
                          className="px-3 py-1 bg-blue-600 text-white rounded font-bold hover:bg-blue-700"
                        >
                          Saxla
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowInlineNewCustomer(false)}
                          className="px-2 py-1 text-slate-500 hover:bg-slate-100 rounded"
                        >
                          Bağla
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Sub-form: Add Contact Inline */}
                {showInlineNewContact && (
                  <div className="p-3 bg-white rounded-lg border border-emerald-200 space-y-2 animate-in fade-in">
                    <span className="text-[11px] font-bold text-emerald-700 block">Yeni Əlaqə Şəxsi Əlavə Et</span>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Ad və Soyad"
                        value={newContactName}
                        onChange={(e) => setNewContactName(e.target.value)}
                        className="border border-slate-200 rounded p-1.5"
                      />
                      <input
                        type="text"
                        placeholder="Vəzifə (məs: Logistika Meneceri)"
                        value={newContactRole}
                        onChange={(e) => setNewContactRole(e.target.value)}
                        className="border border-slate-200 rounded p-1.5"
                      />
                      <input
                        type="text"
                        placeholder="Telefon (+994...)"
                        value={newContactPhone}
                        onChange={(e) => setNewContactPhone(e.target.value)}
                        className="border border-slate-200 rounded p-1.5"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={handleCreateContactInline}
                          className="px-3 py-1 bg-emerald-600 text-white rounded font-bold hover:bg-emerald-700"
                        >
                          Əlavə et
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowInlineNewContact(false)}
                          className="px-2 py-1 text-slate-500 hover:bg-slate-100 rounded"
                        >
                          Bağla
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* SECTION 2: ROUTE AND ADDRESSES */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Origin */}
                <div className="space-y-2 p-3 bg-slate-50/70 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold text-blue-700 uppercase">Yüklənmə Ünvanı</span>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Ölkə"
                      required
                      value={formOriginCountry}
                      onChange={(e) => setFormOriginCountry(e.target.value)}
                      className="border border-slate-200 rounded-lg p-2 bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Şəhər"
                      required
                      value={formOriginCity}
                      onChange={(e) => setFormOriginCity(e.target.value)}
                      className="border border-slate-200 rounded-lg p-2 bg-white"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Tam ünvan (Zavod, küçə, anbar №)"
                    value={formOriginAddress}
                    onChange={(e) => setFormOriginAddress(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 bg-white"
                  />
                  <div>
                    <label className="block text-[10px] text-slate-400 font-semibold mb-0.5">Yüklənmə Tarixi</label>
                    <input
                      type="date"
                      required
                      value={formLoadingDate}
                      onChange={(e) => setFormLoadingDate(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg p-2 bg-white"
                    />
                  </div>
                </div>

                {/* Destination */}
                <div className="space-y-2 p-3 bg-slate-50/70 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold text-emerald-700 uppercase">Boşaltma Ünvanı</span>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Ölkə"
                      required
                      value={formDestCountry}
                      onChange={(e) => setFormDestCountry(e.target.value)}
                      className="border border-slate-200 rounded-lg p-2 bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Şəhər"
                      required
                      value={formDestCity}
                      onChange={(e) => setFormDestCity(e.target.value)}
                      className="border border-slate-200 rounded-lg p-2 bg-white"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Tam ünvan (Təyinat anbarı, terminal)"
                    value={formDestAddress}
                    onChange={(e) => setFormDestAddress(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 bg-white"
                  />
                  <div>
                    <label className="block text-[10px] text-slate-400 font-semibold mb-0.5">Gözlənilən Çatdırılma</label>
                    <input
                      type="date"
                      value={formUnloadingDate}
                      onChange={(e) => setFormUnloadingDate(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg p-2 bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 3: CARGO & SHIPMENT MODEL (FTL vs Volume / CBM) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Yükün Adı və Təsviri</label>
                  <input
                    type="text"
                    required
                    placeholder="Məs: Polimer xammal, Metal konstruksiyalar"
                    value={formCargoName}
                    onChange={(e) => setFormCargoName(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 font-medium"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Çəki (Ton)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={formWeight}
                    onChange={(e) => setFormWeight(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 font-mono font-bold"
                  />
                </div>
              </div>

              {/* Shipment Model (FTL vs Volume) & Trailer */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Daşıma Modeli</label>
                  <select
                    value={formShipmentModel}
                    onChange={(e) => setFormShipmentModel(e.target.value as any)}
                    className="w-full border border-slate-200 rounded-lg p-2 font-bold bg-slate-50"
                  >
                    <option value="FTL">FTL (Tam Maşın)</option>
                    <option value="VOLUME">Həcmli (Volume / CBM)</option>
                  </select>
                </div>

                {formShipmentModel === 'VOLUME' ? (
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Həcm (CBM / m³)</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="Məs: 86"
                      value={formCbmVolume}
                      onChange={(e) => setFormCbmVolume(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg p-2 font-mono font-bold text-blue-700"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Tələb Olunan Qoşqu</label>
                    <select
                      value={formTrailer}
                      onChange={(e) => setFormTrailer(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg p-2 font-medium"
                    >
                      <option value="Tentli (Curtain)">Tentli (Standart Tent)</option>
                      <option value="Soyuduculu (Ref)">Soyuduculu (Ref - Refrigerator)</option>
                      <option value="Platforma (Flatbed)">Açıq Platforma (Flatbed)</option>
                      <option value="Çən (Tanker)">Maye Çən (Tanker)</option>
                      <option value="Konteynerdaşıyan">Konteynerdaşıyan</option>
                      <option value="Özüboşaldan (Damper)">Özüboşaldan (Damper)</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Hədəf Alış Qiyməti</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={formPrice}
                      onChange={(e) => setFormPrice(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg p-2 font-mono font-bold text-slate-900"
                    />
                    <select
                      value={formCurrency}
                      onChange={(e) => setFormCurrency(e.target.value)}
                      className="border border-slate-200 rounded-lg px-2 text-xs font-bold"
                    >
                      <option value="EUR">EUR</option>
                      <option value="USD">USD</option>
                      <option value="AZN">AZN</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Special Requirements */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Yükün Xüsusiyyətləri və Xüsusi Tələblər (İstilik, bağlama, sığorta)
                </label>
                <textarea
                  rows={2}
                  value={formSpecialReqs}
                  onChange={(e) => setFormSpecialReqs(e.target.value)}
                  placeholder="Məs: Code XL sertifikatlı tent tələb olunur, TIR kəmərləri 16 ədəd..."
                  className="w-full border border-slate-200 rounded-lg p-2"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setLoadModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Ləğv et
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs"
                >
                  {editingLoad ? 'Dəyişiklikləri Saxla' : 'Yükü Yarat və Aktivləşdir'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRMATION & ORDER CONVERSION MODAL (Requirement 6) */}
      {confirmModalOpen && selectedLoadToConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Yükü Təsdiqlə və Sifarişə Çevir</h3>
                <p className="text-[11px] text-slate-500">{selectedLoadToConfirm.referenceNumber} • {selectedLoadToConfirm.cargoName}</p>
              </div>
              <button onClick={() => setConfirmModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmAndCreateOrder} className="space-y-4 text-xs">
              {/* Selected Driver (Requirement 6: Must select one specific carrier/driver from submitted offers) */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Təyin Ediləcək Daşıyıcı və Sürücü (Məcburi)
                </label>
                <select
                  required
                  value={assignedDriverId}
                  onChange={(e) => {
                    const newDriverId = e.target.value;
                    setAssignedDriverId(newDriverId);
                    const matchingOffer = selectedLoadToConfirm.inquiries?.find(
                      (inq) => inq.driverId === newDriverId
                    );
                    if (matchingOffer && Number(matchingOffer.requestedPrice) > 0) {
                      setConfirmCarrierPrice(String(matchingOffer.requestedPrice));
                    }
                  }}
                  className="w-full border border-slate-200 rounded-lg p-2.5 font-medium bg-slate-50 text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Təklif vermiş daşıyıcı/sürücü seçin...</option>
                  {(selectedLoadToConfirm.inquiries && selectedLoadToConfirm.inquiries.length > 0) ? (
                    selectedLoadToConfirm.inquiries
                      .filter((inq) => Number(inq.requestedPrice) > 0 || Boolean(inq.driverId))
                      .map((inq) => (
                        <option key={inq.id || inq.driverId} value={inq.driverId}>
                          {inq.driverName || 'Sürücü'} ({inq.driverId}) • Dartıcı: {inq.tractorPlate || 'Qeydiyyatsız'} • {inq.carrierCompanyName || 'Fərdi'} — Təklif: {Number(inq.requestedPrice) > 0 ? `${inq.requestedPrice} ${inq.currency || selectedLoadToConfirm.currency}` : 'Qiymət daxil edilməyib'}
                        </option>
                      ))
                  ) : (
                    driversList.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.driverName} ({d.id}) • Dartıcı: {d.tractorPlate} • {d.companyName}
                      </option>
                    ))
                  )}
                </select>
                <p className="text-[10px] text-slate-500 mt-1">
                  Sifariş və sürücü səfəri yalnız bu təsdiqlənmiş təklif sahibi olan sürücüyə təyin olunacaq.
                </p>
              </div>

              {/* Purchase vs Sales Prices */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-rose-50/60 p-3 rounded-xl border border-rose-100">
                  <label className="block font-bold text-rose-800 mb-1">
                    Daşıyıcı Alış Qiyməti (Xərc)
                  </label>
                  <input
                    type="number"
                    required
                    value={confirmCarrierPrice}
                    onChange={(e) => setConfirmCarrierPrice(e.target.value)}
                    className="w-full bg-white border border-rose-200 rounded-lg p-2 font-mono font-bold text-slate-900"
                  />
                  <p className="text-[10px] text-rose-600 mt-1">Sürücüyə ödəniləcək</p>
                </div>

                <div className="bg-blue-50/60 p-3 rounded-xl border border-blue-100">
                  <label className="block font-bold text-blue-800 mb-1">
                    Müştəri Satış Qiyməti (Gəlir)
                  </label>
                  <input
                    type="number"
                    required
                    value={confirmSalesPrice}
                    onChange={(e) => setConfirmSalesPrice(e.target.value)}
                    className="w-full bg-white border border-blue-200 rounded-lg p-2 font-mono font-bold text-slate-900"
                  />
                  <p className="text-[10px] text-blue-600 mt-1">Müştəriyə kəsiləcək</p>
                </div>
              </div>

              {confirmSalesPrice && confirmCarrierPrice && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-between">
                  <span className="font-semibold text-xs">Gözlənilən Marja:</span>
                  <span className="font-bold font-mono text-sm">
                    +{(parseFloat(confirmSalesPrice) - parseFloat(confirmCarrierPrice)).toLocaleString()}{' '}
                    {selectedLoadToConfirm.currency}
                  </span>
                </div>
              )}

              <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
                <strong>Diqqət:</strong> Təsdiq edildikdən sonra yük <strong>Təsdiq</strong> statusuna keçəcək və parametrləri kilitlənəcək. Şirkət üçün rəsmi Sifariş, sürücü üçün isə əlaqəli Səfər yaradılacaq.
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setConfirmModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Ləğv et
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs cursor-pointer"
                >
                  Təsdiqlə və Sifariş Yarat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Requirement 6: Explanation Modal when No Offers Exist for Confirmation */}
      {noOffersAlertModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-sm w-full p-6 animate-in fade-in zoom-in-95 text-center">
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto mb-3">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 mb-1">Təsdiq üçün Təklif Mövcud Deyil</h3>
            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              <strong>{noOffersAlertModal.loadRef}</strong> nömrəli yük üzrə heç bir daşıyıcı təklifi daxil olmayıb. Yük yalnız daxil olmuş təkliflərdən biri seçildikdə təsdiqlənə bilər.
            </p>
            <button
              type="button"
              onClick={() => setNoOffersAlertModal(null)}
              className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition cursor-pointer"
            >
              Anladım
            </button>
          </div>
        </div>
      )}

      {/* Requirement 8: Simple Confirmation Dialog when selecting "Ləğv" */}
      {cancelConfirmModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-sm w-full p-6 animate-in fade-in zoom-in-95 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center mx-auto mb-3">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 mb-1">Yükü Ləğv Etmək İstəyirsiniz?</h3>
            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              <strong>{cancelConfirmModal.load.referenceNumber}</strong> nömrəli yük &quot;Ləğv&quot; statusuna keçəcək və Sürücü Tətbiqindən dərhal çıxarılacaq.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCancelConfirmModal(null)}
                className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition cursor-pointer"
              >
                İmtina
              </button>
              <button
                type="button"
                onClick={() => {
                  const loadToCancel = cancelConfirmModal.load;
                  setCancelConfirmModal(null);
                  updateSingleLoadStatus(loadToCancel.id, 'Ləğv');
                  fetch(`/api/admin/loads/${loadToCancel.id}/archive`, { method: 'POST' }).catch(console.error);
                }}
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl transition cursor-pointer"
              >
                Bəli, Ləğv et
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
