import { pgTable, text, serial, timestamp, boolean, doublePrecision, integer } from 'drizzle-orm/pg-core';

// 1. Users & Authentication
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase UID or local ID
  phone: text('phone').notNull().unique(),
  email: text('email'),
  role: text('role').default('driver').notNull(), // 'driver' | 'admin' | 'dispatcher' | 'accountant'
  passwordHash: text('password_hash'),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const adminProfiles = pgTable('admin_profiles', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull(),
  fullName: text('full_name').notNull(),
  department: text('department').notNull(),
  permissionsJson: text('permissions_json').notNull(),
});

// 2. Carrier Companies & Customers
export const carrierCompanies = pgTable('carrier_companies', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  taxId: text('tax_id').notNull(),
  contactPerson: text('contact_person').notNull(),
  phone: text('phone').notNull(),
  email: text('email'),
  country: text('country').notNull(),
  address: text('address'),
  isVerified: boolean('is_verified').default(true).notNull(),
});

export const customers = pgTable('customers', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  taxId: text('tax_id').notNull(),
  country: text('country').default('Azərbaycan').notNull(),
  city: text('city').default('Bakı').notNull(),
  billingAddress: text('billing_address'),
  contactPerson: text('contact_person'),
  contactPhone: text('contact_phone').notNull(),
  email: text('email'),
  status: text('status').default('ACTIVE').notNull(),
  paymentTermsDays: integer('payment_terms_days').default(30).notNull(),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const customerContacts = pgTable('customer_contacts', {
  id: text('id').primaryKey(),
  customerId: text('customer_id').notNull(),
  name: text('name').notNull(),
  role: text('role'),
  phone: text('phone').notNull(),
  email: text('email'),
  isPrimary: boolean('is_primary').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 3. Drivers & Fleet Telemetry
export const drivers = pgTable('drivers', {
  id: text('id').primaryKey(), // e.g. 'DRV-99401'
  userId: text('user_id').notNull(),
  carrierCompanyId: text('carrier_company_id'),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  phone: text('phone').notNull(),
  email: text('email'),
  birthDate: text('birth_date'),
  avatarUrl: text('avatar_url'),
  idNumber: text('id_number'),
  licenseNumber: text('license_number'),
  licenseCategories: text('license_categories'), // Comma-separated: 'B, C, CE'
  licenseExpiry: text('license_expiry'),
  ownsVehicle: boolean('owns_vehicle').default(false).notNull(),
  availability: text('availability').default('BOSH').notNull(), // 'BOSH' | 'DOLU' | 'TEZLIKLE'
  availabilityUpdatedAt: text('availability_updated_at'),
  lastGpsLat: doublePrecision('last_gps_lat'),
  lastGpsLng: doublePrecision('last_gps_lng'),
  lastGpsCity: text('last_gps_city'),
  lastGpsCountry: text('last_gps_country'),
  gpsUpdatedAt: text('gps_updated_at'),
  gpsPermissionGranted: boolean('gps_permission_granted').default(true).notNull(),
  gpsActive: boolean('gps_active').default(true).notNull(),
  referralCode: text('referral_code'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const vehicles = pgTable('vehicles', {
  id: text('id').primaryKey(), // e.g. 'TRC-101', 'TRL-201'
  driverId: text('driver_id').notNull(),
  vehicleType: text('vehicle_type').notNull(), // 'TRACTOR' | 'TRAILER'
  plateNumber: text('plate_number').notNull(),
  brand: text('brand'),
  model: text('model'),
  year: integer('year'),
  country: text('country'),
  techInfo: text('tech_info'),
  trailerType: text('trailer_type'), // 'curtain' | 'refrigerated' | 'flatbed' etc.
  capacityCbm: doublePrecision('capacity_cbm'),
  maxCargoWeightTons: doublePrecision('max_cargo_weight_tons'),
  specifications: text('specifications'),
});

export const vehicleDocuments = pgTable('vehicle_documents', {
  id: text('id').primaryKey(),
  driverId: text('driver_id').notNull(),
  vehicleId: text('vehicle_id'),
  documentType: text('document_type').notNull(),
  name: text('name').notNull(),
  fileUrl: text('file_url').notNull(),
  fileSize: text('file_size').notNull(),
  uploadDate: text('upload_date').notNull(),
  verified: boolean('verified').default(true).notNull(),
});

// 4. Transport Operations: Loads & Inquiries
export const loads = pgTable('loads', {
  id: text('id').primaryKey(),
  referenceNumber: text('reference_number').notNull().unique(),
  customerId: text('customer_id'),
  customerContactId: text('customer_contact_id'),
  customerContactName: text('customer_contact_name'),
  customerContactPhone: text('customer_contact_phone'),
  originCity: text('origin_city').notNull(),
  originCountry: text('origin_country').notNull(),
  originAddress: text('origin_address'),
  destCity: text('dest_city').notNull(),
  destCountry: text('dest_country').notNull(),
  destAddress: text('dest_address'),
  cargoName: text('cargo_name').notNull(),
  cargoWeightTons: doublePrecision('cargo_weight_tons').notNull(),
  shipmentModel: text('shipment_model').default('FTL').notNull(), // 'FTL' | 'VOLUME'
  cbmVolume: doublePrecision('cbm_volume'),
  loadingDate: text('loading_date').notNull(),
  unloadingDate: text('unloading_date'),
  requiredTrailerType: text('required_trailer_type').notNull(),
  temperatureRequirement: text('temperature_requirement'),
  cargoSpecifications: text('cargo_specifications'),
  specialRequirements: text('special_requirements'),
  instructions: text('instructions'),
  status: text('status').default('active').notNull(), // 'active' | 'inquired' | 'booked'
  adminLifecycleStatus: text('admin_lifecycle_status').default('Yeni yük').notNull(), // 'Yeni yük' | 'Qiymətləndirilən' | 'Təsdiq' | 'Ləğv'
  targetPrice: doublePrecision('target_price'),
  currency: text('currency').default('EUR').notNull(),
  salesPrice: doublePrecision('sales_price'),
  salesCurrency: text('sales_currency').default('EUR'),
  quoteMessage: text('quote_message'),
  isLocked: boolean('is_locked').default(false).notNull(),
  confirmedDriverId: text('confirmed_driver_id'),
  createdAt: text('created_at').notNull(),
});

export const loadInquiries = pgTable('load_inquiries', {
  id: text('id').primaryKey(),
  loadId: text('load_id').notNull(),
  loadRef: text('load_ref').notNull(),
  driverId: text('driver_id').notNull(),
  driverName: text('driver_name').notNull(),
  requestedPrice: doublePrecision('requested_price'),
  currency: text('currency').default('EUR').notNull(),
  message: text('message'),
  status: text('status').default('submitted').notNull(), // 'submitted' | 'under_review' | 'replied'
  createdAt: text('created_at').notNull(),
});

// 5. Orders & Financial Breakdown
export const orders = pgTable('orders', {
  id: text('id').primaryKey(),
  referenceNumber: text('reference_number').notNull().unique(),
  loadId: text('load_id'),
  tripId: text('trip_id'),
  customerId: text('customer_id'),
  carrierId: text('carrier_id'),
  driverId: text('driver_id'),
  originCity: text('origin_city').notNull(),
  originCountry: text('origin_country').notNull(),
  destinationCity: text('destination_city').notNull(),
  destinationCountry: text('destination_country').notNull(),
  cargoName: text('cargo_name').notNull(),
  cargoWeightTons: doublePrecision('cargo_weight_tons').notNull(),
  agreedCommercialPrice: doublePrecision('agreed_commercial_price').notNull(), // Admin sale price to customer
  agreedPriceCurrency: text('agreed_price_currency').default('EUR').notNull(),
  carrierPurchasePrice: doublePrecision('carrier_purchase_price'), // Purchase cost from carrier
  carrierPriceCurrency: text('carrier_price_currency').default('EUR'),
  status: text('status').default('assigned').notNull(), // 'pending' | 'assigned' | 'in_transit' | 'completed' | 'cancelled'
  adminLifecycleStatus: text('admin_lifecycle_status').default('Planned').notNull(), // 'Planned' | 'In Progress' | 'Unloading' | 'Awaiting Payment' | 'Completed'
  orderDate: text('order_date').notNull(),
  dispatcherName: text('dispatcher_name').notNull(),
  specialInstructions: text('special_instructions'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const orderFinancialLines = pgTable('order_financial_lines', {
  id: text('id').primaryKey(),
  orderId: text('order_id').notNull(),
  lineType: text('line_type').notNull(), // 'SALES_BASE' | 'SALES_EXTRA' | 'PURCHASE_BASE' | 'PURCHASE_EXTRA'
  description: text('description').notNull(),
  amount: doublePrecision('amount').notNull(),
  currency: text('currency').default('EUR').notNull(),
  invoiceId: text('invoice_id'), // Referenced when documented in an invoice
  createdAt: timestamp('created_at').defaultNow(),
});

export const internalOrderExpenses = pgTable('internal_order_expenses', {
  id: text('id').primaryKey(),
  orderId: text('order_id').notNull(),
  expenseType: text('expense_type').notNull(), // 'TAX_WITHHOLDING' | 'ESTIMATED_BANK_FEE' | 'INTERNAL_ADJUSTMENT'
  description: text('description').notNull(),
  amount: doublePrecision('amount').notNull(),
  currency: text('currency').default('EUR').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 6. Invoices, Line Items & Payments
export const invoices = pgTable('invoices', {
  id: text('id').primaryKey(),
  invoiceNumber: text('invoice_number').notNull().unique(),
  orderId: text('order_id').notNull(),
  invoiceType: text('invoice_type').notNull(), // 'SALES' | 'PURCHASE'
  counterpartyType: text('counterparty_type').notNull(), // 'CUSTOMER' | 'CARRIER' | 'SUPPLIER'
  counterpartyId: text('counterparty_id'),
  counterpartyName: text('counterparty_name').notNull(),
  subtotalAmount: doublePrecision('subtotal_amount').notNull(),
  taxAmount: doublePrecision('tax_amount').default(0).notNull(),
  totalAmount: doublePrecision('total_amount').notNull(),
  paidAmount: doublePrecision('paid_amount').default(0).notNull(),
  currency: text('currency').default('EUR').notNull(),
  status: text('status').default('UNPAID').notNull(), // 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'CANCELLED'
  issueDate: text('issue_date').notNull(),
  dueDate: text('due_date').notNull(),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const invoiceItems = pgTable('invoice_items', {
  id: text('id').primaryKey(),
  invoiceId: text('invoice_id').notNull(),
  orderFinancialLineId: text('order_financial_line_id'),
  description: text('description').notNull(),
  quantity: doublePrecision('quantity').default(1).notNull(),
  unitPrice: doublePrecision('unit_price').notNull(),
  totalPrice: doublePrecision('total_price').notNull(),
  currency: text('currency').default('EUR').notNull(),
});

export const invoicePayments = pgTable('invoice_payments', {
  id: text('id').primaryKey(),
  invoiceId: text('invoice_id').notNull(),
  paymentDate: text('payment_date').notNull(),
  amount: doublePrecision('amount').notNull(),
  currency: text('currency').default('EUR').notNull(),
  paymentMethod: text('payment_method').default('BANK_TRANSFER').notNull(), // 'BANK_TRANSFER' | 'CASH'
  bankAccountId: text('bank_account_id'),
  referenceNo: text('reference_no'),
  recordedBy: text('recorded_by'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const invoiceVersions = pgTable('invoice_versions', {
  id: text('id').primaryKey(),
  invoiceId: text('invoice_id').notNull(),
  versionNumber: integer('version_number').notNull(),
  changesJson: text('changes_json').notNull(),
  modifiedBy: text('modified_by'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 7. Driver Trips & Operational Expenses
export const trips = pgTable('trips', {
  id: text('id').primaryKey(),
  referenceNumber: text('reference_number').notNull().unique(),
  driverId: text('driver_id').notNull(),
  orderId: text('order_id'), // Optional link to an Order
  originCity: text('origin_city').notNull(),
  originCountry: text('origin_country').notNull(),
  destinationCity: text('destination_city').notNull(),
  destinationCountry: text('destination_country').notNull(),
  cargoName: text('cargo_name').notNull(),
  cargoWeightTons: doublePrecision('cargo_weight_tons').notNull(),
  temperatureRequirement: text('temperature_requirement'),
  driverTripPrice: doublePrecision('driver_trip_price').notNull(), // Driver's own price
  driverPriceCurrency: text('driver_price_currency').default('EUR').notNull(),
  status: text('status').default('planned').notNull(), // 'planned' | 'in_progress' | 'completed' | 'cancelled'
  plannedLoadingDate: text('planned_loading_date').notNull(),
  completedDate: text('completed_date'),
  cancelledDate: text('cancelled_date'),
  originalPlannedPrice: doublePrecision('original_planned_price'),
  actualCancelledRevenue: doublePrecision('actual_cancelled_revenue'),
  cancellationReason: text('cancellation_reason'),
  notes: text('notes'),
  createdAt: text('created_at').notNull(),
});

export const driverExpenses = pgTable('driver_expenses', {
  id: text('id').primaryKey(),
  driverId: text('driver_id').notNull(),
  tripId: text('trip_id'), // Null for TYPE B GENERAL
  type: text('type').notNull(), // 'TRIP_SPECIFIC' | 'GENERAL'
  category: text('category').notNull(), // 'fuel' | 'toll' | 'parking' | 'insurance' etc.
  amount: doublePrecision('amount').notNull(),
  currency: text('currency').default('AZN').notNull(),
  date: text('date').notNull(),
  description: text('description'),
  receiptName: text('receipt_name'),
  receiptUrl: text('receipt_url'),
  createdAt: text('created_at').notNull(),
});

// 8. Bank Accounts & Accounting Ledger
export const bankAccounts = pgTable('bank_accounts', {
  id: text('id').primaryKey(),
  accountName: text('account_name').notNull(),
  accountNumber: text('account_number').notNull(),
  bankName: text('bank_name').notNull(),
  currency: text('currency').default('AZN').notNull(),
  balance: doublePrecision('balance').default(0).notNull(),
  accountType: text('account_type').default('BANK').notNull(), // 'BANK' | 'CASH'
});

export const ledgerTransactions = pgTable('ledger_transactions', {
  id: text('id').primaryKey(),
  bankAccountId: text('bank_account_id').notNull(),
  transactionType: text('transaction_type').notNull(), // 'INCOME' | 'EXPENSE' | 'TRANSFER'
  amount: doublePrecision('amount').notNull(),
  currency: text('currency').default('AZN').notNull(),
  relatedInvoicePaymentId: text('related_invoice_payment_id'),
  category: text('category').notNull(),
  description: text('description').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 9. Document Attachments, Requests, Messages & Audit Logs
export const orderDocuments = pgTable('order_documents', {
  id: text('id').primaryKey(),
  orderId: text('order_id').notNull(),
  docType: text('doc_type').notNull(), // 'CMR' | 'INVOICE' | 'DELIVERY_ACT' | 'CUSTOMS' | 'OTHER'
  name: text('name').notNull(),
  fileUrl: text('file_url').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const adminRequests = pgTable('admin_requests', {
  id: text('id').primaryKey(),
  requestType: text('request_type').notNull(), // 'REGISTRATION' | 'PROFILE_CHANGE' | 'MESSAGE' | 'LOAD_INQUIRY'
  driverId: text('driver_id').notNull(),
  driverName: text('driver_name').notNull(),
  category: text('category'),
  fieldTitle: text('field_title'),
  oldValue: text('old_value'),
  newValue: text('new_value'),
  newDocumentName: text('new_document_name'),
  status: text('status').default('pending').notNull(), // 'pending' | 'approved' | 'rejected'
  adminNote: text('admin_note'),
  detailsJson: text('details_json'),
  submittedAt: text('submitted_at').notNull(),
  reviewedAt: text('reviewed_at'),
});

export const driverMessages = pgTable('driver_messages', {
  id: text('id').primaryKey(),
  driverId: text('driver_id').notNull(),
  driverName: text('driver_name').notNull(),
  type: text('type').notNull(), // 'load_request' | 'contact_admin' | 'emergency'
  message: text('message').notNull(),
  locationShared: boolean('location_shared').default(false).notNull(),
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  locationAddress: text('location_address'),
  status: text('status').default('sent').notNull(), // 'sent' | 'read' | 'resolved'
  createdAt: text('created_at').notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: text('id').primaryKey(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull(),
  action: text('action').notNull(), // 'CREATE' | 'UPDATE' | 'DELETE' | 'STATUS_CHANGE' | 'PAYMENT'
  performedBy: text('performed_by').notNull(),
  changeDetailsJson: text('change_details_json').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const driverRatings = pgTable('driver_ratings', {
  id: text('id').primaryKey(),
  driverId: text('driver_id').notNull(),
  orderId: text('order_id'),
  tripId: text('trip_id'),
  score: integer('score').notNull(),
  review: text('review'),
  ratedBy: text('rated_by').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const vehicleBrands = pgTable('vehicle_brands', {
  id: text('id').primaryKey(),
  name: text('name').notNull().unique(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const referralCodes = pgTable('referral_codes', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  ownerName: text('owner_name').notNull(),
  note: text('note'),
  isActive: boolean('is_active').default(true).notNull(),
  usageCount: integer('usage_count').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const companySettings = pgTable('company_settings', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  legalName: text('legal_name').notNull(),
  taxId: text('tax_id'),
  phone: text('phone'),
  email: text('email'),
  country: text('country').default('Azərbaycan').notNull(),
  city: text('city').default('Bakı').notNull(),
  address: text('address'),
  website: text('website'),
  updatedAt: timestamp('updated_at').defaultNow(),
});
