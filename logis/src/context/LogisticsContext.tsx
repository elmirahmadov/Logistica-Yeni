/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { createContext, useContext, useState, useMemo, useEffect } from 'react';
import {
  Driver,
  Load,
  LoadInquiry,
  Order,
  Trip,
  Expense,
  ExpenseCategory,
  ProfileChangeRequest,
  DriverAdminMessage,
  DriverAvailability,
  TripStatus,
  Currency,
} from '../types';
import { convertToAZN } from '../services/currency';

interface LogisticsContextType {
  driver: Driver;
  loads: Load[];
  orders: Order[];
  trips: Trip[];
  expenses: Expense[];
  inquiries: LoadInquiry[];
  messages: DriverAdminMessage[];
  changeRequests: ProfileChangeRequest[];
  
  // Financial metrics
  totalRevenueAZN: number;
  completedTripRevenueAZN: number;
  cancelledTripRevenueAZN: number;
  completedTripExpensesAZN: number;
  cancelledTripExpensesAZN: number;
  finishedTripExpensesAZN: number;
  generalExpensesAZN: number;
  totalExpensesAZN: number;
  netEarningsAZN: number;
  pendingTripExpensesAZN: number;

  // Actions
  updateAvailability: (status: DriverAvailability) => void;
  updateGpsLocation: (city: string, country: string, lat: number, lng: number) => void;
  toggleGpsPermission: () => void;
  submitLoadInquiry: (loadId: string, requestedPrice?: number, currency?: Currency, message?: string) => void;
  createTrip: (tripData: Omit<Trip, 'id' | 'referenceNumber' | 'driverId' | 'createdAt'>) => Trip;
  updateTripStatus: (tripId: string, status: TripStatus) => void;
  cancelTrip: (
    tripId: string,
    actualRevenue: number,
    additionalExpense?: {
      amount: number;
      currency: Currency;
      category: ExpenseCategory;
      description?: string;
      receiptName?: string;
    },
    cancellationReason?: string
  ) => void;
  updateTripPrice: (tripId: string, price: number, currency: Currency) => void;
  updateTripDetails: (tripId: string, details: Partial<Trip>) => void;
  addExpense: (expenseData: Omit<Expense, 'id' | 'driverId' | 'createdAt'>) => void;
  deleteExpense: (expenseId: string) => void;
  sendAdminMessage: (type: DriverAdminMessage['type'], message: string, includeLocation: boolean) => void;
  submitProfileChangeRequest: (
    category: ProfileChangeRequest['category'],
    fieldTitle: string,
    oldValue: string,
    newValue: string,
    documentName?: string
  ) => void;
  updateDirectContactInfo: (phone: string, email?: string) => void;

  // Session & Isolation Actions
  reloadDriverData: (explicitDriverId?: string) => Promise<void>;
  clearDriverState: () => void;

  // Admin Simulation Actions (For previewing future admin panel)
  adminApproveChangeRequest: (requestId: string) => void;
  adminRejectChangeRequest: (requestId: string, note?: string) => void;
}

const initialDriver: Driver = {
  id: 'DRV-99401',
  userId: 'USR-8812',
  firstName: 'Rəşad',
  lastName: 'Əliyev',
  phone: '+994 50 214 88 42',
  email: 'rashad.aliyev@caspianfreight.az',
  birthDate: '1986-04-12',
  avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
  idNumber: 'AZE 17482910',
  idDocuments: [
    {
      id: 'DOC-ID-01',
      name: 'sexsiyyet_vesiqesi_on.jpg',
      type: 'id_card_front',
      fileUrl: '#',
      fileSize: '1.8 MB',
      uploadDate: '2025-01-10',
      verified: true,
    },
    {
      id: 'DOC-ID-02',
      name: 'sexsiyyet_vesiqesi_arxa.jpg',
      type: 'id_card_back',
      fileUrl: '#',
      fileSize: '1.9 MB',
      uploadDate: '2025-01-10',
      verified: true,
    },
  ],
  licenseNumber: 'AZ 994821',
  licenseCategories: ['B', 'C', 'CE'],
  licenseExpiry: '2029-08-15',
  licenseDocuments: [
    {
      id: 'DOC-LIC-01',
      name: 'suruculuk_vesiqesi_on.pdf',
      type: 'driver_license_front',
      fileUrl: '#',
      fileSize: '2.4 MB',
      uploadDate: '2025-01-10',
      verified: true,
    },
  ],
  tractor: {
    id: 'TRC-101',
    plateNumber: '99-JH-412',
    brand: 'Volvo',
    model: 'FH 500 Globetrotter XL',
    year: 2021,
    country: 'Azərbaycan (AZ)',
    type: 'TIR Yəhərli Dartıcı (4x2)',
    techInfo: 'Euro 6, 500 a.g., I-Shift avtomat ötürücü',
    documents: [
      {
        id: 'DOC-TRC-01',
        name: 'dartici_texpasport.pdf',
        type: 'tractor_tech_passport',
        fileUrl: '#',
        fileSize: '3.1 MB',
        uploadDate: '2025-01-10',
        verified: true,
      },
    ],
  },
  trailer: {
    id: 'TRL-201',
    plateNumber: '99-ZA-814',
    type: 'curtain',
    capacityCbm: 92,
    maxCargoWeightTons: 24.5,
    specifications: 'Schmitz Cargobull tentli yarımqoşqu, Code XL sertifikatlı',
    documents: [
      {
        id: 'DOC-TRL-01',
        name: 'qosqu_texpasport.pdf',
        type: 'trailer_tech_passport',
        fileUrl: '#',
        fileSize: '2.8 MB',
        uploadDate: '2025-01-10',
        verified: true,
      },
      {
        id: 'DOC-TRL-02',
        name: 'cmr_sigorta_2026.pdf',
        type: 'cmr_insurance',
        fileUrl: '#',
        fileSize: '1.5 MB',
        uploadDate: '2026-01-05',
        verified: true,
      },
    ],
  },
  ownsVehicle: false,
  carrierCompany: {
    id: 'CMP-701',
    companyName: 'Caspian Freight Logistics MMC',
    country: 'Azərbaycan',
    taxNumber: '1403829101',
    contactPerson: 'Kamran Məmmədov (Baş Menecer)',
    phone: '+994 12 498 70 80',
    documents: [
      {
        id: 'DOC-CMP-01',
        name: 'sirket_dovlet_reyestri.pdf',
        type: 'company_registration',
        fileUrl: '#',
        fileSize: '4.2 MB',
        uploadDate: '2024-11-20',
        verified: true,
      },
    ],
  },
  availability: 'BOSH',
  availabilityUpdatedAt: '2026-11-02 08:30',
  lastGpsLocation: {
    latitude: 39.9928,
    longitude: 49.3789,
    city: 'Bakı (Ələt Beynəlxalq Limanı)',
    country: 'Azərbaycan',
  },
  gpsUpdatedAt: '2026-11-02 09:15',
  gpsPermissionGranted: true,
  gpsActive: true,
};

