import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.appSetting.findUnique({ where: { key: "seeded" } });
  if (existing) {
    console.log("Seed already applied");
    return;
  }

  const adminHash = await bcrypt.hash("Admin1234!", 10);
  const driverHash = await bcrypt.hash("Driver1234!", 10);

  const admin = await prisma.user.create({
    data: {
      phone: "+994501000001",
      email: "admin@azlogistics.local",
      role: "admin",
      passwordHash: adminHash,
      fullName: "Adil İdarəçi",
      department: "İdarəetmə",
      permissions: ["*"],
    },
  });

  await prisma.user.create({
    data: {
      phone: "+994501000002",
      email: "finance@azlogistics.local",
      role: "accountant",
      passwordHash: adminHash,
      fullName: "Leyla Məmmədova",
      department: "Maliyyə",
      permissions: ["finance", "orders.read"],
    },
  });

  const carrier = await prisma.carrier.create({
    data: {
      name: "Xəzər Trans MMC",
      taxId: "1234567891",
      contactPerson: "Rəşad Quliyev",
      phone: "+994501110000",
      email: "info@xezertrans.az",
      country: "Azərbaycan",
      address: "Bakı, Nəsimi",
      isVerified: true,
    },
  });

  const driverUser = await prisma.user.create({
    data: {
      phone: "+994501112233",
      role: "driver",
      passwordHash: driverHash,
      fullName: "Elvin Həsənov",
      isActive: true,
    },
  });

  const driver = await prisma.driver.create({
    data: {
      userId: driverUser.id,
      carrierId: carrier.id,
      firstName: "Elvin",
      lastName: "Həsənov",
      phone: driverUser.phone,
      licenseNumber: "AZ-99281",
      licenseCategories: "C, CE",
      plateNumber: "10-AA-101",
      availability: "BOSH",
      lastGpsLat: 40.4093,
      lastGpsLng: 49.8671,
      lastGpsCity: "Bakı",
      gpsUpdatedAt: new Date(),
      vehicles: {
        create: [
          { vehicleType: "TRACTOR", plateNumber: "10-AA-101", brand: "Volvo", trailerType: "curtain" },
          { vehicleType: "TRAILER", plateNumber: "10-BB-202", trailerType: "curtain", capacityCbm: 86, maxWeightTons: 22 },
        ],
      },
    },
  });

  const customer = await prisma.customer.create({
    data: {
      name: "Bakı Food MMC",
      taxId: "9900112233",
      city: "Bakı",
      country: "Azərbaycan",
      contactPerson: "Nigar Əliyeva",
      contactPhone: "+994502223344",
      email: "logistics@bakifood.az",
      paymentTermsDays: 21,
      contacts: {
        create: {
          name: "Nigar Əliyeva",
          role: "Logistika",
          phone: "+994502223344",
          email: "nigar@bakifood.az",
          isPrimary: true,
        },
      },
    },
  });

  const load = await prisma.load.create({
    data: {
      referenceNumber: "LD-1001",
      customerId: customer.id,
      originCity: "Bakı",
      originCountry: "Azərbaycan",
      destCity: "İstanbul",
      destCountry: "Türkiyə",
      cargoName: "Qida məhsulları",
      cargoWeightTons: 18.4,
      shipmentModel: "FTL",
      loadingDate: "2026-12-08",
      requiredTrailerType: "curtain",
      lifecycle: "Qiymətləndirilən",
      targetPrice: 1850,
      currency: "EUR",
    },
  });

  await prisma.loadInquiry.createMany({
    data: Array.from({ length: 8 }, (_, index) => ({
      loadId: load.id,
      driverId: driver.id,
      requestedPrice: 1700 + index * 25,
      currency: "EUR",
      message: `Yük tələbi #${index + 1}`,
      status: "submitted",
    })),
  });

  await prisma.adminRequest.create({
    data: {
      requestType: "PROFILE_CHANGE",
      driverId: driver.id,
      driverName: "Elvin Həsənov",
      fieldTitle: "Telefon",
      oldValue: "+994501112233",
      newValue: "+994501119999",
      status: "pending",
    },
  });

  await prisma.driverMessage.createMany({
    data: Array.from({ length: 5 }, (_, index) => ({
      driverId: driver.id,
      type: index === 4 ? "emergency" : "contact_admin",
      message: index === 4 ? "Gömrükdə gözləyirəm, sənəd lazımdır." : `Sürücü mesajı #${index + 1}`,
      status: "sent",
      locationShared: index === 4,
      latitude: index === 4 ? 41.0082 : null,
      longitude: index === 4 ? 28.9784 : null,
      locationAddress: index === 4 ? "İstanbul gömrük" : null,
    })),
  });

  const order = await prisma.order.create({
    data: {
      referenceNumber: "OR-1001",
      customerId: customer.id,
      carrierId: carrier.id,
      driverId: driver.id,
      originCity: "Sumqayıt",
      originCountry: "Azərbaycan",
      destinationCity: "Tbilisi",
      destinationCountry: "Gürcüstan",
      cargoName: "Tikinti materialı",
      cargoWeightTons: 20,
      salesPrice: 980,
      purchasePrice: 760,
      status: "in_transit",
      dispatcherName: admin.fullName,
      lines: {
        create: [
          { lineType: "SALES_BASE", description: "Daşıma", amount: 980, currency: "EUR" },
          { lineType: "PURCHASE_BASE", description: "Daşıyıcı", amount: 760, currency: "EUR" },
        ],
      },
    },
  });

  await prisma.trip.create({
    data: {
      referenceNumber: "TR-1001",
      driverId: driver.id,
      orderId: order.id,
      originCity: order.originCity,
      originCountry: order.originCountry,
      destinationCity: order.destinationCity,
      destinationCountry: order.destinationCountry,
      cargoName: order.cargoName,
      cargoWeightTons: order.cargoWeightTons,
      price: 760,
      status: "in_progress",
      plannedLoadingDate: "2026-12-04",
    },
  });

  const account = await prisma.bankAccount.create({
    data: {
      accountName: "Əsas EUR",
      accountNumber: "AZ21NABZ01350100000001234567",
      bankName: "ABB",
      currency: "EUR",
      balance: 12450,
      accountType: "BANK",
    },
  });

  await prisma.bankAccount.create({
    data: {
      accountName: "Kassa AZN",
      accountNumber: "CASH-AZN",
      bankName: "Kassa",
      currency: "AZN",
      balance: 3200,
      accountType: "CASH",
    },
  });

  await prisma.invoice.create({
    data: {
      invoiceNumber: "INV-1001",
      orderId: order.id,
      invoiceType: "SALES",
      counterpartyName: customer.name,
      totalAmount: 980,
      paidAmount: 0,
      currency: "EUR",
      status: "UNPAID",
      issueDate: "2026-12-03",
      dueDate: "2026-12-24",
      items: {
        create: {
          description: "Sumqayıt → Tbilisi daşıma",
          quantity: 1,
          unitPrice: 980,
          totalPrice: 980,
          currency: "EUR",
        },
      },
    },
  });

  await prisma.ledgerTransaction.create({
    data: {
      bankAccountId: account.id,
      transactionType: "INCOME",
      amount: 1500,
      currency: "EUR",
      category: "OPENING",
      description: "Açılış balansı",
    },
  });

  await prisma.appSetting.create({
    data: {
      key: "company",
      value: {
        name: "AzLogistics",
        legalName: "AzLogistics MMC",
        defaultCurrency: "EUR",
        language: "az",
      },
    },
  });

  await prisma.appSetting.create({ data: { key: "seeded", value: true } });
  console.log("Seed applied");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
