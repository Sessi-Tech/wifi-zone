import { oc } from "@orpc/contract";
import { z } from "zod";
import { adminContract } from "./auth";
import { clientSessionContract } from "./client-session";
import { deviceContract } from "./device";
import { paymentContract } from "./payment";
import { planContract } from "./plan";
import { voucherContract } from "./voucher";

export const contract = oc.router({
  healthCheck: oc.route({ 
    method: "GET", 
    path: "/health", 
    summary: "Service Health Check",
    description: "Returns 'OK' if the service is running."
  }).input(z.object({})).output(z.string()),
  admin: adminContract,
  clientSession: clientSessionContract,
  device: deviceContract,
  payment: paymentContract,
  plan: planContract,
  voucher: voucherContract,
});