const initialLoads: Load[] = [
  {
    id: 'LOD-AZ-901',
    referenceNumber: 'YUK-2026-901',
    originCity: 'Bakı',
    originCountry: 'Azərbaycan',
    destinationCity: 'Tbilisi',
    destinationCountry: 'Gürcüstan',
    cargoName: 'Sənaye kabelləri və transformator hissələri',
    cargoWeightTons: 22.0,
    loadingDate: '2026-11-04',
    unloadingDate: '2026-11-06',
    requiredTrailerType: 'curtain',
    cargoSpecifications: 'Taxta barabanlarda kabel, üst və yan yüklənmə tələb olunur',
    instructions: 'Gömrük rəsmiləşdirilməsi Qırmızı Körpü məntəqəsində həyata keçiriləcək.',
    status: 'active',
    createdAt: '2026-11-01',
  },
  {
    id: 'LOD-AZ-902',
    referenceNumber: 'YUK-2026-902',
    originCity: 'Gəncə',
    originCountry: 'Azərbaycan',
    destinationCity: 'Poti',
    destinationCountry: 'Gürcüstan',
    cargoName: 'Kənd təsərrüfatı malları (Nar və Şirələr)',
    cargoWeightTons: 18.5,
    loadingDate: '2026-11-05',
    unloadingDate: '2026-11-07',
    requiredTrailerType: 'refrigerated',
    temperatureRequirement: '+4°C sabit rejim',
    cargoSpecifications: 'Avropa standartlı paletlərdə, termometr qeydiyyat cihazı aktiv olmalıdır.',
    instructions: 'Poti Dəniz Limanında birbaşa konteyner terminalına təhvil.',
    status: 'active',
    createdAt: '2026-11-01',
  },
  {
    id: 'LOD-AZ-903',
    referenceNumber: 'YUK-2026-903',
    originCity: 'Sumqayıt',
    originCountry: 'Azərbaycan',
    destinationCity: 'İstanbul (Tuzla)',
    destinationCountry: 'Türkiyə',
    cargoName: 'Polimer qranullar və kimyəvi xammal',
    cargoWeightTons: 21.0,
    loadingDate: '2026-11-06',
    unloadingDate: '2026-11-10',
    requiredTrailerType: 'curtain',
    cargoSpecifications: 'Big-Bag torbalarda paletsiz yükləmə, TIR kəmərləri mütləqdir.',
    instructions: 'Sarp sərhəd keçid məntəqəsi vasitəsilə tranzit daşıma.',
    status: 'active',
    createdAt: '2026-11-02',
  },
  {
    id: 'LOD-AZ-904',
    referenceNumber: 'YUK-2026-904',
    originCity: 'Aktau',
    originCountry: 'Qazaxıstan',
    destinationCity: 'Bakı',
    destinationCountry: 'Azərbaycan',
    cargoName: 'Metal borular və prokat konstruksiyalar',
    cargoWeightTons: 24.0,
    loadingDate: '2026-11-08',
    unloadingDate: '2026-11-11',
    requiredTrailerType: 'flatbed',
    cargoSpecifications: 'Uzunluğu 12 metr borular, taxta dayaqlar tələb olunur.',
    instructions: 'Bərə (Parom) vasitəsilə Xəzər dənizindən Bakı Limanına keçid.',
    status: 'active',
    createdAt: '2026-11-02',
  },
];

