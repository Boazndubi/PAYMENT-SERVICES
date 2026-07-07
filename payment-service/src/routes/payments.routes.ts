import { Router, Request, Response } from "express";
import { PaymentManager } from "../services/PaymentManager";
import { apiKeyAuth, AuthedRequest } from "../middleware/apiKeyAuth";
import { PaymentMethod, Currency } from "../enums/PaymentEnums";

const router = Router();
router.use(apiKeyAuth);

// POST /v1/payments  -> create a payment
router.post("/", async (req: AuthedRequest, res: Response) => {
  const { method, amount, currency, reference, phone, email, metadata } = req.body;

  if (!method || !Object.values(PaymentMethod).includes(method)) {
    return res.status(400).json({ error: "Invalid or missing 'method'" });
  }
  if (!amount || amount <= 0) {
    return res.status(400).json({ error: "'amount' must be a positive number" });
  }
  if (!currency || !Object.values(Currency).includes(currency)) {
    return res.status(400).json({ error: "Invalid or missing 'currency'" });
  }

  try {
    const payment = await PaymentManager.createPayment({
      method,
      amount,
      currency,
      merchantId: req.merchantId!,
      reference,
      phone,
      email,
      metadata,
    });
    res.status(201).json(payment);
  } catch (err: any) {
    res.status(502).json({ error: "Gateway error", detail: err.message });
  }
});

// GET /v1/payments/:id -> check status
router.get("/:id", (req: AuthedRequest, res: Response) => {
  const payment = PaymentManager.getPayment(req.params.id);
  if (!payment) return res.status(404).json({ error: "Not found" });
  res.json(payment);
});

// GET /v1/payments -> list this merchant's payments
router.get("/", (req: AuthedRequest, res: Response) => {
  res.json(PaymentManager.listPayments(req.merchantId!));
});

// POST /v1/payments/:id/confirm -> manual confirmation (bank transfers)
router.post("/:id/confirm", (req: Request, res: Response) => {
  const payment = PaymentManager.confirmBankPayment(req.params.id);
  if (!payment) return res.status(404).json({ error: "Not found" });
  res.json(payment);
});

export default router;
