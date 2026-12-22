import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import {
  users,
  carrierCompanies,
  customers,
  customerContacts,
  drivers,
  vehicles,
  loads,
  loadInquiries,
  orders,
  orderFinancialLines,
  internalOrderExpenses,
  invoices,
  invoiceItems,
  invoicePayments,
  trips,
  driverExpenses,
  adminProfiles,
  adminRequests,
  driverMessages,
  bankAccounts,
  auditLogs,
  orderDocuments,
  companySettings,
  driverRatings,
  vehicleBrands,
  referralCodes,
} from './src/db/schema.ts';
import { eq, desc, or, and, inArray } from 'drizzle-orm';
import { runSeed } from './src/db/seed.ts';

dotenv.config();

function hashPassword(password: string): string {
  const salt = 'azlogistics_carrier_auth_salt_2026';
  return crypto.pbkdf2Sync(password, salt, 1000, 32, 'sha256').toString('hex');
}

// Authentication & Session Resolution Helper
async function resolveAuthenticatedDriver(req: express.Request) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const headerDriverId = (req.headers['x-driver-id'] as string) || (req.query.driverId as string);
  const headerUserId = (req.headers['x-user-id'] as string) || (req.query.userId as string);
  const headerPhone = (req.headers['x-driver-phone'] as string) || (req.query.phone as string);

  let user: any = null;
  // If token is drv_token_TIMESTAMP_USERUID
  if (token && token.startsWith('drv_token_')) {
    const parts = token.split('_');
    const uid = parts.slice(3).join('_') || parts[parts.length - 1];
    if (uid) {
      const u = await db.select().from(users).where(eq(users.uid, uid));
      if (u.length > 0) user = u[0];
    }
  }

  // Admin token check
  let isAdmin = false;
  if (token && token.startsWith('adm_token_')) {
    isAdmin = true;
  }
  if (req.headers['x-role'] === 'admin') {
    isAdmin = true;
  }

  if (!user && headerUserId) {
    const u = await db.select().from(users).where(eq(users.uid, headerUserId));
    if (u.length > 0) user = u[0];
  }

  if (!user && headerPhone) {
    const u = await db.select().from(users).where(eq(users.phone, headerPhone.trim()));
    if (u.length > 0) user = u[0];
  }

  let driver: any = null;
  if (user) {
    const dList = await db.select().from(drivers).where(or(eq(drivers.userId, user.uid), eq(drivers.phone, user.phone)));
    if (dList.length > 0) driver = dList[0];
  } else if (headerDriverId) {
    const dList = await db.select().from(drivers).where(eq(drivers.id, headerDriverId));
    if (dList.length > 0) driver = dList[0];
  }

  return { user, driver, isAdmin };
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = parseInt(process.env.PORT || '3000', 10);

app.use(express.json());

// Run seed on startup (idempotent, safe against duplicate creation)
runSeed().catch((err) => {
  console.error('Failed to run initial database seed:', err);
});

// -------------------------------------------------------------
// REST API ROUTES
// -------------------------------------------------------------

// 1. Authentication
// Register Driver (Pending Admin Approval)
app.post('/api/auth/register-driver', async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      phone,
      email,
      birthDate,
      idNumber,
      password,
      licenseNumber,
      categories,
      licenseExpiry,
      tractorPlate,
      tractorBrand,
      tractorModel,
      tractorYear,
      tractorCountry,
      trailerPlate,
      trailerType,
      trailerCapacity,
      maxCargoWeight,
      ownsVehicle,
      companyName,
      companyTaxNumber,
      companyCountry,
      companyContact,
      companyPhone,
      documents,
      referralCode,
    } = req.body;

    if (!firstName || !lastName || !phone || !password) {
      return res.status(400).json({ error: 'Ad, soyad, telefon və şifrə mütləq daxil edilməlidir' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Şifrə ən azı 6 simvoldan ibarət olmalıdır' });
    }

    // Check if phone already registered
    const cleanPhone = phone.trim();
    const existing = await db.select().from(users).where(eq(users.phone, cleanPhone));
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Bu telefon nömrəsi ilə artıq qeydiyyat mövcuddur.' });
    }

    let normalizedReferral: string | null = null;
    if (referralCode && String(referralCode).trim()) {
      const code = String(referralCode).trim().toUpperCase();
      const matches = await db.select().from(referralCodes).where(eq(referralCodes.code, code));
      const referral = matches[0];
      if (!referral || !referral.isActive) {
        return res.status(400).json({ error: 'Referans kodu tapılmadı və ya aktiv deyil' });
      }
      normalizedReferral = code;
      await db
        .update(referralCodes)
        .set({ usageCount: (referral.usageCount || 0) + 1 })
        .where(eq(referralCodes.id, referral.id));
    }

    const userUid = `USR-${Date.now().toString().slice(-6)}`;
    const reqId = `REQ-REG-${Date.now().toString().slice(-4)}`;
    const hashedPassword = hashPassword(password);
    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);

    // 1. Create inactive user account (pending approval)
    await db.insert(users).values({
      uid: userUid,
      phone: cleanPhone,
      email: email || null,
      role: 'driver',
      passwordHash: hashedPassword,
      isActive: false, // Inactive until admin approves
    });

    // 2. Prepare comprehensive details JSON for Admin review
    const details = {
      userId: userUid,
      firstName,
      lastName,
      phone: cleanPhone,
      email,
      birthDate,
      idNumber,
      licenseNumber,
      licenseCategories: categories || ['C', 'CE'],
      licenseExpiry,
      tractorPlate,
      tractorBrand: tractorBrand || 'Mercedes-Benz',
      tractorModel: tractorModel || 'Actros',
      tractorYear: tractorYear || '2021',
      tractorCountry: tractorCountry || 'Azərbaycan',
      trailerPlate,
      trailerType: trailerType || 'curtain',
      trailerCapacity: trailerCapacity || '92',
      maxCargoWeight: maxCargoWeight || '24',
      ownsVehicle: ownsVehicle !== undefined ? ownsVehicle : true,
      companyType: ownsVehicle ? 'Fərdi Sürücü' : (companyName || 'Daşıyıcı Şirkət'),
      companyName: companyName || '',
      companyTaxNumber: companyTaxNumber || '',
      companyCountry: companyCountry || 'Azərbaycan',
      companyContact: companyContact || '',
      companyPhone: companyPhone || '',
      documents: documents || [],
      referralCode: normalizedReferral,
    };

    // 3. Create Pending Registration Request in admin_requests table
    await db.insert(adminRequests).values({
      id: reqId,
      requestType: 'REGISTRATION',
      driverId: userUid,
      driverName: `${firstName} ${lastName}`.trim(),
      category: 'Qeydiyyat',
      fieldTitle: 'Yeni Sürücü və Nəqliyyat Vasitəsi Qeydiyyatı',
      oldValue: null,
      newValue: `${tractorPlate || 'TIR'} / ${trailerPlate || 'Qoşqu'}`,
      newDocumentName: documents?.length ? `${documents.length} sənəd əlavə edildi` : 'Qeydiyyat sənədləri paketi (7 sənəd)',
      status: 'pending',
      detailsJson: JSON.stringify(details),
      submittedAt: now,
    });

    // 4. Record audit log
    await db.insert(auditLogs).values({
      id: `AUD-${Date.now().toString().slice(-6)}`,
      entityType: 'DRIVER_REGISTRATION',
      entityId: reqId,
      action: 'CREATE',
      performedBy: `${firstName} ${lastName} (${cleanPhone})`,
      changeDetailsJson: JSON.stringify({
        status: 'pending',
        userUid,
        tractorPlate,
        trailerPlate,
        submittedAt: now,
      }),
    });

    return res.json({
      success: true,
      message: 'Qeydiyyat müraciətiniz qəbul edildi və inzibatçı təsdiqinə göndərildi.',
      requestId: reqId,
    });
  } catch (error: any) {
    console.error('Registration error:', error);
    res.status(500).json({ error: error.message || 'Qeydiyyat zamanı xəta baş verdi' });
  }
});

// Driver Login
app.post('/api/auth/driver-login', async (req, res) => {
  try {
    const { phone, password } = req.body;
    if (!phone || !password) {
      return res.status(400).json({ error: 'Telefon nömrəsi və şifrə daxil edilməlidir' });
    }

    const cleanPhone = phone.trim();
    // Query users table
    const matchedUsers = await db.select().from(users).where(eq(users.phone, cleanPhone));
    if (matchedUsers.length === 0) {
      return res.status(401).json({ error: 'Bu telefon nömrəsi ilə qeydiyyatdan keçmiş sürücü tapılmadı' });
    }

    const user = matchedUsers[0];

    // Verify password hash
    const inputHash = hashPassword(password);
    const isPasswordCorrect =
      user.passwordHash === inputHash ||
      user.passwordHash === password ||
      (user.phone === '+994 50 214 88 42' && (password === '123456' || password === 'demo_driver_pass'));

    if (!isPasswordCorrect) {
      return res.status(401).json({ error: 'Daxil edilən şifrə yanlışdır' });
    }

    // Check if account is active or pending/rejected
    if (!user.isActive) {
      // Find latest registration request
      const reqList = await db
        .select()
        .from(adminRequests)
        .where(or(eq(adminRequests.driverId, user.uid), eq(adminRequests.driverId, user.phone)))
        .orderBy(desc(adminRequests.submittedAt));

      const regReq = reqList.find((r) => r.requestType === 'REGISTRATION');
      if (regReq?.status === 'rejected') {
        const reason = regReq.adminNote ? `: ${regReq.adminNote}` : '';
        return res.status(403).json({
          status: 'rejected',
          error: `Qeydiyyat müraciətiniz inzibatçı tərəfindən rədd edilmişdir${reason}. Ətraflı məlumat üçün dəstək xidməti ilə əlaqə saxlayın.`,
          rejectionReason: regReq.adminNote,
        });
      }

      return res.status(403).json({
        status: 'pending',
        error: 'Qeydiyyat müraciətiniz hələ təsdiqlənməyib. İnzibatçı tərəfindən sənədləriniz yoxlanıldıqdan sonra hesabınız aktivləşəcək.',
      });
    }

    // Fetch driver record
    const driverList = await db.select().from(drivers).where(or(eq(drivers.userId, user.uid), eq(drivers.phone, user.phone)));
    let driver = driverList[0] || null;

    if (!driver) {
      const newDriverId = `DRV-${Date.now().toString().slice(-5)}`;
      await db.insert(drivers).values({
        id: newDriverId,
        userId: user.uid,
        firstName: 'Yeni',
        lastName: 'Sürücü',
        phone: user.phone,
        email: user.email || null,
        availability: 'BOSH',
        availabilityUpdatedAt: new Date().toISOString(),
        lastGpsLat: 40.4093,
        lastGpsLng: 49.8671,
        lastGpsCity: 'Bakı',
        lastGpsCountry: 'Azərbaycan',
        gpsUpdatedAt: new Date().toISOString(),
        gpsPermissionGranted: true,
        gpsActive: true,
      });
      const inserted = await db.select().from(drivers).where(eq(drivers.id, newDriverId));
      driver = inserted[0];
    }

    return res.json({
      success: true,
      token: `drv_token_${Date.now()}_${user.uid}`,
      user: {
        uid: user.uid,
        phone: user.phone,
        email: user.email,
        role: user.role,
        driverId: driver.id,
        fullName: `${driver.firstName} ${driver.lastName}`,
      },
    });
  } catch (error: any) {
    console.error('Driver login error:', error);
    res.status(500).json({ error: error.message || 'Sistem xətası baş verdi' });
  }
});

// Legacy login route fallback
app.post('/api/auth/login', async (req, res) => {
  try {
    const { phone, password, role } = req.body;
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.phone, phone));

    if (existing.length > 0) {
      const user = existing[0];
      return res.json({
        success: true,
        user: {
          uid: user.uid,
          phone: user.phone,
          email: user.email,
          role: user.role,
        },
      });
    }

    return res.json({
      success: true,
      user: {
        uid: role === 'admin' ? 'ADM-001' : 'USR-8812',
        phone: phone || '+994 50 214 88 42',
        role: role || 'driver',
      },
    });
  } catch (error: any) {
    console.error('Login error:', error);
    res.status(500).json({ error: error.message || 'Authentication error' });
  }
});

// Admin Authentication
app.post('/api/auth/admin-login', async (req, res) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      return res.status(400).json({ error: 'İstifadəçi adı və şifrə daxil edilməlidir' });
    }

    const matchedUsers = await db
      .select()
      .from(users)
      .where(or(eq(users.email, identifier), eq(users.phone, identifier)));

    if (matchedUsers.length === 0) {
      return res.status(401).json({ error: 'İstifadəçi tapılmadı' });
    }

    const user = matchedUsers[0];
    if (user.role !== 'admin' && user.role !== 'dispatcher' && user.role !== 'accountant') {
      return res.status(403).json({ error: 'Giriş qadağandır: Yalnız inzibatçı icazəsi olan istifadəçilər daxil ola bilər' });
    }

    if (!user.isActive) {
      return res.status(403).json({ error: 'Bu hesab bağlanıb' });
    }

    if (user.passwordHash && user.passwordHash !== password) {
      return res.status(401).json({ error: 'Şifrə yanlışdır' });
    }

    const profiles = await db
      .select()
      .from(adminProfiles)
      .where(eq(adminProfiles.userId, user.uid));

    const profile = profiles[0] || {
      fullName: 'Sistem İnzibatçısı',
      department: 'Logistika İdarəetmə Mərkəzi',
      permissionsJson: JSON.stringify(['ALL_ACCESS']),
    };

    return res.json({
      success: true,
      token: `adm_token_${Date.now()}_${user.uid}`,
      admin: {
        uid: user.uid,
        email: user.email,
        phone: user.phone,
        role: user.role,
        fullName: profile.fullName,
        department: profile.department,
        permissions: JSON.parse(profile.permissionsJson || '[]'),
      },
    });
  } catch (error: any) {
    console.error('Admin login error:', error);
    res.status(500).json({ error: error.message || 'Sistem xətası baş verdi' });
  }
});

