import { Router } from "express";
import { z } from "zod";
import { prisma } from "@logis/database";
import { TRIP_STATUSES } from "@logis/shared";
import { asyncRoute, parseBody } from "../lib/http";
import { requireAuth } from "../middleware/auth";
import { writeAudit } from "../lib/audit";

export const tripsRouter = Router();
tripsRouter.use(requireAuth("admin", "dispatcher", "accountant"));

tripsRouter.get(
  "/",
  asyncRoute(async (_req, res) => {
    const trips = await prisma.trip.findMany({
      include: { driver: true, order: true },
      orderBy: { createdAt: "desc" },
    });
    res.json(trips);
  }),
);

tripsRouter.put(
  "/:id/status",
  requireAuth("admin", "dispatcher"),
  asyncRoute(async (req, res) => {
    const body = parseBody(z.object({ status: z.enum(TRIP_STATUSES) }), req);
    const trip = await prisma.trip.update({ where: { id: req.params.id }, data: { status: body.status } });
    if (trip.orderId && (body.status === "in_progress" || body.status === "completed")) {
      await prisma.order.update({
        where: { id: trip.orderId },
        data: { status: body.status === "completed" ? "completed" : "in_transit" },
      });
    }
    await writeAudit("trip", trip.id, "STATUS_CHANGE", req.actor!.id, { status: body.status });
    res.json(trip);
  }),
);

export const carriersRouter = Router();
carriersRouter.use(requireAuth("admin", "dispatcher"));

carriersRouter.get(
  "/",
  asyncRoute(async (_req, res) => {
    const carriers = await prisma.carrier.findMany({
      include: { _count: { select: { drivers: true, orders: true } } },
      orderBy: { name: "asc" },
    });
    res.json(carriers);
  }),
);

carriersRouter.post(
  "/",
  asyncRoute(async (req, res) => {
    const body = parseBody(
      z.object({
        name: z.string().min(2),
        taxId: z.string().min(3),
        contactPerson: z.string().min(2),
        phone: z.string().min(7),
        email: z.string().email().optional().or(z.literal("")),
        country: z.string().min(2),
        address: z.string().optional(),
      }),
      req,
    );
    const carrier = await prisma.carrier.create({
      data: { ...body, email: body.email || null, isVerified: false },
    });
    res.status(201).json(carrier);
  }),
);

export const financeRouter = Router();
financeRouter.use(requireAuth("admin", "accountant", "dispatcher"));

financeRouter.get(
  "/accounts",
  asyncRoute(async (_req, res) => {
    const accounts = await prisma.bankAccount.findMany({ orderBy: { accountName: "asc" } });
    res.json(accounts);
  }),
);

financeRouter.get(
  "/invoices",
  asyncRoute(async (_req, res) => {
    const invoices = await prisma.invoice.findMany({
      include: { order: true, payments: true },
      orderBy: { createdAt: "desc" },
    });
    res.json(invoices);
  }),
);

financeRouter.post(
  "/invoices/:id/payments",
  requireAuth("admin", "accountant"),
  asyncRoute(async (req, res) => {
    const body = parseBody(
      z.object({
        amount: z.number().positive(),
        bankAccountId: z.string().min(1),
        paymentDate: z.string().min(8),
        referenceNo: z.string().optional(),
      }),
      req,
    );
    const invoice = await prisma.invoice.findUnique({ where: { id: req.params.id } });
    if (!invoice) {
      res.status(404).json({ message: "Faktura tapılmadı" });
      return;
    }
    const paidAmount = invoice.paidAmount + body.amount;
    const status = paidAmount >= invoice.totalAmount ? "PAID" : "PARTIALLY_PAID";
    const [payment] = await prisma.$transaction([
      prisma.invoicePayment.create({
        data: {
          invoiceId: invoice.id,
          amount: body.amount,
          currency: invoice.currency,
          bankAccountId: body.bankAccountId,
          paymentDate: body.paymentDate,
          referenceNo: body.referenceNo,
          recordedBy: req.actor!.name,
        },
      }),
      prisma.invoice.update({ where: { id: invoice.id }, data: { paidAmount, status } }),
      prisma.bankAccount.update({
        where: { id: body.bankAccountId },
        data: { balance: { increment: invoice.invoiceType === "SALES" ? body.amount : -body.amount } },
      }),
      prisma.ledgerTransaction.create({
        data: {
          bankAccountId: body.bankAccountId,
          transactionType: invoice.invoiceType === "SALES" ? "INCOME" : "EXPENSE",
          amount: body.amount,
          currency: invoice.currency,
          category: "INVOICE",
          description: `${invoice.invoiceNumber} ödənişi`,
        },
      }),
    ]);
    await writeAudit("invoice", invoice.id, "PAYMENT", req.actor!.id, { amount: body.amount, status });
    res.status(201).json(payment);
  }),
);

export const settingsRouter = Router();

settingsRouter.get(
  "/",
  requireAuth("admin", "dispatcher", "accountant"),
  asyncRoute(async (_req, res) => {
    const company = await prisma.appSetting.findUnique({ where: { key: "company" } });
    res.json(company?.value ?? {});
  }),
);

settingsRouter.put(
  "/",
  requireAuth("admin"),
  asyncRoute(async (req, res) => {
    const body = parseBody(
      z.object({
        name: z.string().min(2),
        legalName: z.string().min(2),
        defaultCurrency: z.string().min(3),
        language: z.enum(["az", "ru"]),
      }),
      req,
    );
    const saved = await prisma.appSetting.upsert({
      where: { key: "company" },
      create: { key: "company", value: body },
      update: { value: body },
    });
    res.json(saved.value);
  }),
);
