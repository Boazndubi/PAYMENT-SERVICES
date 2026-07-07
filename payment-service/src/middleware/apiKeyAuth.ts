import { Request, Response, NextFunction } from "express";

// TEMPORARY: single shared key for local dev. Replace with the Merchant
// lookup (src/services/MerchantService.ts, backed by a real DB) before
// letting more than one project talk to this service.
const DEV_API_KEY = "dev_local_key";
const DEV_MERCHANT_ID = "dev-merchant";

export interface AuthedRequest extends Request {
  merchantId?: string;
}

export function apiKeyAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || "";
  const key = header.replace(/^Bearer\s+/i, "");

  if (!key || key !== DEV_API_KEY) {
    return res.status(401).json({ error: "Invalid or missing API key" });
  }

  req.merchantId = DEV_MERCHANT_ID;
  next();
}
