import express from "express";
import cors from "cors";
import { prisma } from "@logis/database";
import { errorHandler } from "./lib/http";
import { redisStatus } from "./lib/redis";
import { authRouter } from "./modules/auth";
import { inboxRouter } from "./modules/inbox";
import { loadsRouter } from "./modules/loads";
import { ordersRouter } from "./modules/orders";
import { customersRouter } from "./modules/customers";
import { tripsRouter, carriersRouter, financeRouter, settingsRouter } from "./modules/operations";
import { driverRouter } from "./modules/driver";

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get("/api/health", async (_req, res) => {
    let database: "ok" | "down" = "ok";
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch {
      database = "down";
    }
    const redis = await redisStatus();
    const ok = database === "ok";
    res.status(ok ? 200 : 503).json({ ok, database, redis });
  });

  app.use("/api/auth", authRouter);
  app.use("/api/admin/inbox", inboxRouter);
  app.use("/api/admin/loads", loadsRouter);
  app.use("/api/admin/orders", ordersRouter);
  app.use("/api/admin/customers", customersRouter);
  app.use("/api/admin/trips", tripsRouter);
  app.use("/api/admin/carriers", carriersRouter);
  app.use("/api/admin/finance", financeRouter);
  app.use("/api/admin/settings", settingsRouter);
  app.use("/api/driver", driverRouter);

  app.use(errorHandler);
  return app;
}
