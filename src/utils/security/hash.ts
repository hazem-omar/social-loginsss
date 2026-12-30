import { createHmac } from "node:crypto";
import { env } from "../../config/env.config.js";

export const hashOTP = (otp: string): string => {
  return createHmac("sha256", env.OTP_SECRET).update(otp).digest("hex");
};
