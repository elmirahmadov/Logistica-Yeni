import { Router } from "express";
import { z } from "zod";
import { prisma } from "@logis/database";
import { asyncRoute, HttpError, parseBody } from "../lib/http";
import { requireAuth } from "../middleware/auth";

export const driverRouter = Router();
driverRouter.use(requireAuth("driver"));

async function currentDriver(userId: string) {
  const driver = await prisma.driver.findUnique({
    where: { userId },
    include: { vehicles: true, carrier: true },
  });
  if (!driver) throw new HttpError(404, "Sürücü profili tapılmadı");
  return driver;
}

driverRouter.get(
  "/profile",
  asyncRoute(async (req, res) => {
    res.json(await currentDriver(req.actor!.id));
  }),
);

driverRouter.put(
  "/availability",
  asyncRoute(async (req, res) => {
    const body = parseBody(z.object({ availability: z.enum(["BOSH", "DOLU", "TEZLIKLE"]) }), req);
    const driver = await currentDriver(req.actor!.id);
    const updated = await prisma.driver.update({
      where: { id: driver.id },
      data: { availability: body.availability },
    });
    res.json(updated);
  }),
);

driverRouter.put(
  "/location",
  asyncRoute(async (req, res) => {
    const body = parseBody(
      z.object({ lat: z.number(), lng: z.number(), city: z.string().optional() }),
      req,
    );
    const driver = await currentDriver(req.actor!.id);
    const updated = await prisma.driver.update({
      where: { id: driver.id },
      data: { lastGpsLat: body.lat, lastGpsLng: body.lng, lastGpsCity: body.city, gpsUpdatedAt: new Date() },
    });
    res.json(updated);
  }),
);

driverRouter.get(
  "/loads",
  asyncRoute(async (_req, res) => {
    const loads = await prisma.load.findMany({
      where: { lifecycle: { in: ["Yeni yük", "Qiymətləndirilən"] } },
      orderBy: { createdAt: "desc" },
    });
    res.json(loads);
  }),
);

driverRouter.post(
  "/inquiries",
  asyncRoute(async (req, res) => {
    const body = parseBody(
      z.object({
        loadId: z.string(),
        requestedPrice: z.number().positive(),
        currency: z.string().default("EUR"),
        message: z.string().optional(),
      }),
      req,
    );
    const driver = await currentDriver(req.actor!.id);
    const load = await prisma.load.findUnique({ where: { id: body.loadId } });
    if (!load) throw new HttpError(404, "Yük tapılmadı");
    const inquiry = await prisma.loadInquiry.create({
      data: {
        loadId: load.id,
        driverId: driver.id,
        requestedPrice: body.requestedPrice,
        currency: body.currency,
        message: body.message,
      },
    });
    res.status(201).json(inquiry);
  }),
);

driverRouter.get(
  "/trips",
  asyncRoute(async (req, res) => {
    const driver = await currentDriver(req.actor!.id);
    const trips = await prisma.trip.findMany({ where: { driverId: driver.id }, orderBy: { createdAt: "desc" } });
    res.json(trips);
  }),
);

driverRouter.post(
  "/expenses",
  asyncRoute(async (req, res) => {
    const body = parseBody(
      z.object({
        tripId: z.string().optional(),
        category: z.string().min(2),
        amount: z.number().positive(),
        currency: z.string().default("AZN"),
        date: z.string().min(8),
        description: z.string().optional(),
      }),
      req,
    );
    const driver = await currentDriver(req.actor!.id);
    const expense = await prisma.driverExpense.create({
      data: {
        driverId: driver.id,
        tripId: body.tripId,
        type: body.tripId ? "TRIP_SPECIFIC" : "GENERAL",
        category: body.category,
        amount: body.amount,
        currency: body.currency,
        date: body.date,
        description: body.description,
      },
    });
    res.status(201).json(expense);
  }),
);

driverRouter.post(
  "/messages",
  asyncRoute(async (req, res) => {
    const body = parseBody(
      z.object({
        type: z.enum(["load_request", "contact_admin", "emergency"]),
        message: z.string().min(2),
        latitude: z.number().optional(),
        longitude: z.number().optional(),
        locationAddress: z.string().optional(),
      }),
      req,
    );
    const driver = await currentDriver(req.actor!.id);
    const message = await prisma.driverMessage.create({
      data: {
        driverId: driver.id,
        type: body.type,
        message: body.message,
        locationShared: body.latitude != null,
        latitude: body.latitude,
        longitude: body.longitude,
        locationAddress: body.locationAddress,
      },
    });
    res.status(201).json(message);
  }),
);
