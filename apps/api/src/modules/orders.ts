import { Router } from "express";
import { z } from "zod";
import { prisma } from "@logis/database";
import { ORDER_STATUSES } from "@logis/shared";
import { asyncRoute, parseBody } from "../lib/http";
import { requireAuth } from "../middleware/auth";
import { writeAudit } from "../lib/audit";

export const ordersRouter = Router();
ordersRouter.use(requireAuth("admin", "dispatcher", "accountant"));

ordersRouter.get(
  "/",
  asyncRoute(async (_req, res) => {
    const orders = await prisma.order.findMany({
      include: { customer: true, driver: true, carrier: true },
      orderBy: { createdAt: "desc" },
    });
    res.json(orders);
  }),
);

ordersRouter.get(
  "/:id",
  asyncRoute(async (req, res) => {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { customer: true, driver: true, carrier: true, lines: true, expenses: true, documents: true, invoices: true, trip: true },
    });
    res.json(order);
  }),
);

ordersRouter.put(
  "/:id/status",
  requireAuth("admin", "dispatcher"),
  asyncRoute(async (req, res) => {
    const body = parseBody(z.object({ status: z.enum(ORDER_STATUSES) }), req);
    const order = await prisma.order.update({ where: { id: req.params.id }, data: { status: body.status } });
    await writeAudit("order", order.id, "STATUS_CHANGE", req.actor!.id, { status: body.status });
    res.json(order);
  }),
);

ordersRouter.post(
  "/:id/financial-lines",
  requireAuth("admin", "dispatcher", "accountant"),
  asyncRoute(async (req, res) => {
    const body = parseBody(
      z.object({
        lineType: z.enum(["SALES_BASE", "SALES_EXTRA", "PURCHASE_BASE", "PURCHASE_EXTRA"]),
        description: z.string().min(2),
        amount: z.number(),
        currency: z.string().default("EUR"),
      }),
      req,
    );
    const line = await prisma.orderFinancialLine.create({
      data: { ...body, orderId: req.params.id },
    });
    res.status(201).json(line);
  }),
);

ordersRouter.post(
  "/:id/expenses",
  requireAuth("admin", "accountant"),
  asyncRoute(async (req, res) => {
    const body = parseBody(
      z.object({
        expenseType: z.enum(["TAX_WITHHOLDING", "ESTIMATED_BANK_FEE", "INTERNAL_ADJUSTMENT"]),
        description: z.string().min(2),
        amount: z.number(),
        currency: z.string().default("EUR"),
      }),
      req,
    );
    const expense = await prisma.internalOrderExpense.create({
      data: { ...body, orderId: req.params.id },
    });
    res.status(201).json(expense);
  }),
);
