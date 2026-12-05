import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { Role } from "@logis/shared";
import { HttpError } from "../lib/http";

export type Actor = { id: string; role: Role; name: string };

declare global {
  namespace Express {
    interface Request {
      actor?: Actor;
    }
  }
}

function secret() {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error("JWT_SECRET is required");
  return value;
}

export function signActor(actor: Actor) {
  return jwt.sign(actor, secret(), { expiresIn: "12h" });
}

export function requireAuth(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const header = req.header("authorization");
    const token = header?.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token) return next(new HttpError(401, "Giriş tələb olunur"));
    try {
      const payload = jwt.verify(token, secret()) as Actor;
      if (roles.length > 0 && !roles.includes(payload.role)) {
        return next(new HttpError(403, "Bu əməliyyat üçün icazə yoxdur"));
      }
      req.actor = payload;
      next();
    } catch {
      next(new HttpError(401, "Sessiya etibarsızdır"));
    }
  };
}
