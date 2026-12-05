import { Router } from "express";
import { z } from "zod";
import { prisma } from "@logis/database";
import { LOAD_LIFECYCLE } from "@logis/shared";
import { asyncRoute, HttpError, parseBody } from "../lib/http";
import { requireAuth } from "../middleware/auth";
import { nextReference, writeAudit } from "../lib/audit";

const loadSchema = z.object({
  customerId: z.string().optional(),
  originCity: z.string().min(2),
  originCountry: z.string().min(2),
  destCity: z.string().min(2),
  destCountry: z.string().min(2),
  cargoName: z.string().min(2),
  cargoWeightTons: z.number().positive(),
  shipmentModel: z.enum(["FTL", "VOLUME"]).default("FTL"),
  loadingDate: z.string().min(8),
  requiredTrailerType: z.string().min(2),
  specialRequirements: z.string().optional(),
  targetPrice: z.number().optional(),
  currency: z.string().default("EUR"),
});

const confirmSchema = z.object({
  driverId: z.string().min(1),
  salesPrice: z.number().positive(),
  purchasePrice: z.number().positive(),
});

export const loadsRouter = Router();
loadsRouter.use(requireAuth("admin", "dispatcher", "accountant"));

loadsRouter.get(
  "/",
  asyncRoute(async (_req, res) => {
    const loads = await prisma.load.findMany({
      include: { customer: true, confirmedDriver: true, _count: { select: { inquiries: true } } },
      orderBy: { createdAt: "desc" },
    });
    res.json(loads);
  }),
);

loadsRouter.post(
  "/",
  requireAuth("admin", "dispatcher"),
  asyncRoute(async (req, res) => {
    const body = parseBody(loadSchema, req);
    const count = await prisma.load.count();
    const load = await prisma.load.create({
      data: { ...body, referenceNumber: await nextReference("LD", count) },
    });
    await writeAudit("load", load.id, "CREATE", req.actor!.id, { referenceNumber: load.referenceNumber });
    res.status(201).json(load);
  }),
);

loadsRouter.put(
  "/:id",
  requireAuth("admin", "dispatcher"),
  asyncRoute(async (req, res) => {
    const body = parseBody(loadSchema.partial(), req);
    const load = await prisma.load.update({ where: { id: req.params.id }, data: body });
    res.json(load);
  }),
);

loadsRouter.post(
  "/:id/lifecycle",
  requireAuth("admin", "dispatcher"),
  asyncRoute(async (req, res) => {
    const body = parseBody(z.object({ lifecycle: z.enum(LOAD_LIFECYCLE) }), req);
    const load = await prisma.load.update({
      where: { id: req.params.id },
      data: { lifecycle: body.lifecycle },
    });
    await writeAudit("load", load.id, "STATUS_CHANGE", req.actor!.id, { lifecycle: body.lifecycle });
    res.json(load);
  }),
);

loadsRouter.post(
  "/:id/confirm",
  requireAuth("admin", "dispatcher"),
  asyncRoute(async (req, res) => {
    const body = parseBody(confirmSchema, req);
    const load = await prisma.load.findUnique({ where: { id: req.params.id } });
    if (!load) throw new HttpError(404, "Yük tapılmadı");
    if (load.lifecycle === "Təsdiq" || load.lifecycle === "Ləğv") {
      throw new HttpError(409, "Bu yük artıq bağlanıb");
    }
    const driver = await prisma.driver.findUnique({ where: { id: body.driverId }, include: { user: true } });
    if (!driver) throw new HttpError(404, "Sürücü tapılmadı");

    const [orderCount, tripCount] = await Promise.all([prisma.order.count(), prisma.trip.count()]);
    const result = await prisma.$transaction(async (tx) => {
      const updatedLoad = await tx.load.update({
        where: { id: load.id },
        data: {
          lifecycle: "Təsdiq",
          salesPrice: body.salesPrice,
          confirmedDriverId: driver.id,
        },
      });
      const order = await tx.order.create({
        data: {
          referenceNumber: await nextReference("OR", orderCount),
          loadId: load.id,
          customerId: load.customerId,
          carrierId: driver.carrierId,
          driverId: driver.id,
          originCity: load.originCity,
          originCountry: load.originCountry,
          destinationCity: load.destCity,
          destinationCountry: load.destCountry,
          cargoName: load.cargoName,
          cargoWeightTons: load.cargoWeightTons,
          salesPrice: body.salesPrice,
          salesCurrency: load.currency,
          purchasePrice: body.purchasePrice,
          purchaseCurrency: load.currency,
          status: "assigned",
          dispatcherName: req.actor!.name,
          lines: {
            create: [
              { lineType: "SALES_BASE", description: "Satış", amount: body.salesPrice, currency: load.currency },
              { lineType: "PURCHASE_BASE", description: "Alış", amount: body.purchasePrice, currency: load.currency },
            ],
          },
        },
      });
      const trip = await tx.trip.create({
        data: {
          referenceNumber: await nextReference("TR", tripCount),
          driverId: driver.id,
          orderId: order.id,
          originCity: load.originCity,
          originCountry: load.originCountry,
          destinationCity: load.destCity,
          destinationCountry: load.destCountry,
          cargoName: load.cargoName,
          cargoWeightTons: load.cargoWeightTons,
          price: body.purchasePrice,
          currency: load.currency,
          status: "planned",
          plannedLoadingDate: load.loadingDate,
        },
      });
      return { load: updatedLoad, order, trip };
    });
    await writeAudit("load", load.id, "STATUS_CHANGE", req.actor!.id, { lifecycle: "Təsdiq", orderId: result.order.id });
    res.json(result);
  }),
);

loadsRouter.post(
  "/:id/cancel",
  requireAuth("admin", "dispatcher"),
  asyncRoute(async (req, res) => {
    const load = await prisma.load.update({
      where: { id: req.params.id },
      data: { lifecycle: "Ləğv" },
    });
    await writeAudit("load", load.id, "STATUS_CHANGE", req.actor!.id, { lifecycle: "Ləğv" });
    res.json(load);
  }),
);
