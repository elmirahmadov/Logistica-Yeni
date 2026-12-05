/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Language = 'az' | 'ru' | 'en';

export type DriverAvailability = 'BOSH' | 'DOLU' | 'TEZLIKLE';

export type TrailerType =
  | 'curtain'        // Tent / Curtain-side
  | 'refrigerated'   // Soyuduculu / Ref
  | 'flatbed'        // Açıq bortlu / Flatbed
  | 'lowbed'         // Tral / Lowbed
  | 'container'      // Konteyner daşıyıcı
  | 'other';         // Digər

export type TripStatus =
  | 'planned'        // Planlaşdırılıb
  | 'in_progress'    // Davam edir
  | 'completed'      // Tamamlandı
  | 'cancelled';     // Ləğv edildi

export type OrderStatus =
  | 'pending'        // Gözləmədə
  | 'assigned'       // Təhkim edilib
  | 'in_transit'     // Yolda
  | 'completed'      // Çatdırılıb / Tamamlandı
  | 'cancelled';     // İmtina edilib

export type ExpenseType =
  | 'TRIP_SPECIFIC'  // Type A: Müəyyən səfərə aid xərc
  | 'GENERAL';        // Type B: Ümumi / Avtomobil əməliyyat xərci

export type ExpenseCategory =
  | 'fuel'           // Yanacaq
  | 'toll'           // Ödənişli yollar
  | 'parking'        // Parkinq
  | 'repairs_trip'   // Səfər zamanı təmir
  | 'per_diem'       // Sürücü ezamiyyət / yemək
  | 'vehicle_loan'   // Lizinq / Kredit ödənişi
  | 'general_repairs'// Ümumi təmir və ehtiyat hissələri
  | 'owner_payout'   // Avtomobil sahibinə ödəniş
  | 'insurance'      // Sığorta (KASKO/İcbari)
  | 'customs'        // Gömrük rüsumları
  | 'fines'          // Cərimələr
  | 'other';         // Digər

export type Currency = 'AZN' | 'EUR' | 'USD' | 'RUB' | 'TRY';

export type DocumentType =
  | 'id_card_front'
  | 'id_card_back'
  | 'driver_license_front'
  | 'driver_license_back'
  | 'tractor_tech_passport'
  | 'trailer_tech_passport'
  | 'cmr_insurance'
  | 'company_registration'
  | 'receipt_image'
  | 'other';

export interface DocumentRecord {
  id: string;
  name: string;
  type: DocumentType;
  fileUrl: string;
  fileSize: string;
  uploadDate: string;
  verified: boolean;
}

export interface UserAccount {
  id: string;
  phone: string;
  email?: string;
  role: 'driver' | 'carrier_manager' | 'admin';
  createdAt: string;
}

export interface CarrierCompany {
  id: string;
  companyName: string;
  country: string;
  taxNumber: string; // VÖEN
  contactPerson: string;
  phone: string;
  documents: DocumentRecord[];
}

export interface TractorTruck {
  id: string;
  plateNumber: string;
  brand: string;
  model: string;
  year: number;
  country: string;
  type: string;
  techInfo?: string;
  documents: DocumentRecord[];
}

export interface Trailer {
  id: string;
  plateNumber: string;
  type: TrailerType;
  capacityCbm: number;
  maxCargoWeightTons: number;
  specifications?: string;
  documents: DocumentRecord[];
}

export interface Driver {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  birthDate: string;
  avatarUrl: string;
  idNumber: string; // FİN / Ş.V. nömrəsi
  idDocuments: DocumentRecord[];
  
  // Driving Info
  licenseNumber: string;
  licenseCategories: string[];
  licenseExpiry: string;
  licenseDocuments: DocumentRecord[];
  
  // Tractor & Trailer
  tractor: TractorTruck;
  trailer: Trailer;
  
  // Ownership
  ownsVehicle: boolean;
  carrierCompany?: CarrierCompany;
  
  // Live Status & GPS
  availability: DriverAvailability;
  availabilityUpdatedAt: string;
  lastGpsLocation: {
    latitude: number;
    longitude: number;
    city: string;
    country: string;
  };
  gpsUpdatedAt: string;
  gpsPermissionGranted: boolean;
  gpsActive: boolean;
}

export interface Load {
  id: string;
  referenceNumber: string;
  originCity: string;
  originCountry: string;
  destinationCity: string;
  destinationCountry: string;
  cargoName: string;
  cargoWeightTons: number;
  loadingDate: string;
  unloadingDate?: string;
  requiredTrailerType: TrailerType;
  temperatureRequirement?: string;
  cargoSpecifications?: string;
  instructions?: string;
  status: 'active' | 'inquired' | 'booked';
  createdAt: string;
}

export interface LoadInquiry {
  id: string;
  loadId: string;
  loadRef: string;
  driverId: string;
  driverName: string;
  requestedPrice?: number;
  currency: Currency;
  message?: string;
  status: 'submitted' | 'under_review' | 'replied';
  createdAt: string;
}

export interface Trip {
  id: string;
  referenceNumber: string;
  driverId: string;
  orderId?: string; // If linked to an order
  originCity: string;
  originCountry: string;
  destinationCity: string;
  destinationCountry: string;
  cargoName: string;
  cargoWeightTons: number;
  temperatureRequirement?: string;
  driverTripPrice: number; // Driver's price (independent of admin commercial price)
  driverPriceCurrency: Currency;
  status: TripStatus;
  plannedLoadingDate: string;
  completedDate?: string;
  cancelledDate?: string;
  originalPlannedPrice?: number; // Preserved planned price for cancelled trips
  actualCancelledRevenue?: number; // Actual revenue/compensation received upon cancellation
  cancellationReason?: string;
  notes?: string;
  createdAt: string;
}

export interface Order {
  id: string;
  referenceNumber: string;
  loadId?: string;
  tripId?: string; // Linked trip reference
  originCity: string;
  originCountry: string;
  destinationCity: string;
  destinationCountry: string;
  cargoName: string;
  cargoWeightTons: number;
  agreedCommercialPrice: number; // Administrator's commercial price
  agreedPriceCurrency: Currency;
  status: OrderStatus;
  orderDate: string;
  dispatcherName: string;
  specialInstructions?: string;
}

export interface Expense {
  id: string;
  driverId: string;
  tripId?: string; // Present for Type A (Trip-specific), null for Type B (General)
  type: ExpenseType;
  category: ExpenseCategory;
  amount: number;
  currency: Currency;
  date: string;
  description?: string;
  receiptUrl?: string;
  receiptName?: string;
  createdAt: string;
}

export interface ProfileChangeRequest {
  id: string;
  driverId: string;
  driverName: string;
  category: 'license' | 'tractor' | 'trailer' | 'documents';
  fieldTitle: string;
  oldValue: string;
  newValue: string;
  newDocumentUrl?: string;
  newDocumentName?: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
  reviewedAt?: string;
  adminNote?: string;
}

export interface DriverAdminMessage {
  id: string;
  driverId: string;
  driverName: string;
  type: 'load_request' | 'contact_admin' | 'emergency';
  message: string;
  locationShared: boolean;
  latitude?: number;
  longitude?: number;
  locationAddress?: string;
  status: 'sent' | 'read' | 'resolved';
  createdAt: string;
}