const initialTrips: Trip[] = [
  {
    id: 'TRP-2026-042',
    referenceNumber: 'SFR-2026-042',
    driverId: 'DRV-99401',
    orderId: 'ORD-2026-072',
    originCity: 'Bakı',
    originCountry: 'Azərbaycan',
    destinationCity: 'Batumi',
    destinationCountry: 'Gürcüstan',
    cargoName: 'Tikinti armaturu və polad vallar',
    cargoWeightTons: 21.5,
    driverTripPrice: 1950,
    driverPriceCurrency: 'EUR',
    status: 'completed',
    plannedLoadingDate: '2026-10-24',
    completedDate: '2026-10-28',
    notes: 'Səfər vaxtında və heç bir gecikmə olmadan tamamlandı.',
    createdAt: '2026-10-22',
  },
  {
    id: 'TRP-2026-045',
    referenceNumber: 'SFR-2026-045',
    driverId: 'DRV-99401',
    orderId: 'ORD-2026-081',
    originCity: 'Bakı',
    originCountry: 'Azərbaycan',
    destinationCity: 'Tbilisi',
    destinationCountry: 'Gürcüstan',
    cargoName: 'Ağır sənaye avadanlıqları',
    cargoWeightTons: 20.0,
    driverTripPrice: 1750,
    driverPriceCurrency: 'EUR',
    status: 'in_progress',
    plannedLoadingDate: '2026-11-01',
    notes: 'Qırmızı Körpü sərhəd-keçid məntəqəsinə yaxınlaşır.',
    createdAt: '2026-10-31',
  },
  {
    id: 'TRP-2026-048',
    referenceNumber: 'SFR-2026-048',
    driverId: 'DRV-99401',
    orderId: 'ORD-2026-094',
    originCity: 'Sumqayıt',
    originCountry: 'Azərbaycan',
    destinationCity: 'Poti',
    destinationCountry: 'Gürcüstan',
    cargoName: 'Kimyəvi reaktivlər (Təhlükəsiz)',
    cargoWeightTons: 19.0,
    driverTripPrice: 1600,
    driverPriceCurrency: 'EUR',
    status: 'planned',
    plannedLoadingDate: '2026-11-07',
    notes: 'Yüklənmə Sumqayıt Kimya Sənaye Parkında planlaşdırılıb.',
    createdAt: '2026-11-02',
  },
  {
    id: 'TRP-2026-039',
    referenceNumber: 'SFR-2026-039',
    driverId: 'DRV-99401',
    originCity: 'Bakı',
    originCountry: 'Azərbaycan',
    destinationCity: 'Gəncə',
    destinationCountry: 'Azərbaycan',
    cargoName: 'Tikinti qarışıqları və fasad boyaları',
    cargoWeightTons: 16.0,
    driverTripPrice: 850,
    originalPlannedPrice: 850,
    actualCancelledRevenue: 200, // Actual cancellation compensation received
    driverPriceCurrency: 'AZN',
    status: 'cancelled',
    plannedLoadingDate: '2026-10-18',
    cancelledDate: '2026-10-19',
    cancellationReason: 'Sifarişçi tərəfindən yüklənmə məntəqəsində anbar problemləri səbəbindən daşıma ləğv edildi.',
    notes: '200 AZN ləğv kompensasiyası ödənildi.',
    createdAt: '2026-10-16',
  },
];

const initialOrders: Order[] = [
  {
    id: 'ORD-2026-072',
    referenceNumber: 'SIF-2026-072',
    tripId: 'TRP-2026-042',
    originCity: 'Bakı',
    originCountry: 'Azərbaycan',
    destinationCity: 'Batumi',
    destinationCountry: 'Gürcüstan',
    cargoName: 'Tikinti armaturu və polad vallar',
    cargoWeightTons: 21.5,
    agreedCommercialPrice: 2600, // Admin contract price
    agreedPriceCurrency: 'EUR',
    status: 'completed',
    orderDate: '2026-10-23',
    dispatcherName: 'Eldar Rzayev',
    specialInstructions: 'Müştəri ilə boşaldılmadan 4 saat əvvəl əlaqə saxlanılmalıdır.',
  },
  {
    id: 'ORD-2026-081',
    referenceNumber: 'SIF-2026-081',
    tripId: 'TRP-2026-045',
    originCity: 'Bakı',
    originCountry: 'Azərbaycan',
    destinationCity: 'Tbilisi',
    destinationCountry: 'Gürcüstan',
    cargoName: 'Ağır sənaye avadanlıqları',
    cargoWeightTons: 20.0,
    agreedCommercialPrice: 2400, // Admin contract price
    agreedPriceCurrency: 'EUR',
    status: 'in_transit',
    orderDate: '2026-10-31',
    dispatcherName: 'Eldar Rzayev',
    specialInstructions: 'Tbilisidə qəbul məntəqəsi: Lilo Terminal.',
  },
  {
    id: 'ORD-2026-094',
    referenceNumber: 'SIF-2026-094',
    tripId: 'TRP-2026-048',
    originCity: 'Sumqayıt',
    originCountry: 'Azərbaycan',
    destinationCity: 'Poti',
    destinationCountry: 'Gürcüstan',
    cargoName: 'Kimyəvi reaktivlər (Təhlükəsiz)',
    cargoWeightTons: 19.0,
    agreedCommercialPrice: 2100, // Admin contract price
    agreedPriceCurrency: 'EUR',
    status: 'assigned',
    orderDate: '2026-11-02',
    dispatcherName: 'Nigar Səfərova',
    specialInstructions: 'Sənədlər Sumqayıt zavodunda sürücüyə təhvil veriləcək.',
  },
];

