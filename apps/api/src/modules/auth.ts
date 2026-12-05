import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@logis/database";
import type { Role } from "@logis/shared";
import { asyncRoute, HttpError, parseBody } from "../lib/http";
import { requireAuth, signActor } from "../middleware/auth";

const loginSchema = z.object({
  login: z.string().min(3),
  password: z.string().min(8),
});

const registerSchema = z.object({
  phone: z.string().min(7),
  password: z.string().min(8),
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  licenseNumber: z.string().min(3),
  plateNumber: z.string().min(3),
});

export const authRouter = Router();

authRouter.post(
  "/login",
  asyncRoute(async (req, res) => {
    const body = parseBody(loginSchema, req);
    const user = await prisma.user.findFirst({
      where: { OR: [{ email: body.login }, { phone: body.login }], role: { not: "driver" } },
    });
    if (!user || !user.isActive || !(await bcrypt.compare(body.password, user.passwordHash))) {
      throw new HttpError(401, "E-poçt və ya şifrə yanlışdır");
    }
    const actor = { id: user.id, role: user.role as Role, name: user.fullName };
    res.json({ token: signActor(actor), user: actor });
  }),
);

authRouter.post(
  "/driver-login",
  asyncRoute(async (req, res) => {
    const body = parseBody(loginSchema, req);
    const user = await prisma.user.findFirst({
      where: { phone: body.login, role: "driver" },
    });
    if (!user || !user.isActive || !(await bcrypt.compare(body.password, user.passwordHash))) {
      throw new HttpError(401, "Telefon və ya şifrə yanlışdır");
    }
    const actor = { id: user.id, role: "driver" as const, name: user.fullName };
    res.json({ token: signActor(actor), user: actor });
  }),
);

authRouter.post(
  "/register-driver",
  asyncRoute(async (req, res) => {
    const body = parseBody(registerSchema, req);
    const taken = await prisma.user.findUnique({ where: { phone: body.phone } });
    if (taken) throw new HttpError(409, "Bu telefon artıq qeydiyyatdadır");
    const user = await prisma.user.create({
      data: {
        phone: body.phone,
        role: "driver",
        passwordHash: await bcrypt.hash(body.password, 10),
        fullName: `${body.firstName} ${body.lastName}`,
        isActive: false,
      },
    });
    const request = await prisma.adminRequest.create({
      data: {
        requestType: "REGISTRATION",
        driverName: user.fullName,
        status: "pending",
        details: body,
      },
    });
    res.status(201).json({ id: request.id, status: "pending" });
  }),
);

authRouter.get(
  "/me",
  requireAuth(),
  asyncRoute(async (req, res) => {
    res.json({ user: req.actor });
  }),
);
