import { implementation, publicProcedure, protectedProcedure } from "../index.js";
import { adminRouter } from "./admin.js";
import { clientSessionRouter } from "./client-session.js";
import { deviceRouter } from "./device.js";
import { paymentRouter } from "./payment.js";
import { planRouter } from "./plan.js";
import { voucherRouter } from "./voucher.js";

export const appRouter = implementation.router({
  healthCheck: implementation.healthCheck.handler(() => "OK"),
  admin: adminRouter as any,
  clientSession: clientSessionRouter as any,
  device: deviceRouter as any,
  payment: paymentRouter as any,
  plan: planRouter as any,
  voucher: voucherRouter as any,
});

export type AppRouter = typeof appRouter;
