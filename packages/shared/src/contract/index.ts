import { oc } from "@orpc/contract";
import { z } from "zod";
import { adminContract } from "./auth.js";
import { clientSessionContract } from "./client-session.js";
import { deviceContract } from "./device.js";
import { paymentContract } from "./payment.js";
import { planContract } from "./plan.js";
import { voucherContract } from "./voucher.js";

export const contract = {
  healthCheck: oc.route({ 
    method: "GET", 
    path: "/health", 
    summary: "Check if the API is alive" 
  }).input(z.object({})).output(z.string()),
  admin: adminContract,
  clientSession: clientSessionContract,
  device: deviceContract,
  payment: paymentContract,
  plan: planContract,
  voucher: voucherContract,
};
