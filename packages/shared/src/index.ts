export const ROLES = ["admin", "dispatcher", "accountant", "driver"] as const;
export type Role = (typeof ROLES)[number];

export const REQUEST_TYPES = [
  "REGISTRATION",
  "PROFILE_CHANGE",
  "MESSAGE",
  "LOAD_INQUIRY",
] as const;
export type RequestType = (typeof REQUEST_TYPES)[number];

export const LOAD_LIFECYCLE = ["Yeni yük", "Qiymətləndirilən", "Təsdiq", "Ləğv"] as const;
export type LoadLifecycle = (typeof LOAD_LIFECYCLE)[number];

export const ORDER_STATUSES = [
  "pending",
  "assigned",
  "in_transit",
  "completed",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const TRIP_STATUSES = ["planned", "in_progress", "completed", "cancelled"] as const;
export type TripStatus = (typeof TRIP_STATUSES)[number];

export const STAFF_ROLES: Role[] = ["admin", "dispatcher", "accountant"];

export type InboxBucket = {
  type: RequestType;
  labelAz: string;
  labelRu: string;
  count: number;
};

export type InboxOverview = {
  totalNew: number;
  buckets: InboxBucket[];
};