const initialExpenses: Expense[] = [
  // Type A: Belongs to COMPLETED trip TRP-2026-042 (Eligible for financial summary)
  {
    id: 'EXP-101',
    driverId: 'DRV-99401',
    tripId: 'TRP-2026-042',
    type: 'TRIP_SPECIFIC',
    category: 'fuel',
    amount: 450,
    currency: 'AZN',
    date: '2026-10-24',
    description: 'SOCAR Ələt YDM: Dizel yanacağı 500L',
    receiptName: 'socar_qebz_elet.jpg',
    createdAt: '2026-10-24',
  },
  {
    id: 'EXP-102',
    driverId: 'DRV-99401',
    tripId: 'TRP-2026-042',
    type: 'TRIP_SPECIFIC',
    category: 'toll',
    amount: 60, // Converted rate representation
    currency: 'AZN',
    date: '2026-10-26',
    description: 'Gürcüstan Şərq-Qərb magistral yol rüsumu (Toll Road)',
    receiptName: 'georgia_toll_receipt.pdf',
    createdAt: '2026-10-26',
  },
  {
    id: 'EXP-103',
    driverId: 'DRV-99401',
    tripId: 'TRP-2026-042',
    type: 'TRIP_SPECIFIC',
    category: 'parking',
    amount: 35,
    currency: 'AZN',
    date: '2026-10-27',
    description: 'Batumi Limanı Mühafizə olunan TIR dayanacağı (2 gün)',
    receiptName: 'batumi_parking_check.jpg',
    createdAt: '2026-10-27',
  },

  // Type A: Belongs to IN_PROGRESS trip TRP-2026-045 (Visible in list, pending summary inclusion)
  {
    id: 'EXP-104',
    driverId: 'DRV-99401',
    tripId: 'TRP-2026-045',
    type: 'TRIP_SPECIFIC',
    category: 'fuel',
    amount: 380,
    currency: 'AZN',
    date: '2026-11-01',
    description: 'SOCAR Şəmkir YDM: Dizel yanacağı 420L',
    receiptName: 'shamkir_dizel_cek.jpg',
    createdAt: '2026-11-01',
  },
  {
    id: 'EXP-105',
    driverId: 'DRV-99401',
    tripId: 'TRP-2026-045',
    type: 'TRIP_SPECIFIC',
    category: 'customs',
    amount: 85,
    currency: 'AZN',
    date: '2026-11-02',
    description: 'Qırmızı Körpü sərhəd keçid rəsmiləşdirilməsi və sanitariya',
    receiptName: 'serhed_rusum_qebz.pdf',
    createdAt: '2026-11-02',
  },

  // Type A: Belongs to PLANNED trip TRP-2026-048 (Visible in list, pending summary inclusion)
  {
    id: 'EXP-106',
    driverId: 'DRV-99401',
    tripId: 'TRP-2026-048',
    type: 'TRIP_SPECIFIC',
    category: 'other',
    amount: 50,
    currency: 'AZN',
    date: '2026-11-02',
    description: 'Reys öncəsi təhlükəsizlik təlimatı və xüsusi marşrut icazəsi',
    receiptName: 'marsrut_icaze_formasi.pdf',
    createdAt: '2026-11-02',
  },

  // Type A: Belongs to CANCELLED trip TRP-2026-039 (Included in financial summary)
  {
    id: 'EXP-107',
    driverId: 'DRV-99401',
    tripId: 'TRP-2026-039',
    type: 'TRIP_SPECIFIC',
    category: 'fuel',
    amount: 70,
    currency: 'AZN',
    date: '2026-10-19',
    description: 'Yüklənmə məntəqəsinə gediş-dönüş yanacaq sərfi (Ləğv olunmuş reys)',
    receiptName: 'socar_legv_yanacaq.jpg',
    createdAt: '2026-10-19',
  },

  // Type B: General Expenses (Always included in main financial summary)
  {
    id: 'EXP-201',
    driverId: 'DRV-99401',
    type: 'GENERAL',
    category: 'vehicle_loan',
    amount: 850,
    currency: 'AZN',
    date: '2026-10-15',
    description: 'Volvo Financial Services: Avtomobil lizinq aylığı',
    receiptName: 'vfs_lizing_odenis_oktyabr.pdf',
    createdAt: '2026-10-15',
  },
  {
    id: 'EXP-202',
    driverId: 'DRV-99401',
    type: 'GENERAL',
    category: 'general_repairs',
    amount: 420,
    currency: 'AZN',
    date: '2026-10-18',
    description: 'Volvo Bakı Servis: Motor yağı, hava və yanacaq filterlərinin dəyişdirilməsi',
    receiptName: 'volvo_servis_invoys_412.pdf',
    createdAt: '2026-10-18',
  },
  {
    id: 'EXP-203',
    driverId: 'DRV-99401',
    type: 'GENERAL',
    category: 'insurance',
    amount: 250,
    currency: 'AZN',
    date: '2026-10-01',
    description: 'Paşa Sığorta: Beynəlxalq Yaşıl Kart və CMR Sığortası aylıq payı',
    receiptName: 'pasa_sigorta_cmr.pdf',
    createdAt: '2026-10-01',
  },
];

const initialChangeRequests: ProfileChangeRequest[] = [
  {
    id: 'REQ-301',
    driverId: 'DRV-99401',
    driverName: 'Rəşad Əliyev',
    category: 'license',
    fieldTitle: 'Sürücülük vəsiqəsi kateqoriyası',
    oldValue: 'B, C, CE',
    newValue: 'B, C, CE, D (Avtobus daşıyıcılığı əlavə edildi)',
    newDocumentName: 'yeni_suruculuk_vesiqesi.pdf',
    status: 'pending',
    submittedAt: '2026-11-01 14:20',
  },
];

