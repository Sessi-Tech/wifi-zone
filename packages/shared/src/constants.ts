export const ROLES = {
  USER: "user",
  ADMIN: "ADMIN",
  SUPER_ADMIN: "SUPER_ADMIN",
} as const;

export type Role = keyof typeof ROLES;

export const VOUCHER_SOURCE = {
  SYSTEM: "SYSTEM",
  ADMIN: "ADMIN",
} as const;

export type VoucherSource = keyof typeof VOUCHER_SOURCE;

export const VOUCHER_STATUS = {
  UNUSED: "UNUSED",
  ACTIVE: "ACTIVE",
  PAUSED: "PAUSED",
  EXPIRED: "EXPIRED",
} as const;

export type VoucherStatus = keyof typeof VOUCHER_STATUS;

export const PAYMENT_STATUS = {
  PENDING: "PENDING",
  COMPLETED: "COMPLETED",
  FAILED: "FAILED",
  CANCELLED: "CANCELLED",
} as const;

export type PaymentStatus = keyof typeof PAYMENT_STATUS;
