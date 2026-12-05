import { Router } from "express";
import { z } from "zod";
import { prisma } from "@logis/database";
import { asyncRoute, parseBody } from "../lib/http";
import { requireAuth } from "../middleware/auth";

const customerSchema = z.object({
  name: z.string().min(2),
  taxId: z.string().min(3),
  country: z.string().default("Azərbaycan"),
  city: z.string().default("Bakı"),
  billingAddress: z.string().optional(),
  contactPerson: z.string().optional(),
  contactPhone: z.string().min(7),
  email: z.string().email().optional().or(z.literal("")),
  paymentTermsDays: z.number().int().positive().default(30),
  notes: z.string().optional(),
});

export const customersRouter = Router();
customersRouter.use(requireAuth("admin", "dispatcher", "accountant"));

customersRouter.get(
  "/",
  asyncRoute(async (_req, res) => {
    const customers = await prisma.customer.findMany({
      include: { contacts: true, _count: { select: { orders: true, loads: true } } },
      orderBy: { createdAt: "desc" },
    });
    res.json(customers);
  }),
);

customersRouter.get(
  "/:id",
  asyncRoute(async (req, res) => {
    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id },
      include: { contacts: true, orders: true, loads: true },
    });
    res.json(customer);
  }),
);

customersRouter.post(
  "/",
  requireAuth("admin", "dispatcher"),
  asyncRoute(async (req, res) => {
    const body = parseBody(customerSchema, req);
    const customer = await prisma.customer.create({
      data: {
        ...body,
        email: body.email || null,
        contacts: body.contactPerson
          ? { create: { name: body.contactPerson, phone: body.contactPhone, email: body.email || null, isPrimary: true } }
          : undefined,
      },
    });
    res.status(201).json(customer);
  }),
);

customersRouter.put(
  "/:id",
  requireAuth("admin", "dispatcher"),
  asyncRoute(async (req, res) => {
    const body = parseBody(customerSchema.partial(), req);
    const customer = await prisma.customer.update({
      where: { id: req.params.id },
      data: { ...body, email: body.email === "" ? null : body.email },
    });
    res.json(customer);
  }),
);