const LogisticsContext = createContext<LogisticsContextType | undefined>(undefined);

export const LogisticsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [driver, setDriver] = useState<Driver>(initialDriver);
  const [loads, setLoads] = useState<Load[]>(initialLoads);
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [trips, setTrips] = useState<Trip[]>(initialTrips);
  const [expenses, setExpenses] = useState<Expense[]>(initialExpenses);
  const [inquiries, setInquiries] = useState<LoadInquiry[]>([]);
  const [messages, setMessages] = useState<DriverAdminMessage[]>([]);
  const [changeRequests, setChangeRequests] = useState<ProfileChangeRequest[]>(initialChangeRequests);

  // Clear driver state on logout
  const clearDriverState = () => {
    setDriver({
      id: '',
      userId: '',
      firstName: '',
      lastName: '',
      phone: '',
      email: '',
      birthDate: '',
      avatarUrl: '',
      idNumber: '',
      idDocuments: [],
      licenseNumber: '',
      licenseCategories: ['B', 'C', 'CE'],
      licenseExpiry: '',
      licenseDocuments: [],
      tractor: {
        id: '',
        plateNumber: '',
        brand: '',
        model: '',
        year: 2022,
        country: 'Azərbaycan',
        type: 'TIR Yəhərli Dartıcı',
        techInfo: '',
        documents: [],
      },
      trailer: {
        id: '',
        plateNumber: '',
        type: 'curtain',
        capacityCbm: 92,
        maxCargoWeightTons: 24,
        specifications: '',
        documents: [],
      },
      ownsVehicle: false,
      availability: 'BOSH',
      availabilityUpdatedAt: '',
      lastGpsLocation: {
        latitude: 40.4093,
        longitude: 49.8671,
        city: 'Bakı',
        country: 'Azərbaycan',
      },
      gpsUpdatedAt: '',
      gpsPermissionGranted: true,
      gpsActive: true,
    });
    setTrips([]);
    setExpenses([]);
    setChangeRequests([]);
  };

  // Reload data for currently authenticated driver or specific driver
  const reloadDriverData = async (explicitDriverId?: string) => {
    try {
      const activeDriverId = explicitDriverId || localStorage.getItem('azlogistics_active_driver_id') || '';
      const activePhone = localStorage.getItem('azlogistics_driver_phone') || '';
      const token = localStorage.getItem('azlogistics_token') || '';

      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      if (activeDriverId) headers['x-driver-id'] = activeDriverId;
      if (activePhone) headers['x-user-id'] = activePhone;

      const profileUrl = activeDriverId
        ? `/api/driver/profile?driverId=${encodeURIComponent(activeDriverId)}`
        : activePhone
        ? `/api/driver/profile?phone=${encodeURIComponent(activePhone)}`
        : '/api/driver/profile';

      const tripsUrl = activeDriverId ? `/api/trips?driverId=${encodeURIComponent(activeDriverId)}` : '/api/trips';
      const expUrl = activeDriverId ? `/api/expenses?driverId=${encodeURIComponent(activeDriverId)}` : '/api/expenses';

      const [profRes, loadsRes, ordersRes, tripsRes, expRes, reqRes, msgRes] = await Promise.all([
        fetch(profileUrl, { headers }),
        fetch('/api/loads', { headers }),
        fetch('/api/orders', { headers }),
        fetch(tripsUrl, { headers }),
        fetch(expUrl, { headers }),
        fetch('/api/requests', { headers }),
        fetch('/api/messages', { headers }),
      ]);

      if (profRes.ok) {
        const profileData = await profRes.json();
        if (profileData?.id) setDriver(profileData);
      }
      if (loadsRes.ok) {
        const loadsData = await loadsRes.json();
        if (Array.isArray(loadsData)) setLoads(loadsData);
      }
      if (ordersRes.ok) {
        const ordersData = await ordersRes.json();
        if (Array.isArray(ordersData)) setOrders(ordersData);
      }
      if (tripsRes.ok) {
        const tripsData = await tripsRes.json();
        if (Array.isArray(tripsData)) setTrips(tripsData);
      }
      if (expRes.ok) {
        const expData = await expRes.json();
        if (Array.isArray(expData)) setExpenses(expData);
      }
      if (reqRes.ok) {
        const reqData = await reqRes.json();
        if (Array.isArray(reqData)) setChangeRequests(reqData);
      }
      if (msgRes.ok) {
        const msgData = await msgRes.json();
        if (Array.isArray(msgData)) setMessages(msgData);
      }
    } catch (err) {
      console.warn('Backend sync failed:', err);
    }
  };

  // Initial PostgreSQL backend data sync
  useEffect(() => {
    reloadDriverData();
  }, []);

  // 1. Driver Availability
  const updateAvailability = (status: DriverAvailability) => {
    const now = new Date();
    const formatted = `${now.toISOString().split('T')[0]} ${now.toTimeString().slice(0, 5)}`;
    setDriver((prev) => ({
      ...prev,
      availability: status,
      availabilityUpdatedAt: formatted,
    }));
    fetch('/api/driver/availability', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ availability: status }),
    }).catch((err) => console.error('Failed to sync availability to server:', err));
  };

  // 2. GPS Location
  const updateGpsLocation = (city: string, country: string, lat: number, lng: number) => {
    const now = new Date();
    const formatted = `${now.toISOString().split('T')[0]} ${now.toTimeString().slice(0, 5)}`;
    setDriver((prev) => ({
      ...prev,
      lastGpsLocation: { city, country, latitude: lat, longitude: lng },
      gpsUpdatedAt: formatted,
    }));
    fetch('/api/driver/location', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ city, country, latitude: lat, longitude: lng }),
    }).catch((err) => console.error('Failed to sync location to server:', err));
  };

  const toggleGpsPermission = () => {
    setDriver((prev) => ({
      ...prev,
      gpsPermissionGranted: !prev.gpsPermissionGranted,
      gpsActive: !prev.gpsPermissionGranted,
    }));
  };

  // 3. Load Inquiries
  const submitLoadInquiry = (
    loadId: string,
    requestedPrice?: number,
    currency: Currency = 'EUR',
    message?: string
  ) => {
    const targetLoad = loads.find((l) => l.id === loadId);
    if (!targetLoad) return;

    const newInquiry: LoadInquiry = {
      id: `INQ-${Date.now().toString().slice(-5)}`,
      loadId,
      loadRef: targetLoad.referenceNumber,
      driverId: driver.id,
      driverName: `${driver.firstName} ${driver.lastName}`,
      requestedPrice,
      currency,
      message,
      status: 'submitted',
      createdAt: new Date().toISOString().split('T')[0],
    };

    setInquiries((prev) => [newInquiry, ...prev]);

    // Update load status indicator
    setLoads((prev) =>
      prev.map((l) => (l.id === loadId ? { ...l, status: 'inquired' } : l))
    );

    fetch('/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newInquiry),
    }).catch((err) => console.error('Failed to sync inquiry to server:', err));
  };

  // 4. Trips
  const createTrip = (tripData: Omit<Trip, 'id' | 'referenceNumber' | 'driverId' | 'createdAt'>): Trip => {
    const randomNum = Math.floor(100 + Math.random() * 900);
    const newTrip: Trip = {
      ...tripData,
      id: `TRP-2026-${randomNum}`,
      referenceNumber: `SFR-2026-${randomNum}`,
      driverId: driver.id,
      createdAt: new Date().toISOString().split('T')[0],
    };

    setTrips((prev) => [newTrip, ...prev]);

    fetch('/api/trips', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newTrip),
    }).catch((err) => console.error('Failed to sync new trip to server:', err));

    return newTrip;
  };

  const updateTripStatus = (tripId: string, status: TripStatus) => {
    const now = new Date().toISOString().split('T')[0];
    setTrips((prev) =>
      prev.map((trip) => {
        if (trip.id === tripId) {
          return {
            ...trip,
            status,
            completedDate: status === 'completed' ? now : trip.completedDate,
            cancelledDate: status === 'cancelled' ? now : trip.cancelledDate,
          };
        }
        return trip;
      })
    );

    // If trip is linked to an order, reflect corresponding order status
    const targetTrip = trips.find((t) => t.id === tripId);
    if (targetTrip && targetTrip.orderId) {
      setOrders((prev) =>
        prev.map((ord) => {
          if (ord.id === targetTrip.orderId) {
            let orderStatus: Order['status'] = ord.status;
            if (status === 'completed') orderStatus = 'completed';
            else if (status === 'in_progress') orderStatus = 'in_transit';
            else if (status === 'planned') orderStatus = 'assigned';
            else if (status === 'cancelled') orderStatus = 'cancelled';
            return { ...ord, status: orderStatus };
          }
          return ord;
        })
      );
    }

    fetch(`/api/trips/${tripId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    }).catch((err) => console.error('Failed to sync trip status to server:', err));
  };

  // Cancel trip with actual revenue received and optional additional cancellation expense
  const cancelTrip = (
    tripId: string,
    actualRevenue: number,
    additionalExpense?: {
      amount: number;
      currency: Currency;
      category: ExpenseCategory;
      description?: string;
      receiptName?: string;
    },
    cancellationReason?: string
  ) => {
    const now = new Date().toISOString().split('T')[0];

    setTrips((prev) =>
      prev.map((trip) => {
        if (trip.id === tripId) {
          return {
            ...trip,
            status: 'cancelled',
            cancelledDate: now,
            originalPlannedPrice: trip.originalPlannedPrice ?? trip.driverTripPrice,
            actualCancelledRevenue: actualRevenue,
            cancellationReason: cancellationReason || trip.cancellationReason,
          };
        }
        return trip;
      })
    );

    // If there is an additional cancellation expense, append to expenses
    if (additionalExpense && additionalExpense.amount > 0) {
      const newExp: Expense = {
        id: `EXP-${Date.now().toString().slice(-5)}`,
        driverId: driver.id,
        tripId: tripId,
        type: 'TRIP_SPECIFIC',
        category: additionalExpense.category,
        amount: additionalExpense.amount,
        currency: additionalExpense.currency,
        date: now,
        description: additionalExpense.description || 'Səfərin ləğvi zamanı yaranan əlavə xərc',
        receiptName: additionalExpense.receiptName,
        createdAt: now,
      };
      setExpenses((prev) => [newExp, ...prev]);
    }

    // If linked to an order, update order status to cancelled
    const targetTrip = trips.find((t) => t.id === tripId);
    if (targetTrip && targetTrip.orderId) {
      setOrders((prev) =>
        prev.map((ord) =>
          ord.id === targetTrip.orderId ? { ...ord, status: 'cancelled' } : ord
        )
      );
    }

    fetch(`/api/trips/${tripId}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actualRevenue, cancellationReason, additionalExpense }),
    }).catch((err) => console.error('Failed to sync trip cancellation to server:', err));
  };

  // Crucial requirement: Updating trip price only updates Trip.driverTripPrice, NEVER overwrites Order.agreedCommercialPrice!
  const updateTripPrice = (tripId: string, price: number, currency: Currency) => {
    setTrips((prev) =>
      prev.map((trip) =>
        trip.id === tripId
          ? { ...trip, driverTripPrice: price, driverPriceCurrency: currency }
          : trip
      )
    );

    fetch(`/api/trips/${tripId}/price`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price, currency }),
    }).catch((err) => console.error('Failed to sync trip price to server:', err));
  };

  const updateTripDetails = (tripId: string, details: Partial<Trip>) => {
    setTrips((prev) =>
      prev.map((trip) => (trip.id === tripId ? { ...trip, ...details } : trip))
    );
  };

  // 5. Expenses
  const addExpense = (expenseData: Omit<Expense, 'id' | 'driverId' | 'createdAt'>) => {
    const newExpense: Expense = {
      ...expenseData,
      id: `EXP-${Date.now().toString().slice(-5)}`,
      driverId: driver.id,
      createdAt: new Date().toISOString().split('T')[0],
    };

    setExpenses((prev) => [newExpense, ...prev]);

    fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newExpense),
    }).catch((err) => console.error('Failed to sync expense to server:', err));
  };

  const deleteExpense = (expenseId: string) => {
    setExpenses((prev) => prev.filter((exp) => exp.id !== expenseId));
    fetch(`/api/expenses/${expenseId}`, {
      method: 'DELETE',
    }).catch((err) => console.error('Failed to delete expense on server:', err));
  };

  // 6. Admin Messages & Quick Requests
  const sendAdminMessage = (
    type: DriverAdminMessage['type'],
    message: string,
    includeLocation: boolean
  ) => {
    const newMsg: DriverAdminMessage = {
      id: `MSG-${Date.now().toString().slice(-5)}`,
      driverId: driver.id,
      driverName: `${driver.firstName} ${driver.lastName}`,
      type,
      message,
      locationShared: includeLocation && driver.gpsPermissionGranted,
      latitude: includeLocation && driver.gpsPermissionGranted ? driver.lastGpsLocation.latitude : undefined,
      longitude: includeLocation && driver.gpsPermissionGranted ? driver.lastGpsLocation.longitude : undefined,
      locationAddress: includeLocation && driver.gpsPermissionGranted
        ? `${driver.lastGpsLocation.city}, ${driver.lastGpsLocation.country}`
        : undefined,
      status: 'sent',
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
    };

    setMessages((prev) => [newMsg, ...prev]);

    fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newMsg),
    }).catch((err) => console.error('Failed to sync message to server:', err));
  };

  // 7. Profile Updates & Moderation Flow
  const updateDirectContactInfo = (phone: string, email?: string) => {
    setDriver((prev) => ({
      ...prev,
      phone,
      email: email || prev.email,
    }));

    fetch('/api/driver/contact', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, email }),
    }).catch((err) => console.error('Failed to sync contact to server:', err));
  };

  const submitProfileChangeRequest = (
    category: ProfileChangeRequest['category'],
    fieldTitle: string,
    oldValue: string,
    newValue: string,
    documentName?: string
  ) => {
    const newRequest: ProfileChangeRequest = {
      id: `REQ-${Date.now().toString().slice(-4)}`,
      driverId: driver.id,
      driverName: `${driver.firstName} ${driver.lastName}`,
      category,
      fieldTitle,
      oldValue,
      newValue,
      newDocumentName: documentName,
      status: 'pending',
      submittedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
    };

    setChangeRequests((prev) => [newRequest, ...prev]);

    const token = localStorage.getItem('azlogistics_token') || '';
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (driver.id) headers['x-driver-id'] = driver.id;

    fetch('/api/requests', {
      method: 'POST',
      headers,
      body: JSON.stringify(newRequest),
    }).catch((err) => console.error('Failed to sync change request to server:', err));
  };

  // Admin actions
  const adminApproveChangeRequest = (requestId: string) => {
    const req = changeRequests.find((r) => r.id === requestId);
    if (!req) return;

    // Apply change to driver record upon approval
    setDriver((prev) => {
      const updated = { ...prev };
      if (req.category === 'license') {
        if (req.fieldTitle.includes('kateqoriya') || req.fieldTitle.includes('kategoriya')) {
          updated.licenseCategories = req.newValue.split(',').map((c) => c.trim());
        } else if (req.fieldTitle.includes('nömrə') || req.fieldTitle.includes('nomer')) {
          updated.licenseNumber = req.newValue;
        }
      } else if (req.category === 'tractor') {
        const title = (req.fieldTitle || '').toLowerCase();
        if (title.includes('model') || title.includes('marka')) {
          updated.tractor = { ...updated.tractor, model: req.newValue };
        } else {
          updated.tractor = { ...updated.tractor, plateNumber: req.newValue };
        }
      } else if (req.category === 'trailer') {
        const title = (req.fieldTitle || '').toLowerCase();
        if (title.includes('tip') || title.includes('type')) {
          updated.trailer = { ...updated.trailer, type: req.newValue as any };
        } else {
          updated.trailer = { ...updated.trailer, plateNumber: req.newValue };
        }
      }
      return updated;
    });

    setChangeRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: 'approved',
              reviewedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
            }
          : r
      )
    );

    fetch(`/api/requests/${requestId}/approve`, {
      method: 'POST',
    })
      .then(() => {
        reloadDriverData();
      })
      .catch((err) => console.error('Failed to approve request on server:', err));
  };

  const adminRejectChangeRequest = (requestId: string, note?: string) => {
    setChangeRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: 'rejected',
              adminNote: note ?? 'Sənəd tələblərə cavab vermir və ya oxunmur.',
              reviewedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
            }
          : r
      )
    );

    fetch(`/api/requests/${requestId}/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note }),
    })
      .then(() => {
        reloadDriverData();
      })
      .catch((err) => console.error('Failed to reject request on server:', err));
  };

  // -------------------------------------------------------------
  // COMPUTED FINANCIAL METRICS
  // Total Revenue = Completed Trip Revenue + Actual Cancelled Trip Revenue
  // Total Expenses = Completed Trip Expenses + Cancelled Trip Expenses + General Expenses
  // Earnings = Total Revenue - Total Expenses
  // -------------------------------------------------------------
  const {
    totalRevenueAZN,
    completedTripRevenueAZN,
    cancelledTripRevenueAZN,
    completedTripExpensesAZN,
    cancelledTripExpensesAZN,
    finishedTripExpensesAZN,
    generalExpensesAZN,
    totalExpensesAZN,
    netEarningsAZN,
    pendingTripExpensesAZN,
  } = useMemo(() => {
    // 1. Completed trips revenue
    const completedTrips = trips.filter((t) => t.status === 'completed');
    const compRevAZN = completedTrips.reduce((sum, trip) => {
      return sum + convertToAZN(trip.driverTripPrice, trip.driverPriceCurrency);
    }, 0);

    // 2. Actual cancelled trips revenue
    const cancelledTrips = trips.filter((t) => t.status === 'cancelled');
    const cancRevAZN = cancelledTrips.reduce((sum, trip) => {
      const revenue = trip.actualCancelledRevenue ?? 0;
      return sum + convertToAZN(revenue, trip.driverPriceCurrency);
    }, 0);

    // Total Revenue = Completed Trip Revenue + Actual Cancelled Trip Revenue
    const totRevAZN = compRevAZN + cancRevAZN;

    const completedTripIds = new Set(completedTrips.map((t) => t.id));
    const cancelledTripIds = new Set(cancelledTrips.map((t) => t.id));

    // 3. Expenses breakdown
    let compExpAZN = 0;
    let cancExpAZN = 0;
    let pendingTripExpAZN = 0;
    let genExpAZN = 0;

    expenses.forEach((exp) => {
      const aznAmount = convertToAZN(exp.amount, exp.currency);

      if (exp.type === 'GENERAL') {
        genExpAZN += aznAmount;
      } else if (exp.type === 'TRIP_SPECIFIC' && exp.tripId) {
        if (completedTripIds.has(exp.tripId)) {
          compExpAZN += aznAmount;
        } else if (cancelledTripIds.has(exp.tripId)) {
          cancExpAZN += aznAmount;
        } else {
          // Planned or In progress -> pending inclusion
          pendingTripExpAZN += aznAmount;
        }
      }
    });

    const finExpAZN = compExpAZN + cancExpAZN;

    // Total Expenses = Completed Trip Expenses + Cancelled Trip Expenses + General Expenses
    const totExpAZN = finExpAZN + genExpAZN;

    // Earnings = Total Revenue - Total Expenses
    const netAZN = totRevAZN - totExpAZN;

    return {
      totalRevenueAZN: Number(totRevAZN.toFixed(2)),
      completedTripRevenueAZN: Number(compRevAZN.toFixed(2)),
      cancelledTripRevenueAZN: Number(cancRevAZN.toFixed(2)),
      completedTripExpensesAZN: Number(compExpAZN.toFixed(2)),
      cancelledTripExpensesAZN: Number(cancExpAZN.toFixed(2)),
      finishedTripExpensesAZN: Number(finExpAZN.toFixed(2)),
      generalExpensesAZN: Number(genExpAZN.toFixed(2)),
      totalExpensesAZN: Number(totExpAZN.toFixed(2)),
      netEarningsAZN: Number(netAZN.toFixed(2)),
      pendingTripExpensesAZN: Number(pendingTripExpAZN.toFixed(2)),
    };
  }, [trips, expenses]);

  return (
    <LogisticsContext.Provider
      value={{
        driver,
        loads,
        orders,
        trips,
        expenses,
        inquiries,
        messages,
        changeRequests,
        totalRevenueAZN,
        completedTripRevenueAZN,
        cancelledTripRevenueAZN,
        completedTripExpensesAZN,
        cancelledTripExpensesAZN,
        finishedTripExpensesAZN,
        generalExpensesAZN,
        totalExpensesAZN,
        netEarningsAZN,
        pendingTripExpensesAZN,
        updateAvailability,
        updateGpsLocation,
        toggleGpsPermission,
        submitLoadInquiry,
        createTrip,
        updateTripStatus,
        cancelTrip,
        updateTripPrice,
        updateTripDetails,
        addExpense,
        deleteExpense,
        sendAdminMessage,
        submitProfileChangeRequest,
        updateDirectContactInfo,
        adminApproveChangeRequest,
        adminRejectChangeRequest,
        reloadDriverData,
        clearDriverState,
      }}
    >
      {children}
    </LogisticsContext.Provider>
  );
};

export function useLogistics() {
  const context = useContext(LogisticsContext);
  if (!context) {
    throw new Error('useLogistics must be used within a LogisticsProvider');
  }
  return context;
}
