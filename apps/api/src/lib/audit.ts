import { prisma } from "@logis/database";
import type { Prisma } from "@prisma/client";

export function writeAudit(
  entityType: string,
  entityId: string,
  action: string,
  performedBy: string,
  details: Prisma.InputJsonValue,
) {
  return prisma.auditLog.create({
    data: { entityType, entityId, action, performedBy, details },
  });
}

export async function nextReference(prefix: string, count: number) {
  return `${prefix}-${1000 + count + 1}`;
}
