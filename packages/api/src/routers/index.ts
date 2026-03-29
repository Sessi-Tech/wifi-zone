import { implementation } from "../index.js";
import { adminRouter } from "./admin.js";
import { clientSessionRouter } from "./client-session.js";
import { deviceRouter } from "./device.js";
import { paymentRouter } from "./payment.js";
import { planRouter } from "./plan.js";
import { voucherRouter } from "./voucher.js";

export const appRouter = implementation.router({
  healthCheck: implementation.healthCheck.handler(() => "OK"),
  admin: adminRouter,
  clientSession: clientSessionRouter,
  device: deviceRouter,
  payment: paymentRouter,
  plan: planRouter,
  voucher: voucherRouter,
});

export type AppRouter = typeof appRouter;