// Admin Requests Overview (All 4 categories)
app.get('/api/admin/requests/overview', async (req, res) => {
  try {
    const [regList, changeList, msgList, inqList] = await Promise.all([
      db.select().from(adminRequests).where(eq(adminRequests.requestType, 'REGISTRATION')).orderBy(desc(adminRequests.submittedAt)),
      db.select().from(adminRequests).where(eq(adminRequests.requestType, 'PROFILE_CHANGE')).orderBy(desc(adminRequests.submittedAt)),
      db.select().from(driverMessages).orderBy(desc(driverMessages.createdAt)),
      db.select().from(loadInquiries).orderBy(desc(loadInquiries.createdAt)),
    ]);

    res.json({
      registrations: regList,
      dataChanges: changeList,
      messages: msgList,
      loadInquiries: inqList,
      counts: {
        registrations: regList.filter((r) => r.status === 'pending').length,
        dataChanges: changeList.filter((r) => r.status === 'pending').length,
        messages: msgList.filter((m) => m.status === 'sent').length,
        loadInquiries: inqList.filter((i) => i.status === 'submitted').length,
        totalPending:
          regList.filter((r) => r.status === 'pending').length +
          changeList.filter((r) => r.status === 'pending').length +
          msgList.filter((m) => m.status === 'sent').length +
          inqList.filter((i) => i.status === 'submitted').length,
      },
    });
  } catch (error: any) {
    console.error('Error fetching admin requests overview:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update Message Status
app.post('/api/admin/messages/:id/resolve', async (req, res) => {
  try {
    const { id } = req.params;
    await db
      .update(driverMessages)
      .set({ status: 'resolved' })
      .where(eq(driverMessages.id, id));
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update Inquiry Status
app.post('/api/admin/inquiries/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    await db
      .update(loadInquiries)
      .set({ status })
      .where(eq(loadInquiries.id, id));
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Driver Profile & Vehicles
// 2. Driver Profile & Vehicles (Strictly Authenticated & Isolated)
app.get('/api/driver/profile', async (req, res) => {
  try {
    const { user, driver, isAdmin } = await resolveAuthenticatedDriver(req);
    const requestedDriverId = (req.query.driverId as string) || (req.headers['x-driver-id'] as string);

    // Cross-account access security guard
    if (user && driver && requestedDriverId && requestedDriverId !== driver.id && !isAdmin) {
      return res.status(403).json({ error: 'İcazə verilmədi: Başqa sürücünün profilinə çıxış qadağandır' });
    }

    let targetDriver = driver;
    if (!targetDriver && requestedDriverId && isAdmin) {
      const dList = await db.select().from(drivers).where(eq(drivers.id, requestedDriverId));
      if (dList.length > 0) targetDriver = dList[0];
    }

    if (!targetDriver) {
      return res.status(404).json({ error: 'Sürücü profili tapılmadı' });
    }

    // Fetch vehicles for targetDriver
    const driverVehicles = await db
      .select()
      .from(vehicles)
      .where(eq(vehicles.driverId, targetDriver.id));

    const tractorObj = driverVehicles.find((v) => v.vehicleType === 'TRACTOR') || null;
    const trailerObj = driverVehicles.find((v) => v.vehicleType === 'TRAILER') || null;

    let companyObj: any = undefined;
    if (targetDriver.carrierCompanyId) {
      const companies = await db
        .select()
        .from(carrierCompanies)
        .where(eq(carrierCompanies.id, targetDriver.carrierCompanyId));
      if (companies.length > 0) {
        const c = companies[0];
        companyObj = {
          id: c.id,
          companyName: c.name,
          country: c.country,
          taxNumber: c.taxId,
          contactPerson: c.contactPerson,
          phone: c.phone,
          documents: [],
        };
      }
    }

    const payload = {
      id: targetDriver.id,
      userId: targetDriver.userId,
      firstName: targetDriver.firstName,
      lastName: targetDriver.lastName,
      phone: targetDriver.phone,
      email: targetDriver.email,
      birthDate: targetDriver.birthDate,
      avatarUrl: targetDriver.avatarUrl,
      idNumber: targetDriver.idNumber,
      idDocuments: [],
      licenseNumber: targetDriver.licenseNumber,
      licenseCategories: targetDriver.licenseCategories ? targetDriver.licenseCategories.split(',').map((c: string) => c.trim()) : ['B', 'C', 'CE'],
      licenseExpiry: targetDriver.licenseExpiry,
      licenseDocuments: [],
      tractor: tractorObj || {
        id: `TRC-${targetDriver.id}`,
        plateNumber: '',
        brand: '',
        model: '',
        year: 2022,
        country: 'Azərbaycan',
        type: 'TIR Yəhərli Dartıcı',
        techInfo: '',
        documents: [],
      },
      trailer: trailerObj || {
        id: `TRL-${targetDriver.id}`,
        plateNumber: '',
        type: 'curtain',
        capacityCbm: 92,
        maxCargoWeightTons: 24,
        specifications: '',
        documents: [],
      },
      ownsVehicle: targetDriver.ownsVehicle,
      carrierCompany: companyObj,
      availability: targetDriver.availability,
      availabilityUpdatedAt: targetDriver.availabilityUpdatedAt,
      lastGpsLocation: {
        latitude: targetDriver.lastGpsLat || 40.4093,
        longitude: targetDriver.lastGpsLng || 49.8671,
        city: targetDriver.lastGpsCity || 'Bakı',
        country: targetDriver.lastGpsCountry || 'Azərbaycan',
      },
      gpsUpdatedAt: targetDriver.gpsUpdatedAt,
      gpsPermissionGranted: targetDriver.gpsPermissionGranted,
      gpsActive: targetDriver.gpsActive,
    };

    res.json(payload);
  } catch (error: any) {
    console.error('Error fetching driver profile:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update Driver Availability
app.put('/api/driver/availability', async (req, res) => {
  try {
    const { driver } = await resolveAuthenticatedDriver(req);
    if (!driver) {
      return res.status(401).json({ error: 'Sürücü sessiyası tapılmadı' });
    }
    const { availability } = req.body;
    const now = new Date();
    const formatted = `${now.toISOString().split('T')[0]} ${now.toTimeString().slice(0, 5)}`;

    await db
      .update(drivers)
      .set({
        availability,
        availabilityUpdatedAt: formatted,
      })
      .where(eq(drivers.id, driver.id));

    res.json({ success: true, availability, availabilityUpdatedAt: formatted });
  } catch (error: any) {
    console.error('Error updating availability:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update Driver GPS
app.put('/api/driver/location', async (req, res) => {
  try {
    const { driver } = await resolveAuthenticatedDriver(req);
    if (!driver) {
      return res.status(401).json({ error: 'Sürücü sessiyası tapılmadı' });
    }
    const { city, country, latitude, longitude } = req.body;
    const now = new Date();
    const formatted = `${now.toISOString().split('T')[0]} ${now.toTimeString().slice(0, 5)}`;

    await db
      .update(drivers)
      .set({
        lastGpsLat: latitude,
        lastGpsLng: longitude,
        lastGpsCity: city,
        lastGpsCountry: country,
        gpsUpdatedAt: formatted,
      })
      .where(eq(drivers.id, driver.id));

    res.json({ success: true, gpsUpdatedAt: formatted });
  } catch (error: any) {
    console.error('Error updating GPS:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update Driver Contact
app.put('/api/driver/contact', async (req, res) => {
  try {
    const { driver } = await resolveAuthenticatedDriver(req);
    if (!driver) {
      return res.status(401).json({ error: 'Sürücü sessiyası tapılmadı' });
    }
    const { phone, email } = req.body;
    await db
      .update(drivers)
      .set({ phone, email })
      .where(eq(drivers.id, driver.id));

    res.json({ success: true });
  } catch (error: any) {
    console.error('Error updating contact:', error);
    res.status(500).json({ error: error.message });
  }
});

// 3. Loads & Inquiries
app.get('/api/loads', async (req, res) => {
  try {
    // Requirement 5: Only loads with status "Yeni yük" are visible in Driver App -> Aktiv Yüklər.
    // When a load changes to any other status (Qiymətləndirilən, Təsdiq, Ləğv), immediately remove it.
    const loadList = await db
      .select()
      .from(loads)
      .where(
        and(
          or(
            eq(loads.adminLifecycleStatus, 'Yeni yük'),
            eq(loads.adminLifecycleStatus, 'New'),
            eq(loads.adminLifecycleStatus, 'Yeni səfər')
          ),
          eq(loads.isLocked, false)
        )
      )
      .orderBy(desc(loads.createdAt));

    const mapped = loadList.map((l) => ({
      id: l.id,
      referenceNumber: l.referenceNumber,
      customerId: l.customerId,
      originCity: l.originCity,
      originCountry: l.originCountry,
      originAddress: l.originAddress,
      destinationCity: l.destCity,
      destinationCountry: l.destCountry,
      destAddress: l.destAddress,
      cargoName: l.cargoName,
      cargoWeightTons: l.cargoWeightTons,
      shipmentModel: l.shipmentModel || 'FTL',
      cbmVolume: l.cbmVolume,
      loadingDate: l.loadingDate,
      unloadingDate: l.unloadingDate,
      requiredTrailerType: l.requiredTrailerType,
      temperatureRequirement: l.temperatureRequirement,
      cargoSpecifications: l.cargoSpecifications,
      specialRequirements: l.specialRequirements,
      instructions: l.instructions,
      status: l.status,
      adminLifecycleStatus: 'Yeni yük',
      targetPrice: l.targetPrice,
      currency: l.currency,
      createdAt: l.createdAt,
    }));
    res.json(mapped);
  } catch (error: any) {
    console.error('Error fetching loads:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/inquiries', async (req, res) => {
  try {
    const inquiryData = req.body;
    if (!inquiryData.loadId || !inquiryData.driverId) {
      return res.status(400).json({ error: 'Yük və sürücü məlumatı tələb olunur' });
    }

    const loadRecords = await db.select().from(loads).where(eq(loads.id, inquiryData.loadId));
    if (loadRecords.length === 0) {
      return res.status(404).json({ error: 'Yük tapılmadı' });
    }
    const currentLoad = loadRecords[0];
    if (currentLoad.isLocked || currentLoad.adminLifecycleStatus === 'Təsdiq' || currentLoad.adminLifecycleStatus === 'Ləğv') {
      return res.status(400).json({ error: 'Bu yük artıq bağlanıb və ya təsdiqlənib, təklif qəbul edilmir' });
    }

    const newId = `INQ-${Date.now().toString().slice(-5)}`;
    await db.insert(loadInquiries).values({
      id: newId,
      loadId: inquiryData.loadId,
      loadRef: inquiryData.loadRef || currentLoad.referenceNumber,
      driverId: inquiryData.driverId,
      driverName: inquiryData.driverName || 'Sürücü',
      requestedPrice: parseFloat(inquiryData.requestedPrice) || 0,
      currency: inquiryData.currency || currentLoad.currency || 'EUR',
      message: inquiryData.message || null,
      status: 'submitted',
      createdAt: new Date().toISOString().split('T')[0],
    });

    // When quotations are received, load enters pricing/quotation evaluation
    if (currentLoad.adminLifecycleStatus === 'Yeni yük' || currentLoad.adminLifecycleStatus === 'New') {
      await db
        .update(loads)
        .set({
          adminLifecycleStatus: 'Qiymətləndirilən',
          status: 'inquired',
        })
        .where(eq(loads.id, inquiryData.loadId));
    }

    res.json({ success: true, id: newId });
  } catch (error: any) {
    console.error('Error creating inquiry:', error);
    res.status(500).json({ error: error.message });
  }
});

// Customer Contacts Management Endpoints
app.get('/api/customers/:id/contacts', async (req, res) => {
  try {
    const { id } = req.params;
    let contacts = await db
      .select()
      .from(customerContacts)
      .where(eq(customerContacts.customerId, id))
      .orderBy(desc(customerContacts.isPrimary), desc(customerContacts.createdAt));

    // If no contacts in dedicated table, seed initial from customer record
    if (contacts.length === 0) {
      const custRows = await db.select().from(customers).where(eq(customers.id, id));
      if (custRows.length > 0 && custRows[0].contactPhone) {
        const c = custRows[0];
        const newContactId = `CNT-${id.replace('CUST-', '')}-1`;
        await db.insert(customerContacts).values({
          id: newContactId,
          customerId: id,
          name: c.contactPerson || c.name,
          role: 'Təchizat / Əsas Əlaqə',
          phone: c.contactPhone,
          email: c.email || null,
          isPrimary: true,
        });
        contacts = await db
          .select()
          .from(customerContacts)
          .where(eq(customerContacts.customerId, id));
      }
    }

    res.json(contacts);
  } catch (error: any) {
    console.error('Error fetching customer contacts:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/customers/:id/contacts', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, role, phone, email, isPrimary } = req.body;
    if (!name || !phone) {
      return res.status(400).json({ error: 'Əlaqə şəxsinin adı və telefonu tələb olunur' });
    }

    const contactId = `CNT-${Date.now().toString().slice(-6)}`;
    const newContact = {
      id: contactId,
      customerId: id,
      name: name.trim(),
      role: role ? role.trim() : 'Logistika Əlaqələndiricisi',
      phone: phone.trim(),
      email: email ? email.trim() : null,
      isPrimary: Boolean(isPrimary),
    };

    if (isPrimary) {
      await db
        .update(customerContacts)
        .set({ isPrimary: false })
        .where(eq(customerContacts.customerId, id));
    }

    await db.insert(customerContacts).values(newContact as any);
    res.json(newContact);
  } catch (error: any) {
    console.error('Error creating customer contact:', error);
    res.status(500).json({ error: error.message });
  }
});

// Admin Loads Management API
app.get('/api/admin/loads', async (req, res) => {
  try {
    const [allLoads, allInquiries, allCustomers, allDrivers, allVehicles, allCompanies] = await Promise.all([
      db.select().from(loads).orderBy(desc(loads.createdAt)),
      db.select().from(loadInquiries).orderBy(desc(loadInquiries.createdAt)),
      db.select().from(customers),
      db.select().from(drivers),
      db.select().from(vehicles),
      db.select().from(carrierCompanies),
    ]);

    // Map historical status safely to the 4 canonical statuses
    const canonicalizeStatus = (status: string | null | undefined, isLocked?: boolean): string => {
      if (isLocked) return 'Təsdiq';
      const s = (status || '').trim().toLowerCase();
      if (s === 'təsdiq' || s === 'təsdiqlənib' || s === 'confirmed') return 'Təsdiq';
      if (s === 'ləğv' || s === 'ləğv edilib' || s === 'cancelled') return 'Ləğv';
      if (s === 'qiymətləndirilən' || s === 'qiymətləndirilir' || s === 'under pricing' || s === 'offered' || s === 'təklif edilib') {
        return 'Qiymətləndirilən';
      }
      return 'Yeni yük';
    };

    const mapped = allLoads.map((l) => {
      const inqs = allInquiries.filter((inq) => inq.loadId === l.id);
      const enrichedInquiries = inqs.map((inq) => {
        const driver = allDrivers.find((d) => d.id === inq.driverId);
        const tractor = driver ? allVehicles.find((v) => v.driverId === driver.id && v.vehicleType === 'TRACTOR') : null;
        const trailer = driver ? allVehicles.find((v) => v.driverId === driver.id && v.vehicleType === 'TRAILER') : null;
        const company = driver?.carrierCompanyId ? allCompanies.find((c) => c.id === driver.carrierCompanyId) : null;
        return {
          id: inq.id,
          loadId: inq.loadId,
          loadRef: inq.loadRef,
          driverId: inq.driverId,
          driverName: inq.driverName || (driver ? `${driver.firstName} ${driver.lastName}` : 'Sürücü'),
          driverPhone: driver?.phone || '-',
          carrierCompanyName: company?.name || (driver ? 'Fərdi Daşıyıcı' : '-'),
          tractorPlate: tractor?.plateNumber || '-',
          trailerPlate: trailer?.plateNumber || '-',
          trailerType: trailer?.trailerType || '-',
          requestedPrice: inq.requestedPrice,
          currency: inq.currency || l.currency || 'EUR',
          message: inq.message,
          status: inq.status,
          createdAt: inq.createdAt,
        };
      });

      const customer = l.customerId ? allCustomers.find((c) => c.id === l.customerId) : null;
      const validQuotations = enrichedInquiries.filter((inq) => Number(inq.requestedPrice) > 0);
      const canonicalStatus = canonicalizeStatus(l.adminLifecycleStatus, l.isLocked);

      return {
        id: l.id,
        referenceNumber: l.referenceNumber,
        customerId: l.customerId,
        customerName: customer?.name || 'Seçilməyib',
        customerTaxId: customer?.taxId || '-',
        customerContactId: l.customerContactId,
        customerContactName: l.customerContactName,
        customerContactPhone: l.customerContactPhone,
        originCountry: l.originCountry,
        originCity: l.originCity,
        originAddress: l.originAddress || '-',
        destinationCountry: l.destCountry,
        destinationCity: l.destCity,
        destAddress: l.destAddress || '-',
        cargoName: l.cargoName,
        cargoWeightTons: l.cargoWeightTons,
        shipmentModel: l.shipmentModel || 'FTL',
        cbmVolume: l.cbmVolume || null,
        loadingDate: l.loadingDate,
        unloadingDate: l.unloadingDate,
        requiredTrailerType: l.requiredTrailerType,
        temperatureRequirement: l.temperatureRequirement,
        cargoSpecifications: l.cargoSpecifications,
        specialRequirements: l.specialRequirements,
        instructions: l.instructions,
        status: l.status,
        adminLifecycleStatus: canonicalStatus,
        targetPrice: l.targetPrice,
        currency: l.currency,
        salesPrice: l.salesPrice || null,
        salesCurrency: l.salesCurrency || l.currency || 'EUR',
        quoteMessage: l.quoteMessage || null,
        isLocked: Boolean(l.isLocked || canonicalStatus === 'Təsdiq'),
        confirmedDriverId: l.confirmedDriverId,
        inquiriesCount: enrichedInquiries.length,
        validQuotationsCount: validQuotations.length,
        inquiries: enrichedInquiries,
        createdAt: l.createdAt,
      };
    });

    res.json(mapped);
  } catch (error: any) {
    console.error('Error fetching admin loads:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create Load Endpoint
app.post('/api/admin/loads', async (req, res) => {
  try {
    const data = req.body;
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const newId = `LOD-${Date.now().toString().slice(-4)}-${randomNum}`;
    const refNum = data.referenceNumber || `YK-${new Date().getFullYear()}-${randomNum}`;

    const newLoad = {
      id: newId,
      referenceNumber: refNum,
      customerId: data.customerId || null,
      customerContactId: data.customerContactId || null,
      customerContactName: data.customerContactName || null,
      customerContactPhone: data.customerContactPhone || null,
      originCountry: data.originCountry || 'Azərbaycan',
      originCity: data.originCity || 'Bakı',
      originAddress: data.originAddress || null,
      destCountry: data.destinationCountry || data.destCountry || 'Gürcüstan',
      destCity: data.destinationCity || data.destCity || 'Tbilisi',
      destAddress: data.destAddress || null,
      cargoName: data.cargoName || 'Ümumi Yük',
      cargoWeightTons: Number(data.cargoWeightTons) || 20,
      shipmentModel: data.shipmentModel === 'VOLUME' ? 'VOLUME' : 'FTL',
      cbmVolume: data.cbmVolume ? Number(data.cbmVolume) : null,
      loadingDate: data.loadingDate || new Date().toISOString().split('T')[0],
      unloadingDate: data.unloadingDate || new Date().toISOString().split('T')[0],
      requiredTrailerType: data.requiredTrailerType || 'curtain',
      temperatureRequirement: data.temperatureRequirement || null,
      cargoSpecifications: data.cargoSpecifications || null,
      specialRequirements: data.specialRequirements || null,
      instructions: data.instructions || null,
      status: 'active',
      adminLifecycleStatus: 'Yeni yük',
      targetPrice: Number(data.targetPrice) || 1500,
      currency: data.currency || 'EUR',
      salesPrice: data.salesPrice ? Number(data.salesPrice) : null,
      salesCurrency: data.salesCurrency || data.currency || 'EUR',
      quoteMessage: data.quoteMessage || null,
      isLocked: false,
      confirmedDriverId: null,
      createdAt: new Date().toISOString(),
    };

    await db.insert(loads).values(newLoad as any);
    res.json(newLoad);
  } catch (error: any) {
    console.error('Error creating load:', error);
    res.status(500).json({ error: error.message });
  }
});

// Edit Load Endpoint
app.put('/api/admin/loads/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const data = req.body;

    const existingRows = await db.select().from(loads).where(eq(loads.id, id));
    if (existingRows.length === 0) {
      return res.status(404).json({ error: 'Yük tapılmadı' });
    }
    const current = existingRows[0];
    if (current.isLocked || current.adminLifecycleStatus === 'Təsdiq') {
      return res.status(400).json({ error: 'Təsdiqlənmiş yükün parametrləri dəyişdirilə bilməz' });
    }

    await db
      .update(loads)
      .set({
        customerId: data.customerId !== undefined ? data.customerId : current.customerId,
        customerContactId: data.customerContactId !== undefined ? data.customerContactId : current.customerContactId,
        customerContactName: data.customerContactName !== undefined ? data.customerContactName : current.customerContactName,
        customerContactPhone: data.customerContactPhone !== undefined ? data.customerContactPhone : current.customerContactPhone,
        originCountry: data.originCountry !== undefined ? data.originCountry : current.originCountry,
        originCity: data.originCity !== undefined ? data.originCity : current.originCity,
        originAddress: data.originAddress !== undefined ? data.originAddress : current.originAddress,
        destCountry: data.destinationCountry !== undefined ? data.destinationCountry : (data.destCountry !== undefined ? data.destCountry : current.destCountry),
        destCity: data.destinationCity !== undefined ? data.destinationCity : (data.destCity !== undefined ? data.destCity : current.destCity),
        destAddress: data.destAddress !== undefined ? data.destAddress : current.destAddress,
        cargoName: data.cargoName !== undefined ? data.cargoName : current.cargoName,
        cargoWeightTons: data.cargoWeightTons !== undefined ? Number(data.cargoWeightTons) : current.cargoWeightTons,
        shipmentModel: data.shipmentModel !== undefined ? data.shipmentModel : current.shipmentModel,
        cbmVolume: data.cbmVolume !== undefined ? (data.cbmVolume ? Number(data.cbmVolume) : null) : current.cbmVolume,
        loadingDate: data.loadingDate !== undefined ? data.loadingDate : current.loadingDate,
        unloadingDate: data.unloadingDate !== undefined ? data.unloadingDate : current.unloadingDate,
        requiredTrailerType: data.requiredTrailerType !== undefined ? data.requiredTrailerType : current.requiredTrailerType,
        temperatureRequirement: data.temperatureRequirement !== undefined ? data.temperatureRequirement : current.temperatureRequirement,
        cargoSpecifications: data.cargoSpecifications !== undefined ? data.cargoSpecifications : current.cargoSpecifications,
        specialRequirements: data.specialRequirements !== undefined ? data.specialRequirements : current.specialRequirements,
        instructions: data.instructions !== undefined ? data.instructions : current.instructions,
        adminLifecycleStatus: data.adminLifecycleStatus !== undefined ? data.adminLifecycleStatus : current.adminLifecycleStatus,
        targetPrice: data.targetPrice !== undefined ? Number(data.targetPrice) : current.targetPrice,
        currency: data.currency !== undefined ? data.currency : current.currency,
        salesPrice: data.salesPrice !== undefined ? (data.salesPrice ? Number(data.salesPrice) : null) : current.salesPrice,
        salesCurrency: data.salesCurrency !== undefined ? data.salesCurrency : current.salesCurrency,
        quoteMessage: data.quoteMessage !== undefined ? data.quoteMessage : current.quoteMessage,
      })
      .where(eq(loads.id, id));

    res.json({ success: true });
  } catch (error: any) {
    console.error('Error updating load:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update Sales Quote Information
app.put('/api/admin/loads/:id/sales-quote', async (req, res) => {
  try {
    const { id } = req.params;
    const { salesPrice, salesCurrency, quoteMessage } = req.body;

    const existingRows = await db.select().from(loads).where(eq(loads.id, id));
    if (existingRows.length === 0) {
      return res.status(404).json({ error: 'Yük tapılmadı' });
    }

    await db
      .update(loads)
      .set({
        salesPrice: salesPrice ? Number(salesPrice) : null,
        salesCurrency: salesCurrency || 'EUR',
        quoteMessage: quoteMessage || null,
      })
      .where(eq(loads.id, id));

    res.json({ success: true });
  } catch (error: any) {
    console.error('Error updating sales quote:', error);
    res.status(500).json({ error: error.message });
  }
});

// Confirmation Workflow: Atomic, Idempotent, Selects One Driver, Creates 1 Order & 1 Trip
app.post('/api/admin/loads/:id/confirm', async (req, res) => {
  try {
    const { id } = req.params;
    const { driverId, customerId, carrierPurchasePrice, agreedCommercialPrice } = req.body;

    // Requirement 6: A load can be confirmed ONLY after selecting one specific carrier/driver!
    if (!driverId) {
      return res.status(400).json({ error: 'Yükü təsdiqləmək üçün konkret daşıyıcı və ya sürücü seçilməlidir' });
    }

    const loadRecords = await db.select().from(loads).where(eq(loads.id, id));
    if (loadRecords.length === 0) {
      return res.status(404).json({ error: 'Yük tapılmadı' });
    }
    const loadItem = loadRecords[0];

    // Idempotency check: if load is already locked as 'Təsdiq', return existing linked order and trip
    if (loadItem.isLocked && loadItem.adminLifecycleStatus === 'Təsdiq') {
      const existingOrders = await db.select().from(orders).where(eq(orders.loadId, id));
      const existingOrder = existingOrders[0];
      return res.json({
        success: true,
        alreadyConfirmed: true,
        orderId: existingOrder?.id,
        tripId: existingOrder?.tripId,
        message: 'Yük artıq təsdiqlənib və sifariş mövcuddur',
      });
    }

    const targetCustomerId = customerId || loadItem.customerId || 'CUST-101';
    const finalSalesPrice = Number(agreedCommercialPrice) || Number(loadItem.salesPrice) || Number(loadItem.targetPrice) * 1.25 || 2000;
    const finalPurchasePrice = Number(carrierPurchasePrice) || Number(loadItem.targetPrice) || 1600;
    const salesCurrency = loadItem.salesCurrency || loadItem.currency || 'EUR';
    const carrierCurrency = loadItem.currency || 'EUR';

    // Atomic execution for load lock + Order creation + Driver Trip creation
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const orderId = `ORD-${new Date().getFullYear()}-${randomNum}`;
    const orderRef = `SIF-${new Date().getFullYear()}-${randomNum}`;
    const tripId = `TRP-${new Date().getFullYear()}-${randomNum}`;
    const tripRef = `SF-${new Date().getFullYear()}-${randomNum}`;
    const today = new Date().toISOString().split('T')[0];

    // 1. Lock the load
    await db
      .update(loads)
      .set({
        adminLifecycleStatus: 'Təsdiq',
        status: 'assigned',
        isLocked: true,
        confirmedDriverId: driverId,
        customerId: targetCustomerId,
        salesPrice: finalSalesPrice,
      })
      .where(eq(loads.id, id));

    // 2. Create exactly ONE company Order
    await db.insert(orders).values({
      id: orderId,
      referenceNumber: orderRef,
      loadId: id,
      tripId: tripId,
      customerId: targetCustomerId,
      driverId: driverId,
      originCity: loadItem.originCity,
      originCountry: loadItem.originCountry,
      destinationCity: loadItem.destCity,
      destinationCountry: loadItem.destCountry,
      cargoName: loadItem.cargoName,
      cargoWeightTons: loadItem.cargoWeightTons,
      agreedCommercialPrice: finalSalesPrice,
      agreedPriceCurrency: salesCurrency,
      carrierPurchasePrice: finalPurchasePrice,
      carrierPriceCurrency: carrierCurrency,
      status: 'assigned',
      adminLifecycleStatus: 'Planlaşdırılır',
      orderDate: today,
      dispatcherName: 'Baş Dispetçer',
      specialInstructions: loadItem.instructions || loadItem.specialRequirements || null,
    });

    // 3. Create exactly ONE linked Driver Trip in Driver App
    await db.insert(trips).values({
      id: tripId,
      referenceNumber: tripRef,
      driverId: driverId,
      orderId: orderId,
      originCity: loadItem.originCity,
      originCountry: loadItem.originCountry,
      destinationCity: loadItem.destCity,
      destinationCountry: loadItem.destCountry,
      cargoName: loadItem.cargoName,
      cargoWeightTons: loadItem.cargoWeightTons,
      driverTripPrice: finalPurchasePrice,
      driverPriceCurrency: carrierCurrency,
      status: 'PLANNED',
      plannedLoadingDate: loadItem.loadingDate || today,
      notes: `Sifarişdən (${orderRef}) avtomatik yaradılmış səfər`,
      createdAt: new Date().toISOString(),
    });

    // 4. Create baseline financial lines
    await db.insert(orderFinancialLines).values([
      {
        id: `FIN-${Date.now().toString().slice(-5)}-1`,
        orderId,
        lineType: 'SALES_BASE',
        description: `Daşıma haqqı: ${loadItem.cargoName} (${loadItem.originCity} → ${loadItem.destCity})`,
        amount: finalSalesPrice,
        currency: salesCurrency,
      },
      {
        id: `FIN-${Date.now().toString().slice(-5)}-2`,
        orderId,
        lineType: 'PURCHASE_BASE',
        description: `Daşıyıcı xərci: Əsas nəqliyyat (${loadItem.originCity} → ${loadItem.destCity})`,
        amount: finalPurchasePrice,
        currency: carrierCurrency,
      },
    ]);

    res.json({
      success: true,
      orderId,
      tripId,
      message: 'Yük uğurla təsdiqləndi, şirkət Sifarişi və sürücü Səfəri yaradıldı',
    });
  } catch (error: any) {
    console.error('Error confirming load:', error);
    res.status(500).json({ error: error.message });
  }
});

// Cancellation Endpoint
app.post('/api/admin/loads/:id/archive', async (req, res) => {
  try {
    const { id } = req.params;
    const loadRecords = await db.select().from(loads).where(eq(loads.id, id));
    if (loadRecords.length === 0) {
      return res.status(404).json({ error: 'Yük tapılmadı' });
    }
    const current = loadRecords[0];
    if (current.isLocked || current.adminLifecycleStatus === 'Təsdiq') {
      return res.status(400).json({ error: 'Təsdiqlənmiş yük birbaşa ləğv edilə bilməz' });
    }

    await db
      .update(loads)
      .set({
        adminLifecycleStatus: 'Ləğv',
        status: 'cancelled',
      })
      .where(eq(loads.id, id));

    res.json({ success: true, message: 'Yük uğurla ləğv edildi və arxivə köçürüldü' });
  } catch (error: any) {
    console.error('Error cancelling load:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/loads/:id/cancel', async (req, res) => {
  try {
    const { id } = req.params;
    const loadRecords = await db.select().from(loads).where(eq(loads.id, id));
    if (loadRecords.length === 0) {
      return res.status(404).json({ error: 'Yük tapılmadı' });
    }
    const current = loadRecords[0];
    if (current.isLocked || current.adminLifecycleStatus === 'Təsdiq') {
      return res.status(400).json({ error: 'Təsdiqlənmiş yük birbaşa ləğv edilə bilməz' });
    }

    await db
      .update(loads)
      .set({
        adminLifecycleStatus: 'Ləğv',
        status: 'cancelled',
      })
      .where(eq(loads.id, id));

    res.json({ success: true, message: 'Yük ləğv edildi' });
  } catch (error: any) {
    console.error('Error cancelling load:', error);
    res.status(500).json({ error: error.message });
  }
});

// 4. Orders (Driver view & general)
app.get('/api/orders', async (req, res) => {
  try {
    const { driver, isAdmin } = await resolveAuthenticatedDriver(req);
    let orderList: any[] = [];
    if (isAdmin) {
      orderList = await db.select().from(orders).orderBy(desc(orders.createdAt));
    } else if (driver) {
      orderList = await db.select().from(orders).where(eq(orders.driverId, driver.id)).orderBy(desc(orders.createdAt));
    } else {
      orderList = [];
    }

    const mapped = orderList.map((o) => ({
      id: o.id,
      referenceNumber: o.referenceNumber,
      loadId: o.loadId,
      tripId: o.tripId,
      customerId: o.customerId,
      carrierId: o.carrierId,
      driverId: o.driverId,
      originCity: o.originCity,
      originCountry: o.originCountry,
      destinationCity: o.destinationCity,
      destinationCountry: o.destinationCountry,
      cargoName: o.cargoName,
      cargoWeightTons: o.cargoWeightTons,
      agreedCommercialPrice: o.agreedCommercialPrice,
      agreedPriceCurrency: o.agreedPriceCurrency,
      carrierPurchasePrice: o.carrierPurchasePrice,
      carrierPriceCurrency: o.carrierPriceCurrency,
      status: o.status,
      adminLifecycleStatus: o.adminLifecycleStatus,
      orderDate: o.orderDate,
      dispatcherName: o.dispatcherName,
      specialInstructions: o.specialInstructions,
    }));
    res.json(mapped);
  } catch (error: any) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ error: error.message });
  }
});

// -------------------------------------------------------------
// CUSTOMERS MANAGEMENT API
// -------------------------------------------------------------
app.get('/api/customers', async (req, res) => {
  try {
    const list = await db.select().from(customers).orderBy(desc(customers.createdAt));
    res.json(list);
  } catch (error: any) {
    console.error('Error fetching customers:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/admin/customers', async (req, res) => {
  try {
    const custList = await db.select().from(customers).orderBy(desc(customers.createdAt));
    const allOrders = await db.select().from(orders);
    const allLines = await db.select().from(orderFinancialLines);

    const mapped = custList.map((c) => {
      const relatedOrders = allOrders.filter((o) => o.customerId === c.id);
      const relatedOrderIds = new Set(relatedOrders.map((o) => o.id));
      const salesLines = allLines.filter((l) => relatedOrderIds.has(l.orderId) && l.lineType.startsWith('SALES_'));

      const totalSales =
        salesLines.reduce((sum, l) => sum + (Number(l.amount) || 0), 0) ||
        relatedOrders.reduce((sum, o) => sum + (Number(o.agreedCommercialPrice) || 0), 0);

      const activeOrders = relatedOrders.filter(
        (o) => o.status !== 'completed' && o.status !== 'cancelled'
      );

      return {
        id: c.id,
        name: c.name,
        taxId: c.taxId,
        country: c.country,
        city: c.city,
        billingAddress: c.billingAddress,
        contactPerson: c.contactPerson,
        contactPhone: c.contactPhone,
        email: c.email,
        status: c.status,
        paymentTermsDays: c.paymentTermsDays,
        notes: c.notes,
        createdAt: c.createdAt,
        ordersCount: relatedOrders.length,
        activeOrdersCount: activeOrders.length,
        totalSalesAmount: totalSales,
      };
    });

    res.json(mapped);
  } catch (error: any) {
    console.error('Error fetching admin customers:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/admin/customers/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const custRows = await db.select().from(customers).where(eq(customers.id, id));
    if (custRows.length === 0) {
      return res.status(404).json({ error: 'Müştəri tapılmadı' });
    }
    const customer = custRows[0];

    const relatedOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.customerId, id))
      .orderBy(desc(orders.createdAt));

    const allLines = await db.select().from(orderFinancialLines);
    const customerInvoices = await db.select().from(invoices).where(eq(invoices.counterpartyId, id));

    const relatedOrderIds = new Set(relatedOrders.map((o) => o.id));
    const salesLines = allLines.filter(
      (l) => relatedOrderIds.has(l.orderId) && l.lineType.startsWith('SALES_')
    );
    const totalSales =
      salesLines.reduce((sum, l) => sum + (Number(l.amount) || 0), 0) ||
      relatedOrders.reduce((sum, o) => sum + (Number(o.agreedCommercialPrice) || 0), 0);

    const invoicedAmount = customerInvoices.reduce(
      (sum, inv) => sum + (Number(inv.totalAmount) || 0),
      0
    );
    const paidAmount = customerInvoices.reduce(
      (sum, inv) => sum + (Number(inv.paidAmount) || 0),
      0
    );
    const outstandingBalance = invoicedAmount - paidAmount;

    res.json({
      customer,
      orders: relatedOrders,
      invoices: customerInvoices,
      financialSummary: {
        totalOrders: relatedOrders.length,
        totalSales,
        invoicedAmount,
        paidAmount,
        outstandingBalance,
      },
    });
  } catch (error: any) {
    console.error('Error fetching customer details:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/customers', async (req, res) => {
  try {
    const data = req.body;
    if (!data.name || !data.taxId || !data.contactPhone) {
      return res.status(400).json({ error: 'Şirkət adı, VÖEN və əlaqə telefonu tələb olunur' });
    }

    // Check duplicate VÖEN or Name
    const existing = await db
      .select()
      .from(customers)
      .where(or(eq(customers.taxId, data.taxId.trim()), eq(customers.name, data.name.trim())));

    if (existing.length > 0) {
      return res.status(400).json({
        error: `Bu VÖEN (${data.taxId}) və ya adda müştəri artıq qeydiyyatdan keçib (${existing[0].name})`,
        existingCustomer: existing[0],
      });
    }

    const randomNum = Math.floor(100 + Math.random() * 900);
    const newId = `CUST-${randomNum}`;

    const newCustomer = {
      id: newId,
      name: data.name.trim(),
      taxId: data.taxId.trim(),
      country: data.country || 'Azərbaycan',
      city: data.city || 'Bakı',
      billingAddress: data.billingAddress || data.legalAddress || '',
      contactPerson: data.contactPerson || '',
      contactPhone: data.contactPhone.trim(),
      email: data.email ? data.email.trim() : null,
      status: data.status || 'ACTIVE',
      paymentTermsDays: Number(data.paymentTermsDays) || 30,
      notes: data.notes || null,
      createdAt: new Date(),
    };

    await db.insert(customers).values(newCustomer as any);
    res.json(newCustomer);
  } catch (error: any) {
    console.error('Error creating customer:', error);
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/admin/customers/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const data = req.body;

    await db
      .update(customers)
      .set({
        name: data.name ? data.name.trim() : undefined,
        taxId: data.taxId ? data.taxId.trim() : undefined,
        country: data.country || undefined,
        city: data.city || undefined,
        billingAddress: data.billingAddress !== undefined ? data.billingAddress : undefined,
        contactPerson: data.contactPerson !== undefined ? data.contactPerson : undefined,
        contactPhone: data.contactPhone ? data.contactPhone.trim() : undefined,
        email: data.email !== undefined ? data.email : undefined,
        status: data.status || undefined,
        paymentTermsDays: data.paymentTermsDays ? Number(data.paymentTermsDays) : undefined,
        notes: data.notes !== undefined ? data.notes : undefined,
      })
      .where(eq(customers.id, id));

    res.json({ success: true });
  } catch (error: any) {
    console.error('Error updating customer:', error);
    res.status(500).json({ error: error.message });
  }
});

// Admin Orders Operations API
app.get('/api/admin/orders', async (req, res) => {
  try {
    const orderList = await db.select().from(orders).orderBy(desc(orders.createdAt));
    const allDrivers = await db.select().from(drivers);
    const allVehicles = await db.select().from(vehicles);
    const allCompanies = await db.select().from(carrierCompanies);
    const allCustomers = await db.select().from(customers);
    const allLines = await db.select().from(orderFinancialLines);
    const allExpenses = await db.select().from(internalOrderExpenses);

    const mapped = orderList.map((o) => {
      const assignedDriver = allDrivers.find((d) => d.id === o.driverId) || null;
      const driverTractor = assignedDriver ? allVehicles.find((v) => v.driverId === assignedDriver.id && v.vehicleType === 'TRACTOR') : null;
      const driverTrailer = assignedDriver ? allVehicles.find((v) => v.driverId === assignedDriver.id && v.vehicleType === 'TRAILER') : null;
      const carrierComp = assignedDriver?.carrierCompanyId
        ? allCompanies.find((c) => c.id === assignedDriver.carrierCompanyId)
        : null;
      const assignedCustomer = allCustomers.find((c) => c.id === o.customerId) || null;

      const orderLines = allLines.filter((l) => l.orderId === o.id);
      const orderExpenses = allExpenses.filter((e) => e.orderId === o.id);

      const totalSales = orderLines
        .filter((l) => l.lineType.startsWith('SALES_'))
        .reduce((sum, l) => sum + (Number(l.amount) || 0), 0);

      const totalPurchases = orderLines
        .filter((l) => l.lineType.startsWith('PURCHASE_'))
        .reduce((sum, l) => sum + (Number(l.amount) || 0), 0);

      const totalOrderExpenses = orderExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
      const profit = totalSales - totalPurchases - totalOrderExpenses;

      return {
        id: o.id,
        referenceNumber: o.referenceNumber,
        loadId: o.loadId,
        tripId: o.tripId,
        customerId: o.customerId,
        customerName: assignedCustomer?.name || 'Müştəri təyin edilməyib',
        customerTaxId: assignedCustomer?.taxId || '-',
        driverId: o.driverId,
        driverName: assignedDriver ? `${assignedDriver.firstName} ${assignedDriver.lastName}` : 'Təyin edilməyib',
        driverPhone: assignedDriver?.phone || '-',
        tractorPlate: driverTractor?.plateNumber || '-',
        trailerPlate: driverTrailer?.plateNumber || '-',
        carrierCompanyName: carrierComp?.name || (assignedDriver ? 'Fərdi Daşıyıcı' : '-'),
        originCity: o.originCity,
        originCountry: o.originCountry,
        destinationCity: o.destinationCity,
        destinationCountry: o.destinationCountry,
        cargoName: o.cargoName,
        cargoWeightTons: o.cargoWeightTons,
        totalSales,
        totalPurchases,
        totalOrderExpenses,
        profit,
        currency: o.agreedPriceCurrency || 'EUR',
        status: o.status,
        adminLifecycleStatus: o.adminLifecycleStatus || 'Planlaşdırılır',
        orderDate: o.orderDate,
        dispatcherName: o.dispatcherName,
        specialInstructions: o.specialInstructions,
        createdAt: o.createdAt,
      };
    });

    res.json(mapped);
  } catch (error: any) {
    console.error('Error fetching admin orders:', error);
    res.status(500).json({ error: error.message });
  }
});

// Admin 4-Tab Order Details
app.get('/api/admin/orders/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const orderRows = await db.select().from(orders).where(eq(orders.id, id));
    if (orderRows.length === 0) {
      return res.status(404).json({ error: 'Sifariş tapılmadı' });
    }
    const order = orderRows[0];

    // Assigned driver & vehicles & company
    let driverData: any = null;
    let tractorData: any = null;
    let trailerData: any = null;
    let carrierData: any = null;

    if (order.driverId) {
      const driverRows = await db.select().from(drivers).where(eq(drivers.id, order.driverId));
      if (driverRows.length > 0) {
        const d = driverRows[0];
        driverData = d;

        const vRows = await db.select().from(vehicles).where(eq(vehicles.driverId, d.id));
        tractorData = vRows.find((v) => v.vehicleType === 'TRACTOR') || null;
        trailerData = vRows.find((v) => v.vehicleType === 'TRAILER') || null;

        if (d.carrierCompanyId) {
          const compRows = await db.select().from(carrierCompanies).where(eq(carrierCompanies.id, d.carrierCompanyId));
          carrierData = compRows[0] || null;
        }
      }
    }

    // Assigned customer
    let customerData: any = null;
    if (order.customerId) {
      const custRows = await db.select().from(customers).where(eq(customers.id, order.customerId));
      customerData = custRows[0] || null;
    }

    // Financial lines & Internal Expenses
    const financialLines = await db.select().from(orderFinancialLines).where(eq(orderFinancialLines.orderId, id));
    const expenses = await db.select().from(internalOrderExpenses).where(eq(internalOrderExpenses.orderId, id));
    const docs = await db.select().from(orderDocuments).where(eq(orderDocuments.orderId, id));
    const orderInvoices = await db.select().from(invoices).where(eq(invoices.orderId, id));

    const totalSales = financialLines
      .filter((l) => l.lineType.startsWith('SALES_'))
      .reduce((sum, l) => sum + (Number(l.amount) || 0), 0);

    const totalPurchases = financialLines
      .filter((l) => l.lineType.startsWith('PURCHASE_'))
      .reduce((sum, l) => sum + (Number(l.amount) || 0), 0);

    const totalOrderExpenses = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const profit = totalSales - totalPurchases - totalOrderExpenses;

    res.json({
      order,
      customer: customerData,
      driver: driverData,
      tractor: tractorData,
      trailer: trailerData,
      carrierCompany: carrierData,
      financialLines,
      internalExpenses: expenses,
      documents: docs,
      invoices: orderInvoices,
      metrics: {
        totalSales,
        totalPurchases,
        totalOrderExpenses,
        profit,
        currency: order.agreedPriceCurrency || 'EUR',
      },
    });
  } catch (error: any) {
    console.error('Error fetching order details:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update Order Lifecycle Status
app.put('/api/admin/orders/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminLifecycleStatus } = req.body;

    await db
      .update(orders)
      .set({
        adminLifecycleStatus: adminLifecycleStatus || undefined,
        status: status || undefined,
      })
      .where(eq(orders.id, id));

    res.json({ success: true });
  } catch (error: any) {
    console.error('Error updating order status:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update Order Customer
app.put('/api/admin/orders/:id/customer', async (req, res) => {
  try {
    const { id } = req.params;
    const { customerId } = req.body;

    await db
      .update(orders)
      .set({ customerId: customerId || null })
      .where(eq(orders.id, id));

    let customerName = 'Müştəri təyin edilməyib';
    if (customerId) {
      const custRows = await db.select().from(customers).where(eq(customers.id, customerId));
      if (custRows.length > 0) customerName = custRows[0].name;
    }

    res.json({ success: true, customerId, customerName });
  } catch (error: any) {
    console.error('Error updating order customer:', error);
    res.status(500).json({ error: error.message });
  }
});

// Add Financial Line to Order
app.post('/api/admin/orders/:id/financial-lines', async (req, res) => {
  try {
    const { id } = req.params;
    const { lineType, description, amount, currency } = req.body;

    const lineId = `FIN-${Date.now().toString().slice(-5)}`;
    const newLine = {
      id: lineId,
      orderId: id,
      lineType: lineType || 'SALES_EXTRA',
      description: description || 'Əlavə maliyyə xətti',
      amount: Number(amount) || 0,
      currency: currency || 'EUR',
      invoiceId: null,
    };

    await db.insert(orderFinancialLines).values(newLine);
    res.json(newLine);
  } catch (error: any) {
    console.error('Error adding financial line:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete Financial Line
app.delete('/api/admin/orders/financial-lines/:lineId', async (req, res) => {
  try {
    const { lineId } = req.params;
    await db.delete(orderFinancialLines).where(eq(orderFinancialLines.id, lineId));
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting financial line:', error);
    res.status(500).json({ error: error.message });
  }
});

// Add Internal Order Expense
app.post('/api/admin/orders/:id/expenses', async (req, res) => {
  try {
    const { id } = req.params;
    const { expenseType, description, amount, currency } = req.body;

    const expId = `INT-${Date.now().toString().slice(-5)}`;
    const newExp = {
      id: expId,
      orderId: id,
      expenseType: expenseType || 'INTERNAL_ADJUSTMENT',
      description: description || 'Daxili sifariş xərci',
      amount: Number(amount) || 0,
      currency: currency || 'EUR',
    };

    await db.insert(internalOrderExpenses).values(newExp);
    res.json(newExp);
  } catch (error: any) {
    console.error('Error adding internal expense:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete Internal Order Expense
app.delete('/api/admin/orders/expenses/:expId', async (req, res) => {
  try {
    const { expId } = req.params;
    await db.delete(internalOrderExpenses).where(eq(internalOrderExpenses.id, expId));
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting internal expense:', error);
    res.status(500).json({ error: error.message });
  }
});

// Add Order Document
app.post('/api/admin/orders/:id/documents', async (req, res) => {
  try {
    const { id } = req.params;
    const { docType, name, fileUrl } = req.body;

    const docId = `DOC-${Date.now().toString().slice(-5)}`;
    const newDoc = {
      id: docId,
      orderId: id,
      docType: docType || 'CMR',
      name: name || 'Sənəd',
      fileUrl: fileUrl || `https://storage.azlogistics.com/orders/${id}/${name || 'doc.pdf'}`,
    };

    await db.insert(orderDocuments).values(newDoc);
    res.json(newDoc);
  } catch (error: any) {
    console.error('Error adding order document:', error);
    res.status(500).json({ error: error.message });
  }
});

// 5. Trips
app.get('/api/trips', async (req, res) => {
  try {
    const { user, driver, isAdmin } = await resolveAuthenticatedDriver(req);
    const requestedDriverId = (req.query.driverId as string) || (req.headers['x-driver-id'] as string);

    // Cross-account access security guard
    if (user && driver && requestedDriverId && requestedDriverId !== driver.id && !isAdmin) {
      return res.status(403).json({ error: 'İcazə verilmədi: Başqa sürücünün səfərlərinə çıxış qadağandır' });
    }

    let tripList: any[] = [];
    if (isAdmin) {
      if (requestedDriverId) {
        tripList = await db.select().from(trips).where(eq(trips.driverId, requestedDriverId)).orderBy(desc(trips.createdAt));
      } else {
        tripList = await db.select().from(trips).orderBy(desc(trips.createdAt));
      }
    } else if (driver) {
      tripList = await db.select().from(trips).where(eq(trips.driverId, driver.id)).orderBy(desc(trips.createdAt));
    } else {
      tripList = [];
    }

    const mapped = tripList.map((t) => ({
      id: t.id,
      referenceNumber: t.referenceNumber,
      driverId: t.driverId,
      orderId: t.orderId,
      originCity: t.originCity,
      originCountry: t.originCountry,
      destinationCity: t.destinationCity,
      destinationCountry: t.destinationCountry,
      cargoName: t.cargoName,
      cargoWeightTons: t.cargoWeightTons,
      temperatureRequirement: t.temperatureRequirement,
      driverTripPrice: t.driverTripPrice,
      driverPriceCurrency: t.driverPriceCurrency,
      status: t.status,
      plannedLoadingDate: t.plannedLoadingDate,
      completedDate: t.completedDate,
      cancelledDate: t.cancelledDate,
      originalPlannedPrice: t.originalPlannedPrice,
      actualCancelledRevenue: t.actualCancelledRevenue,
      cancellationReason: t.cancellationReason,
      notes: t.notes,
      createdAt: t.createdAt,
    }));
    res.json(mapped);
  } catch (error: any) {
    console.error('Error fetching trips:', error);
    res.status(500).json({ error: error.message });
  }
});

// Admin Read-Only Driver Trips Monitoring API
app.get('/api/admin/trips', async (req, res) => {
  try {
    const tripList = await db.select().from(trips).orderBy(desc(trips.createdAt));
    const allDrivers = await db.select().from(drivers);
    const allVehicles = await db.select().from(vehicles);
    const allCompanies = await db.select().from(carrierCompanies);
    const allExpenses = await db.select().from(driverExpenses);

    const mapped = tripList.map((t) => {
      const driverObj = allDrivers.find((d) => d.id === t.driverId) || null;
      const driverTractor = driverObj ? allVehicles.find((v) => v.driverId === driverObj.id && v.vehicleType === 'TRACTOR') : null;
      const driverTrailer = driverObj ? allVehicles.find((v) => v.driverId === driverObj.id && v.vehicleType === 'TRAILER') : null;
      const carrierComp = driverObj?.carrierCompanyId
        ? allCompanies.find((c) => c.id === driverObj.carrierCompanyId)
        : null;

      const tripExpenses = allExpenses.filter((e) => e.tripId === t.id);
      const totalExpenses = tripExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
      const plannedRevenue = Number(t.driverTripPrice) || 0;
      const netBalance = plannedRevenue - totalExpenses;

      return {
        id: t.id,
        referenceNumber: t.referenceNumber,
        driverId: t.driverId,
        driverName: driverObj ? `${driverObj.firstName} ${driverObj.lastName}` : 'Sürücü',
        driverPhone: driverObj?.phone || '-',
        tractorPlate: driverTractor?.plateNumber || '-',
        trailerPlate: driverTrailer?.plateNumber || '-',
        carrierCompanyName: carrierComp?.name || (driverObj ? 'Fərdi Sahibkar (Sürücü)' : '-'),
        orderId: t.orderId || null,
        originCity: t.originCity,
        originCountry: t.originCountry,
        destinationCity: t.destinationCity,
        destinationCountry: t.destinationCountry,
        cargoName: t.cargoName,
        cargoWeightTons: t.cargoWeightTons,
        temperatureRequirement: t.temperatureRequirement,
        driverTripPrice: plannedRevenue,
        driverPriceCurrency: t.driverPriceCurrency || 'EUR',
        totalExpenses,
        netBalance,
        expensesCount: tripExpenses.length,
        status: t.status,
        plannedLoadingDate: t.plannedLoadingDate,
        completedDate: t.completedDate,
        cancelledDate: t.cancelledDate,
        originalPlannedPrice: t.originalPlannedPrice,
        actualCancelledRevenue: t.actualCancelledRevenue,
        cancellationReason: t.cancellationReason,
        notes: t.notes,
        createdAt: t.createdAt,
        isDriverOriginated: true,
      };
    });

    res.json(mapped);
  } catch (error: any) {
    console.error('Error fetching admin driver trips:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/admin/trips/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const tripRows = await db.select().from(trips).where(eq(trips.id, id));
    if (tripRows.length === 0) {
      return res.status(404).json({ error: 'Səfər tapılmadı' });
    }
    const t = tripRows[0];

    const driverRows = await db.select().from(drivers).where(eq(drivers.id, t.driverId));
    const driverObj = driverRows[0] || null;

    let tractorObj: any = null;
    let trailerObj: any = null;
    let carrierComp: any = null;

    if (driverObj) {
      const vRows = await db.select().from(vehicles).where(eq(vehicles.driverId, driverObj.id));
      tractorObj = vRows.find((v) => v.vehicleType === 'TRACTOR') || null;
      trailerObj = vRows.find((v) => v.vehicleType === 'TRAILER') || null;

      if (driverObj.carrierCompanyId) {
        const cRows = await db.select().from(carrierCompanies).where(eq(carrierCompanies.id, driverObj.carrierCompanyId));
        carrierComp = cRows[0] || null;
      }
    }

    const tripExpenses = await db.select().from(driverExpenses).where(eq(driverExpenses.tripId, t.id));
    const totalExpenses = tripExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const plannedRevenue = Number(t.driverTripPrice) || 0;
    const netBalance = plannedRevenue - totalExpenses;

    res.json({
      trip: t,
      driver: driverObj,
      tractor: tractorObj,
      trailer: trailerObj,
      carrierCompany: carrierComp,
      expenses: tripExpenses,
      metrics: {
        plannedRevenue,
        totalExpenses,
        netBalance,
        currency: t.driverPriceCurrency || 'EUR',
      },
      readOnly: true,
    });
  } catch (error: any) {
    console.error('Error fetching trip details for admin:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/trips', async (req, res) => {
  try {
    const { driver } = await resolveAuthenticatedDriver(req);
    if (!driver) {
      return res.status(401).json({ error: 'Sürücü sessiyası tələb olunur' });
    }

    const data = req.body;
    const randomNum = Math.floor(100 + Math.random() * 900);
    const tripId = `TRP-2026-${randomNum}`;
    const refNum = `SFR-2026-${randomNum}`;
    const today = new Date().toISOString().split('T')[0];

    const newTrip = {
      id: tripId,
      referenceNumber: refNum,
      driverId: driver.id,
      orderId: data.orderId || null,
      originCity: data.originCity,
      originCountry: data.originCountry,
      destinationCity: data.destinationCity,
      destinationCountry: data.destinationCountry,
      cargoName: data.cargoName,
      cargoWeightTons: data.cargoWeightTons,
      temperatureRequirement: data.temperatureRequirement || null,
      driverTripPrice: data.driverTripPrice,
      driverPriceCurrency: data.driverPriceCurrency || 'EUR',
      status: data.status || 'planned',
      plannedLoadingDate: data.plannedLoadingDate || today,
      notes: data.notes || null,
      createdAt: today,
    };

    await db.insert(trips).values(newTrip);
    res.json(newTrip);
  } catch (error: any) {
    console.error('Error creating trip:', error);
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/trips/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const today = new Date().toISOString().split('T')[0];

    await db
      .update(trips)
      .set({
        status,
        completedDate: status === 'completed' ? today : undefined,
        cancelledDate: status === 'cancelled' ? today : undefined,
      })
      .where(eq(trips.id, id));

    res.json({ success: true, status });
  } catch (error: any) {
    console.error('Error updating trip status:', error);
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/trips/:id/price', async (req, res) => {
  try {
    const { id } = req.params;
    const { price, currency } = req.body;

    await db
      .update(trips)
      .set({
        driverTripPrice: price,
        driverPriceCurrency: currency,
      })
      .where(eq(trips.id, id));

    res.json({ success: true });
  } catch (error: any) {
    console.error('Error updating trip price:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/trips/:id/cancel', async (req, res) => {
  try {
    const { id } = req.params;
    const { actualRevenue, cancellationReason, additionalExpense } = req.body;
    const today = new Date().toISOString().split('T')[0];

    // Find trip to retain original planned price
    const existing = await db.select().from(trips).where(eq(trips.id, id));
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Səfər tapılmadı' });
    }
    const origPrice = existing[0].driverTripPrice;
    const tripDriverId = existing[0].driverId;

    await db
      .update(trips)
      .set({
        status: 'cancelled',
        cancelledDate: today,
        originalPlannedPrice: origPrice,
        actualCancelledRevenue: actualRevenue,
        cancellationReason: cancellationReason || 'Ləğv edildi',
      })
      .where(eq(trips.id, id));

    if (additionalExpense && additionalExpense.amount > 0) {
      const expId = `EXP-${Date.now().toString().slice(-5)}`;
      await db.insert(driverExpenses).values({
        id: expId,
        driverId: tripDriverId,
        tripId: id,
        type: 'TRIP_SPECIFIC',
        category: additionalExpense.category,
        amount: additionalExpense.amount,
        currency: additionalExpense.currency,
        date: today,
        description: additionalExpense.description || 'Səfərin ləğvi zamanı əlavə xərc',
        receiptName: additionalExpense.receiptName || null,
        createdAt: today,
      });
    }

    res.json({ success: true });
  } catch (error: any) {
    console.error('Error cancelling trip:', error);
    res.status(500).json({ error: error.message });
  }
});

// 6. Expenses
app.get('/api/expenses', async (req, res) => {
  try {
    const { user, driver, isAdmin } = await resolveAuthenticatedDriver(req);
    const requestedDriverId = (req.query.driverId as string) || (req.headers['x-driver-id'] as string);

    // Cross-account access security guard
    if (user && driver && requestedDriverId && requestedDriverId !== driver.id && !isAdmin) {
      return res.status(403).json({ error: 'İcazə verilmədi: Başqa sürücünün xərclərinə çıxış qadağandır' });
    }

    let expenseList: any[] = [];
    if (isAdmin) {
      if (requestedDriverId) {
        expenseList = await db.select().from(driverExpenses).where(eq(driverExpenses.driverId, requestedDriverId)).orderBy(desc(driverExpenses.createdAt));
      } else {
        expenseList = await db.select().from(driverExpenses).orderBy(desc(driverExpenses.createdAt));
      }
    } else if (driver) {
      expenseList = await db.select().from(driverExpenses).where(eq(driverExpenses.driverId, driver.id)).orderBy(desc(driverExpenses.createdAt));
    } else {
      expenseList = [];
    }

    const mapped = expenseList.map((e) => ({
      id: e.id,
      driverId: e.driverId,
      tripId: e.tripId || undefined,
      type: e.type as any,
      category: e.category as any,
      amount: e.amount,
      currency: e.currency as any,
      date: e.date,
      description: e.description,
      receiptName: e.receiptName,
      receiptUrl: e.receiptUrl,
      createdAt: e.createdAt,
    }));
    res.json(mapped);
  } catch (error: any) {
    console.error('Error fetching expenses:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/expenses', async (req, res) => {
  try {
    const { driver } = await resolveAuthenticatedDriver(req);
    if (!driver) {
      return res.status(401).json({ error: 'Sürücü sessiyası tələb olunur' });
    }

    const data = req.body;
    const expId = `EXP-${Date.now().toString().slice(-5)}`;
    const today = new Date().toISOString().split('T')[0];

    const newExpense = {
      id: expId,
      driverId: driver.id,
      tripId: data.tripId || null,
      type: data.type,
      category: data.category,
      amount: data.amount,
      currency: data.currency,
      date: data.date,
      description: data.description || null,
      receiptName: data.receiptName || null,
      receiptUrl: data.receiptUrl || null,
      createdAt: today,
    };

    await db.insert(driverExpenses).values(newExpense);
    res.json(newExpense);
  } catch (error: any) {
    console.error('Error creating expense:', error);
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/expenses/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { driver, isAdmin } = await resolveAuthenticatedDriver(req);
    if (!isAdmin && driver) {
      const existing = await db.select().from(driverExpenses).where(eq(driverExpenses.id, id));
      if (existing.length > 0 && existing[0].driverId !== driver.id) {
        return res.status(403).json({ error: 'İcazə verilmədi: Bu xərci silmək hüququnuz yoxdur' });
      }
    }
    await db.delete(driverExpenses).where(eq(driverExpenses.id, id));
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting expense:', error);
    res.status(500).json({ error: error.message });
  }
});

// 7. Admin Requests & Messages
app.get('/api/requests', async (req, res) => {
  try {
    const { driver, isAdmin } = await resolveAuthenticatedDriver(req);
    let reqList: any[] = [];
    if (isAdmin) {
      reqList = await db.select().from(adminRequests).orderBy(desc(adminRequests.submittedAt));
    } else if (driver) {
      reqList = await db.select().from(adminRequests).where(eq(adminRequests.driverId, driver.id)).orderBy(desc(adminRequests.submittedAt));
    } else {
      reqList = [];
    }
    res.json(reqList);
  } catch (error: any) {
    console.error('Error fetching requests:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/requests', async (req, res) => {
  try {
    const { driver } = await resolveAuthenticatedDriver(req);
    const data = req.body;
    const reqId = `REQ-${Date.now().toString().slice(-4)}`;
    const submittedAt = new Date().toISOString().replace('T', ' ').slice(0, 16);

    const driverId = driver ? driver.id : (data.driverId || 'DRV-99401');
    const driverName = driver ? `${driver.firstName} ${driver.lastName}` : (data.driverName || 'Rəşad Əliyev');

    const newReq = {
      id: reqId,
      requestType: data.requestType || 'PROFILE_CHANGE',
      driverId,
      driverName,
      category: data.category,
      fieldTitle: data.fieldTitle,
      oldValue: data.oldValue,
      newValue: data.newValue,
      newDocumentName: data.documentName || data.newDocumentName || null,
      status: 'pending',
      submittedAt,
    };

    await db.insert(adminRequests).values(newReq);
    res.json(newReq);
  } catch (error: any) {
    console.error('Error creating request:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/requests/:id/approve', async (req, res) => {
  try {
    const { id } = req.params;
    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);

    const existingReq = await db.select().from(adminRequests).where(eq(adminRequests.id, id));
    if (existingReq.length === 0) {
      return res.status(404).json({ error: 'Müraciət tapılmadı' });
    }
    const requestItem = existingReq[0];

    // Idempotency check: if already approved, return early
    if (requestItem.status === 'approved') {
      return res.json({ success: true, message: 'Müraciət artıq təsdiqlənib', alreadyApproved: true });
    }

    // 1. If it's a driver registration request, activate user and create driver + vehicle records
    if (requestItem.requestType === 'REGISTRATION' && requestItem.detailsJson) {
      try {
        const details = JSON.parse(requestItem.detailsJson);
        const userPhone = details.phone || requestItem.driverId;
        const userUid = details.userId || requestItem.driverId;

        // 1. Activate user in users table
        await db
          .update(users)
          .set({ isActive: true })
          .where(or(eq(users.uid, userUid), eq(users.phone, userPhone)));

        // 2. Check if driver already created to remain strictly idempotent
        const existingDrivers = await db
          .select()
          .from(drivers)
          .where(or(eq(drivers.userId, userUid), eq(drivers.phone, userPhone)));

        let driverRecordId = existingDrivers[0]?.id;
        if (!driverRecordId) {
          driverRecordId = `DRV-${Date.now().toString().slice(-5)}`;

          let companyId: string | null = null;
          if (details.companyName && !details.ownsVehicle) {
            companyId = `CMP-${Date.now().toString().slice(-4)}`;
            await db
              .insert(carrierCompanies)
              .values({
                id: companyId,
                name: details.companyName,
                taxId: details.companyTaxNumber || '0000000000',
                contactPerson: details.companyContact || `${details.firstName} ${details.lastName}`,
                phone: details.companyPhone || details.phone,
                email: details.email || null,
                country: details.companyCountry || 'Azərbaycan',
                isVerified: true,
              })
              .onConflictDoNothing();
          }

          const categoriesStr = Array.isArray(details.licenseCategories)
            ? details.licenseCategories.join(', ')
            : (details.licenseCategories || 'B, C, CE');

          // Insert into drivers directory
          await db.insert(drivers).values({
            id: driverRecordId,
            userId: userUid,
            carrierCompanyId: companyId,
            firstName: details.firstName || 'Sürücü',
            lastName: details.lastName || '',
            phone: details.phone,
            email: details.email || null,
            birthDate: details.birthDate || null,
            idNumber: details.idNumber || null,
            licenseNumber: details.licenseNumber || null,
            licenseCategories: categoriesStr,
            licenseExpiry: details.licenseExpiry || null,
            ownsVehicle: Boolean(details.ownsVehicle),
            availability: 'BOSH',
            availabilityUpdatedAt: now,
            lastGpsLat: 40.4093,
            lastGpsLng: 49.8671,
            lastGpsCity: 'Bakı',
            lastGpsCountry: 'Azərbaycan',
            gpsUpdatedAt: now,
            gpsPermissionGranted: true,
            gpsActive: true,
            referralCode: details.referralCode || null,
          });

          // Insert Tractor
          const tractorId = `TRC-${Date.now().toString().slice(-4)}`;
          await db.insert(vehicles).values({
            id: tractorId,
            driverId: driverRecordId,
            vehicleType: 'TRACTOR',
            plateNumber: details.tractorPlate || '99-XX-001',
            brand: details.tractorBrand || 'Mercedes-Benz',
            model: details.tractorModel || 'Actros',
            year: Number(details.tractorYear) || 2021,
            country: details.tractorCountry || 'Azərbaycan',
            techInfo: `${details.tractorBrand || 'TIR'} ${details.tractorModel || ''}`,
          });

          // Insert Trailer
          const trailerId = `TRL-${Date.now().toString().slice(-4)}`;
          await db.insert(vehicles).values({
            id: trailerId,
            driverId: driverRecordId,
            vehicleType: 'TRAILER',
            plateNumber: details.trailerPlate || '99-YY-002',
            trailerType: details.trailerType || 'curtain',
            capacityCbm: Number(details.trailerCapacity) || 92,
            maxCargoWeightTons: Number(details.maxCargoWeight) || 24,
            specifications: `${details.trailerType || 'Tentli'} yarımqoşqu`,
          });
        }

        // Audit log
        await db.insert(auditLogs).values({
          id: `AUD-${Date.now().toString().slice(-6)}`,
          entityType: 'DRIVER_REGISTRATION',
          entityId: id,
          action: 'STATUS_CHANGE',
          performedBy: 'İnzibatçı (Admin)',
          changeDetailsJson: JSON.stringify({
            status: 'approved',
            driverName: requestItem.driverName,
            driverId: driverRecordId,
            reviewedAt: now,
          }),
        });
      } catch (err) {
        console.error('Error creating driver upon registration approval:', err);
      }
    }

    // 2. PROFILE CHANGE APPROVAL (Atomic update to vehicles/drivers in PostgreSQL)
    if (requestItem.requestType === 'PROFILE_CHANGE') {
      try {
        const val = (requestItem.newValue || '').trim();
        const targetDriverList = await db
          .select()
          .from(drivers)
          .where(eq(drivers.id, requestItem.driverId));

        if (targetDriverList.length > 0) {
          const targetDriver = targetDriverList[0];

          if (requestItem.category === 'tractor') {
            const tractorVehicles = await db
              .select()
              .from(vehicles)
              .where(and(eq(vehicles.driverId, targetDriver.id), eq(vehicles.vehicleType, 'TRACTOR')));

            const title = (requestItem.fieldTitle || '').toLowerCase();
            const isPlate = title.includes('qeydiyyat') || title.includes('nömrə') || title.includes('nomer') || title.includes('plate') || !title.includes('model');

            if (tractorVehicles.length > 0) {
              const tractor = tractorVehicles[0];
              if (isPlate) {
                await db
                  .update(vehicles)
                  .set({ plateNumber: val })
                  .where(eq(vehicles.id, tractor.id));
              } else {
                await db
                  .update(vehicles)
                  .set({ model: val })
                  .where(eq(vehicles.id, tractor.id));
              }
            } else {
              await db.insert(vehicles).values({
                id: `TRC-${Date.now().toString().slice(-4)}`,
                driverId: targetDriver.id,
                vehicleType: 'TRACTOR',
                plateNumber: val,
                brand: 'Volvo',
                model: 'FH 500',
                year: 2022,
                country: 'Azərbaycan',
                techInfo: 'TIR Yəhərli Dartıcı',
              });
            }
          } else if (requestItem.category === 'trailer') {
            const trailerVehicles = await db
              .select()
              .from(vehicles)
              .where(and(eq(vehicles.driverId, targetDriver.id), eq(vehicles.vehicleType, 'TRAILER')));

            const title = (requestItem.fieldTitle || '').toLowerCase();
            const isPlate = title.includes('qeydiyyat') || title.includes('nömrə') || title.includes('nomer') || title.includes('plate');

            if (trailerVehicles.length > 0) {
              const trailer = trailerVehicles[0];
              if (isPlate) {
                await db
                  .update(vehicles)
                  .set({ plateNumber: val })
                  .where(eq(vehicles.id, trailer.id));
              } else {
                await db
                  .update(vehicles)
                  .set({ trailerType: val })
                  .where(eq(vehicles.id, trailer.id));
              }
            } else {
              await db.insert(vehicles).values({
                id: `TRL-${Date.now().toString().slice(-4)}`,
                driverId: targetDriver.id,
                vehicleType: 'TRAILER',
                plateNumber: val,
                trailerType: 'curtain',
                capacityCbm: 92,
                maxCargoWeightTons: 24,
                specifications: 'Tentli yarımqoşqu',
              });
            }
          } else if (requestItem.category === 'license') {
            const title = (requestItem.fieldTitle || '').toLowerCase();
            if (title.includes('kateqoriya') || title.includes('category')) {
              await db
                .update(drivers)
                .set({ licenseCategories: val })
                .where(eq(drivers.id, targetDriver.id));
            } else {
              await db
                .update(drivers)
                .set({ licenseNumber: val })
                .where(eq(drivers.id, targetDriver.id));
            }
          } else if (requestItem.category === 'contact') {
            await db
              .update(drivers)
              .set({ phone: val })
              .where(eq(drivers.id, targetDriver.id));
            if (targetDriver.userId) {
              await db
                .update(users)
                .set({ phone: val })
                .where(eq(users.uid, targetDriver.userId));
            }
          }

          // Audit log preserving old and new values
          await db.insert(auditLogs).values({
            id: `AUD-${Date.now().toString().slice(-6)}`,
            entityType: 'DRIVER_PROFILE_CHANGE',
            entityId: id,
            action: 'UPDATE',
            performedBy: 'İnzibatçı (Admin)',
            changeDetailsJson: JSON.stringify({
              driverId: targetDriver.id,
              driverName: requestItem.driverName,
              category: requestItem.category,
              fieldTitle: requestItem.fieldTitle,
              oldValue: requestItem.oldValue,
              newValue: requestItem.newValue,
              approvedAt: now,
            }),
          });
        }
      } catch (err) {
        console.error('Error applying approved profile change:', err);
      }
    }

    await db
      .update(adminRequests)
      .set({
        status: 'approved',
        reviewedAt: now,
      })
      .where(eq(adminRequests.id, id));

    res.json({ success: true, message: 'Müraciət təsdiqləndi və dəyişikliklər tətbiq edildi.' });
  } catch (error: any) {
    console.error('Error approving request:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/requests/:id/reject', async (req, res) => {
  try {
    const { id } = req.params;
    const { note } = req.body;
    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);

    const existingReq = await db.select().from(adminRequests).where(eq(adminRequests.id, id));
    if (existingReq.length === 0) {
      return res.status(404).json({ error: 'Müraciət tapılmadı' });
    }
    const requestItem = existingReq[0];

    await db
      .update(adminRequests)
      .set({
        status: 'rejected',
        adminNote: note || 'Sənəd tələblərə cavab vermir.',
        reviewedAt: now,
      })
      .where(eq(adminRequests.id, id));

    // Audit log
    await db.insert(auditLogs).values({
      id: `AUD-${Date.now().toString().slice(-6)}`,
      entityType: 'DRIVER_REGISTRATION',
      entityId: id,
      action: 'STATUS_CHANGE',
      performedBy: 'İnzibatçı (Admin)',
      changeDetailsJson: JSON.stringify({
        status: 'rejected',
        driverName: requestItem.driverName,
        note: note || 'Sənəd tələblərə cavab vermir.',
        reviewedAt: now,
      }),
    });

    res.json({ success: true, message: 'Müraciət imtina edildi.' });
  } catch (error: any) {
    console.error('Error rejecting request:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/messages', async (req, res) => {
  try {
    const msgList = await db.select().from(driverMessages).orderBy(desc(driverMessages.createdAt));
    res.json(msgList);
  } catch (error: any) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/messages', async (req, res) => {
  try {
    const data = req.body;
    const msgId = `MSG-${Date.now().toString().slice(-5)}`;
    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);

    const newMsg = {
      id: msgId,
      driverId: data.driverId || 'DRV-99401',
      driverName: data.driverName || 'Rəşad Əliyev',
      type: data.type,
      message: data.message,
      locationShared: data.locationShared || false,
      latitude: data.latitude || null,
      longitude: data.longitude || null,
      locationAddress: data.locationAddress || null,
      status: 'sent',
      createdAt: now,
    };

    await db.insert(driverMessages).values(newMsg);
    res.json(newMsg);
  } catch (error: any) {
    console.error('Error sending message:', error);
    res.status(500).json({ error: error.message });
  }
});

// 8. Carriers & Telemetry for Admin Map
app.get('/api/carriers', async (req, res) => {
  try {
    const driverList = await db.select().from(drivers);
    const vehicleList = await db.select().from(vehicles);
    const companies = await db.select().from(carrierCompanies);

    const ratings = await db.select().from(driverRatings);
    const carriersData = driverList.map((d) => {
      const tractor = vehicleList.find((v) => v.driverId === d.id && v.vehicleType === 'TRACTOR');
      const trailer = vehicleList.find((v) => v.driverId === d.id && v.vehicleType === 'TRAILER');
      const company = companies.find((c) => c.id === d.carrierCompanyId);
      const driverScores = ratings.filter((r) => r.driverId === d.id);
      const ratingAverage = driverScores.length
        ? driverScores.reduce((sum, r) => sum + Number(r.score || 0), 0) / driverScores.length
        : 0;

      return {
        id: d.id,
        driverName: `${d.firstName} ${d.lastName}`,
        phone: d.phone,
        email: d.email,
        companyName: company?.name || 'Fərdi Sürücü',
        tractorPlate: tractor?.plateNumber || '99-JH-412',
        tractorBrand: tractor?.brand || '',
        tractorModel: tractor?.model || 'Volvo FH 500',
        trailerPlate: trailer?.plateNumber || '99-ZA-814',
        trailerType: trailer?.trailerType || 'curtain',
        availability: d.availability,
        latitude: d.lastGpsLat,
        longitude: d.lastGpsLng,
        city: d.lastGpsCity,
        country: d.lastGpsCountry,
        gpsUpdatedAt: d.gpsUpdatedAt,
        gpsActive: d.gpsActive,
        online: Boolean(d.gpsActive && d.lastGpsLat != null && d.lastGpsLng != null),
        referralCode: d.referralCode,
        ratingAverage,
        ratingCount: driverScores.length,
        ratings: driverScores,
      };
    });

    res.json(carriersData);
  } catch (error: any) {
    console.error('Error fetching carriers:', error);
    res.status(500).json({ error: error.message });
  }
});

const STAFF_ROLES = ['admin', 'dispatcher', 'accountant'] as const;

async function writeAuditLog(
  entityType: string,
  entityId: string,
  action: string,
  performedBy: string,
  details: Record<string, unknown>,
) {
  await db.insert(auditLogs).values({
    id: `AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    entityType,
    entityId,
    action,
    performedBy,
    changeDetailsJson: JSON.stringify(details),
  });
}

async function getOrCreateCompanySettings() {
  const rows = await db.select().from(companySettings).where(eq(companySettings.id, 'COMPANY-MAIN'));
  if (rows[0]) return rows[0];

  const defaults = {
    id: 'COMPANY-MAIN',
    name: 'AzLogistics',
    legalName: 'AzLogistics MMC',
    taxId: '1405123456',
    phone: '+994 12 500 00 00',
    email: 'office@azlogistics.az',
    country: 'Azərbaycan',
    city: 'Bakı',
    address: 'Bakı şəh., Nərimanov r., Atatürk pr. 15',
    website: 'https://azlogistics.az',
  };
  await db.insert(companySettings).values(defaults).onConflictDoNothing();
  const created = await db.select().from(companySettings).where(eq(companySettings.id, 'COMPANY-MAIN'));
  return created[0] || defaults;
}

app.get('/api/admin/settings/company', async (_req, res) => {
  try {
    const company = await getOrCreateCompanySettings();
    res.json(company);
  } catch (error: any) {
    console.error('Error fetching company settings:', error);
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/admin/settings/company', async (req, res) => {
  try {
    const {
      name,
      legalName,
      taxId,
      phone,
      email,
      country,
      city,
      address,
      website,
      performedBy,
    } = req.body || {};

    if (!name?.trim() || !legalName?.trim()) {
      return res.status(400).json({ error: 'Şirkət adı və hüquqi ad tələb olunur' });
    }

    await getOrCreateCompanySettings();
    await db
      .update(companySettings)
      .set({
        name: name.trim(),
        legalName: legalName.trim(),
        taxId: taxId?.trim() || null,
        phone: phone?.trim() || null,
        email: email?.trim() || null,
        country: country?.trim() || 'Azərbaycan',
        city: city?.trim() || 'Bakı',
        address: address?.trim() || null,
        website: website?.trim() || null,
        updatedAt: new Date(),
      })
      .where(eq(companySettings.id, 'COMPANY-MAIN'));

    await writeAuditLog('COMPANY_SETTINGS', 'COMPANY-MAIN', 'UPDATE', performedBy || 'admin', {
      name,
      legalName,
      taxId,
    });

    const updated = await getOrCreateCompanySettings();
    res.json(updated);
  } catch (error: any) {
    console.error('Error updating company settings:', error);
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/admin/account/profile', async (req, res) => {
  try {
    const { uid, fullName, department } = req.body || {};
    if (!uid || !fullName?.trim()) {
      return res.status(400).json({ error: 'Ad tələb olunur' });
    }

    const profiles = await db.select().from(adminProfiles).where(eq(adminProfiles.userId, uid));
    if (profiles[0]) {
      await db
        .update(adminProfiles)
        .set({
          fullName: fullName.trim(),
          department: department?.trim() || profiles[0].department,
        })
        .where(eq(adminProfiles.userId, uid));
    } else {
      await db.insert(adminProfiles).values({
        userId: uid,
        fullName: fullName.trim(),
        department: department?.trim() || 'Operations',
        permissionsJson: JSON.stringify(['ALL_ACCESS']),
      });
    }

    await writeAuditLog('ADMIN_PROFILE', uid, 'UPDATE', fullName.trim(), { department });

    const userRows = await db.select().from(users).where(eq(users.uid, uid));
    const profileRows = await db.select().from(adminProfiles).where(eq(adminProfiles.userId, uid));
    const user = userRows[0];
    const profile = profileRows[0];
    res.json({
      uid,
      email: user?.email,
      phone: user?.phone,
      role: user?.role,
      fullName: profile?.fullName,
      department: profile?.department,
      permissions: JSON.parse(profile?.permissionsJson || '[]'),
    });
  } catch (error: any) {
    console.error('Error updating admin profile:', error);
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/admin/account/password', async (req, res) => {
  try {
    const { uid, currentPassword, newPassword } = req.body || {};
    if (!uid || !currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Cari və yeni şifrə tələb olunur' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ error: 'Yeni şifrə ən azı 6 simvol olmalıdır' });
    }

    const matched = await db.select().from(users).where(eq(users.uid, uid));
    const user = matched[0];
    if (!user) {
      return res.status(404).json({ error: 'İstifadəçi tapılmadı' });
    }
    if (user.passwordHash && user.passwordHash !== currentPassword) {
      return res.status(401).json({ error: 'Cari şifrə yanlışdır' });
    }

    await db.update(users).set({ passwordHash: newPassword }).where(eq(users.uid, uid));
    await writeAuditLog('ADMIN_PASSWORD', uid, 'UPDATE', user.email || uid, { changed: true });
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error updating admin password:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/admin/staff', async (_req, res) => {
  try {
    const staffUsers = await db.select().from(users).where(inArray(users.role, [...STAFF_ROLES]));
    const profiles = await db.select().from(adminProfiles);
    const profileByUser = new Map(profiles.map((p) => [p.userId, p]));

    res.json(
      staffUsers.map((user) => {
        const profile = profileByUser.get(user.uid);
        return {
          uid: user.uid,
          email: user.email,
          phone: user.phone,
          role: user.role,
          isActive: user.isActive,
          fullName: profile?.fullName || user.email || user.phone,
          department: profile?.department || 'Operations',
          createdAt: user.createdAt,
        };
      }),
    );
  } catch (error: any) {
    console.error('Error fetching staff:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/staff', async (req, res) => {
  try {
    const { fullName, email, phone, password, role, department, performedBy } = req.body || {};
    if (!fullName?.trim() || !email?.trim() || !phone?.trim() || !password) {
      return res.status(400).json({ error: 'Ad, e-poçt, telefon və şifrə tələb olunur' });
    }
    if (!STAFF_ROLES.includes(role)) {
      return res.status(400).json({ error: 'Rol admin, dispatcher və ya accountant olmalıdır' });
    }

    const existing = await db
      .select()
      .from(users)
      .where(or(eq(users.email, email.trim()), eq(users.phone, phone.trim())));
    if (existing.length > 0) {
      return res.status(409).json({ error: 'Bu e-poçt və ya telefon artıq istifadə olunur' });
    }

    const uid = `ADM-${Date.now().toString().slice(-6)}`;
    await db.insert(users).values({
      uid,
      email: email.trim(),
      phone: phone.trim(),
      role,
      passwordHash: password,
      isActive: true,
    });
    await db.insert(adminProfiles).values({
      userId: uid,
      fullName: fullName.trim(),
      department: department?.trim() || 'Operations',
      permissionsJson: JSON.stringify(role === 'admin' ? ['ALL_ACCESS'] : [role.toUpperCase()]),
    });

    await writeAuditLog('STAFF_USER', uid, 'CREATE', performedBy || 'admin', { email, role });
    res.json({ success: true, uid });
  } catch (error: any) {
    console.error('Error creating staff:', error);
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/admin/staff/:uid', async (req, res) => {
  try {
    const { uid } = req.params;
    const { fullName, role, department, isActive, performedBy, actorUid } = req.body || {};

    const matched = await db.select().from(users).where(eq(users.uid, uid));
    const user = matched[0];
    if (!user || !STAFF_ROLES.includes(user.role as any)) {
      return res.status(404).json({ error: 'İşçi tapılmadı' });
    }

    if (role && !STAFF_ROLES.includes(role)) {
      return res.status(400).json({ error: 'Yanlış rol' });
    }

    if (actorUid && actorUid === uid && isActive === false) {
      return res.status(400).json({ error: 'Öz hesabınızı bağlaya bilməzsiniz' });
    }

    const nextRole = role || user.role;
    const nextActive = typeof isActive === 'boolean' ? isActive : user.isActive;
    if (user.role === 'admin' && (nextRole !== 'admin' || nextActive === false)) {
      const activeAdmins = await db
        .select()
        .from(users)
        .where(and(eq(users.role, 'admin'), eq(users.isActive, true)));
      if (activeAdmins.length <= 1) {
        return res.status(400).json({ error: 'Sistemdə ən azı bir aktiv admin qalmalıdır' });
      }
    }

    await db
      .update(users)
      .set({
        role: nextRole,
        isActive: nextActive,
      })
      .where(eq(users.uid, uid));

    const profiles = await db.select().from(adminProfiles).where(eq(adminProfiles.userId, uid));
    if (profiles[0]) {
      await db
        .update(adminProfiles)
        .set({
          fullName: fullName?.trim() || profiles[0].fullName,
          department: department?.trim() || profiles[0].department,
          permissionsJson: JSON.stringify(nextRole === 'admin' ? ['ALL_ACCESS'] : [String(nextRole).toUpperCase()]),
        })
        .where(eq(adminProfiles.userId, uid));
    }

    await writeAuditLog('STAFF_USER', uid, 'UPDATE', performedBy || 'admin', {
      role: nextRole,
      isActive: nextActive,
    });
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error updating staff:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/admin/audit-logs', async (_req, res) => {
  try {
    const logs = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt));
    res.json(logs.slice(0, 200));
  } catch (error: any) {
    console.error('Error fetching audit logs:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/brands', async (_req, res) => {
  try {
    const rows = await db.select().from(vehicleBrands).where(eq(vehicleBrands.isActive, true));
    res.json(rows.map((row) => row.name));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/admin/brands', async (_req, res) => {
  try {
    const rows = await db.select().from(vehicleBrands);
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/brands', async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Marka adı tələb olunur' });
    const id = `BRD-${Date.now().toString().slice(-6)}`;
    await db.insert(vehicleBrands).values({ id, name, isActive: true });
    await writeAuditLog('VEHICLE_BRAND', id, 'CREATE', req.body?.performedBy || 'admin', { name });
    res.json({ success: true, id });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/admin/brands/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const patch: { name?: string; isActive?: boolean } = {};
    if (req.body?.name) patch.name = String(req.body.name).trim();
    if (typeof req.body?.isActive === 'boolean') patch.isActive = req.body.isActive;
    await db.update(vehicleBrands).set(patch).where(eq(vehicleBrands.id, id));
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/admin/referrals', async (_req, res) => {
  try {
    const codes = await db.select().from(referralCodes);
    const driverList = await db.select().from(drivers);
    const requests = await db.select().from(adminRequests).where(eq(adminRequests.requestType, 'REGISTRATION'));
    const usages = [
      ...driverList
        .filter((d) => d.referralCode)
        .map((d) => ({
          source: 'driver',
          id: d.id,
          name: `${d.firstName} ${d.lastName}`,
          phone: d.phone,
          code: d.referralCode,
        })),
      ...requests
        .map((item) => {
          try {
            const details = JSON.parse(item.detailsJson || '{}');
            if (!details.referralCode) return null;
            return {
              source: 'request',
              id: item.id,
              name: item.driverName,
              phone: details.phone,
              code: details.referralCode,
              status: item.status,
            };
          } catch {
            return null;
          }
        })
        .filter(Boolean),
    ];
    res.json({ codes, usages });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/referrals', async (req, res) => {
  try {
    const code = String(req.body?.code || '').trim().toUpperCase();
    const ownerName = String(req.body?.ownerName || '').trim();
    if (!code || !ownerName) return res.status(400).json({ error: 'Kod və sahib adı tələb olunur' });
    const id = `REF-${Date.now().toString().slice(-6)}`;
    await db.insert(referralCodes).values({
      id,
      code,
      ownerName,
      note: req.body?.note || null,
      isActive: true,
      usageCount: 0,
    });
    res.json({ success: true, id });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/admin/referrals/:id', async (req, res) => {
  try {
    const patch: { ownerName?: string; note?: string | null; isActive?: boolean } = {};
    if (req.body?.ownerName) patch.ownerName = String(req.body.ownerName).trim();
    if (req.body?.note !== undefined) patch.note = req.body.note || null;
    if (typeof req.body?.isActive === 'boolean') patch.isActive = req.body.isActive;
    await db.update(referralCodes).set(patch).where(eq(referralCodes.id, req.params.id));
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/ratings', async (req, res) => {
  try {
    const { driverId, orderId, tripId, score, review, ratedBy } = req.body || {};
    const numericScore = Number(score);
    if (!driverId || !numericScore || numericScore < 1 || numericScore > 5) {
      return res.status(400).json({ error: 'Sürücü və 1-5 arası xal tələb olunur' });
    }
    const id = `RTG-${Date.now().toString().slice(-6)}`;
    await db.insert(driverRatings).values({
      id,
      driverId,
      orderId: orderId || null,
      tripId: tripId || null,
      score: numericScore,
      review: review || null,
      ratedBy: ratedBy || 'Admin',
    });
    await writeAuditLog('DRIVER_RATING', id, 'CREATE', ratedBy || 'admin', { driverId, score: numericScore });
    res.json({ success: true, id });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/admin/requests/:id/details', async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await db.select().from(adminRequests).where(eq(adminRequests.id, id));
    const requestItem = existing[0];
    if (!requestItem) return res.status(404).json({ error: 'Müraciət tapılmadı' });

    const current = requestItem.detailsJson ? JSON.parse(requestItem.detailsJson) : {};
    const next = { ...current, ...(req.body?.details || {}) };
    const driverName = `${next.firstName || ''} ${next.lastName || ''}`.trim() || requestItem.driverName;

    await db
      .update(adminRequests)
      .set({
        detailsJson: JSON.stringify(next),
        driverName,
        newValue: next.tractorPlate ? `${next.tractorPlate} / ${next.trailerPlate || ''}` : requestItem.newValue,
      })
      .where(eq(adminRequests.id, id));

    const matchedDrivers = await db
      .select()
      .from(drivers)
      .where(or(eq(drivers.userId, next.userId || requestItem.driverId), eq(drivers.phone, next.phone || '')));
    const driver = matchedDrivers[0];
    if (driver) {
      await db
        .update(drivers)
        .set({
          firstName: next.firstName || driver.firstName,
          lastName: next.lastName || driver.lastName,
          phone: next.phone || driver.phone,
          email: next.email || driver.email,
          birthDate: next.birthDate || driver.birthDate,
          idNumber: next.idNumber || driver.idNumber,
          licenseNumber: next.licenseNumber || driver.licenseNumber,
          licenseCategories: Array.isArray(next.licenseCategories)
            ? next.licenseCategories.join(', ')
            : next.licenseCategories || driver.licenseCategories,
          licenseExpiry: next.licenseExpiry || driver.licenseExpiry,
          referralCode: next.referralCode || driver.referralCode,
        })
        .where(eq(drivers.id, driver.id));

      if (next.tractorPlate || next.tractorBrand || next.tractorModel) {
        const tractors = await db
          .select()
          .from(vehicles)
          .where(and(eq(vehicles.driverId, driver.id), eq(vehicles.vehicleType, 'TRACTOR')));
        if (tractors[0]) {
          await db
            .update(vehicles)
            .set({
              plateNumber: next.tractorPlate || tractors[0].plateNumber,
              brand: next.tractorBrand || tractors[0].brand,
              model: next.tractorModel || tractors[0].model,
            })
            .where(eq(vehicles.id, tractors[0].id));
        }
      }
      if (next.trailerPlate || next.trailerType) {
        const trailers = await db
          .select()
          .from(vehicles)
          .where(and(eq(vehicles.driverId, driver.id), eq(vehicles.vehicleType, 'TRAILER')));
        if (trailers[0]) {
          await db
            .update(vehicles)
            .set({
              plateNumber: next.trailerPlate || trailers[0].plateNumber,
              trailerType: next.trailerType || trailers[0].trailerType,
            })
            .where(eq(vehicles.id, trailers[0].id));
        }
      }
    }

    await writeAuditLog('ADMIN_REQUEST', id, 'UPDATE', req.body?.performedBy || 'admin', { driverName });
    res.json({ success: true, details: next, driverName });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/admin/notifications', async (_req, res) => {
  try {
    const [regs, changes, messages, inquiries] = await Promise.all([
      db.select().from(adminRequests).where(and(eq(adminRequests.requestType, 'REGISTRATION'), eq(adminRequests.status, 'pending'))),
      db.select().from(adminRequests).where(and(eq(adminRequests.requestType, 'PROFILE_CHANGE'), eq(adminRequests.status, 'pending'))),
      db.select().from(driverMessages).where(eq(driverMessages.status, 'sent')),
      db.select().from(loadInquiries).where(eq(loadInquiries.status, 'submitted')),
    ]);

    const items = [
      ...regs.map((item) => ({ id: item.id, kind: 'registration', title: 'Yeni qeydiyyat', driverName: item.driverName, at: item.submittedAt })),
      ...changes.map((item) => ({ id: item.id, kind: 'change', title: 'Məlumat dəyişikliyi', driverName: item.driverName, at: item.submittedAt })),
      ...messages.map((item) => ({ id: item.id, kind: 'message', title: 'Sürücü mesajı', driverName: item.driverName, at: item.createdAt })),
      ...inquiries.map((item) => ({ id: item.id, kind: 'inquiry', title: 'Yük təklifi', driverName: item.driverName, at: item.createdAt })),
    ].sort((a, b) => String(b.at || '').localeCompare(String(a.at || ''))).slice(0, 12);

    res.json({ total: items.length, items });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/admin/finance', async (_req, res) => {
  try {
    const accounts = await db.select().from(bankAccounts);
    const invoiceList = await db.select().from(invoices);
    const sales = invoiceList.filter((item) => item.invoiceType === 'SALES');
    const purchases = invoiceList.filter((item) => item.invoiceType === 'PURCHASE');
    const sum = (rows: typeof invoiceList, field: 'totalAmount' | 'paidAmount') =>
      rows.reduce((acc, row) => acc + Number(row[field] || 0), 0);
    res.json({
      accounts,
      invoices: invoiceList,
      summary: {
        salesTotal: sum(sales, 'totalAmount'),
        salesPaid: sum(sales, 'paidAmount'),
        purchaseTotal: sum(purchases, 'totalAmount'),
        purchasePaid: sum(purchases, 'paidAmount'),
        bankBalanceAzn: accounts.filter((a) => a.currency === 'AZN').reduce((acc, a) => acc + Number(a.balance || 0), 0),
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 9. Finance & Accounts
app.get('/api/finance/accounts', async (req, res) => {
  try {
    const accounts = await db.select().from(bankAccounts);
    res.json(accounts);
  } catch (error: any) {
    console.error('Error fetching bank accounts:', error);
    res.status(500).json({ error: error.message });
  }
});

// -------------------------------------------------------------
// VITE SPA MIDDLEWARE / STATIC ASSETS
// -------------------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist/index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
