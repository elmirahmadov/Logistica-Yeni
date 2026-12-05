import { Router } from "express";
import { z } from "zod";
import { prisma } from "@logis/database";
import type { InboxOverview } from "@logis/shared";
import { asyncRoute, HttpError, parseBody } from "../lib/http";
import { requireAuth } from "../middleware/auth";
import { writeAudit } from "../lib/audit";

export const inboxRouter = Router();
inboxRouter.use(requireAuth("admin", "dispatcher"));

inboxRouter.get(
  "/overview",
  asyncRoute(async (_req, res) => {
    const [registration, profile, messages, inquiries] = await Promise.all([
      prisma.adminRequest.count({ where: { requestType: "REGISTRATION", status: "pending" } }),
      prisma.adminRequest.count({ where: { requestType: "PROFILE_CHANGE", status: "pending" } }),
      prisma.driverMessage.count({ where: { status: { in: ["sent", "read"] } } }),
      prisma.loadInquiry.count({ where: { status: "submitted" } }),
    ]);
    const overview: InboxOverview = {
      totalNew: registration + profile + messages + inquiries,
      buckets: [
        { type: "REGISTRATION", labelAz: "Qeydiyyat tələbləri", labelRu: "Заявки на регистрацию", count: registration },
        { type: "PROFILE_CHANGE", labelAz: "Məlumat dəyişikliyi", labelRu: "Изменение данных", count: profile },
        { type: "MESSAGE", labelAz: "Sürücü mesajları", labelRu: "Сообщения водителей", count: messages },
        { type: "LOAD_INQUIRY", labelAz: "Yük tələbləri", labelRu: "Заявки на груз", count: inquiries },
      ],
    };
    res.json(overview);
  }),
);

inboxRouter.get(
  "/",
  asyncRoute(async (req, res) => {
    const type = String(req.query.type ?? "");
    if (type === "MESSAGE") {
      const items = await prisma.driverMessage.findMany({
        where: { status: { in: ["sent", "read"] } },
        include: { driver: true },
        orderBy: { createdAt: "desc" },
      });
      res.json(items);
      return;
    }
    if (type === "LOAD_INQUIRY") {
      const items = await prisma.loadInquiry.findMany({
        where: { status: "submitted" },
        include: { driver: true, load: true },
        orderBy: { createdAt: "desc" },
      });
      res.json(items);
      return;
    }
    const items = await prisma.adminRequest.findMany({
      where: { requestType: type || undefined, status: "pending" },
      orderBy: { submittedAt: "desc" },
    });
    res.json(items);
  }),
);

inboxRouter.post(
  "/requests/:id/approve",
  asyncRoute(async (req, res) => {
    const note = z.object({ adminNote: z.string().optional() }).parse(req.body ?? {});
    const request = await prisma.adminRequest.findUnique({ where: { id: req.params.id } });
    if (!request || request.status !== "pending") throw new HttpError(404, "Tələb tapılmadı");

    if (request.requestType === "REGISTRATION") {
      const details = request.details as {
        phone?: string;
        firstName?: string;
        lastName?: string;
        licenseNumber?: string;
        plateNumber?: string;
      } | null;
      const user = details?.phone
        ? await prisma.user.findUnique({ where: { phone: details.phone } })
        : null;
      if (!user) throw new HttpError(400, "Qeydiyyat istifadəçisi tapılmadı");
      await prisma.user.update({ where: { id: user.id }, data: { isActive: true } });
      await prisma.driver.create({
        data: {
          userId: user.id,
          firstName: details?.firstName ?? user.fullName,
          lastName: details?.lastName ?? "",
          phone: user.phone,
          licenseNumber: details?.licenseNumber,
          plateNumber: details?.plateNumber,
        },
      });
    }

    if (request.requestType === "PROFILE_CHANGE" && request.driverId && request.newValue) {
      await prisma.driver.update({
        where: { id: request.driverId },
        data: { phone: request.newValue },
      });
    }

    const updated = await prisma.adminRequest.update({
      where: { id: request.id },
      data: { status: "approved", adminNote: note.adminNote, reviewedAt: new Date() },
    });
    await writeAudit("admin_request", request.id, "STATUS_CHANGE", req.actor!.id, { status: "approved" });
    res.json(updated);
  }),
);

inboxRouter.post(
  "/requests/:id/reject",
  asyncRoute(async (req, res) => {
    const body = parseBody(z.object({ adminNote: z.string().min(2) }), req);
    const request = await prisma.adminRequest.findUnique({ where: { id: req.params.id } });
    if (!request || request.status !== "pending") throw new HttpError(404, "Tələb tapılmadı");
    const updated = await prisma.adminRequest.update({
      where: { id: request.id },
      data: { status: "rejected", adminNote: body.adminNote, reviewedAt: new Date() },
    });
    await writeAudit("admin_request", request.id, "STATUS_CHANGE", req.actor!.id, { status: "rejected" });
    res.json(updated);
  }),
);

inboxRouter.post(
  "/messages/:id/resolve",
  asyncRoute(async (req, res) => {
    const updated = await prisma.driverMessage.update({
      where: { id: req.params.id },
      data: { status: "resolved" },
    });
    res.json(updated);
  }),
);

inboxRouter.post(
  "/inquiries/:id/status",
  asyncRoute(async (req, res) => {
    const body = parseBody(z.object({ status: z.enum(["under_review", "replied", "submitted"]) }), req);
    const updated = await prisma.loadInquiry.update({
      where: { id: req.params.id },
      data: { status: body.status },
    });
    res.json(updated);
  }),
);
