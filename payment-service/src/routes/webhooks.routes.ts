import { Router, Request, Response } from "express";
import { PaymentManager } from "../services/PaymentManager";
import { PaymentMethod } from "../enums/PaymentEnums";

const router = Router();

router.post("/mpesa", async (req: Request, res: Response) => {
  await PaymentManager.handleWebhook(PaymentMethod.MPESA, req.body);
  // Safaricom expects this exact shape back or it will retry the callback
  res.json({ ResultCode: 0, ResultDesc: "Accepted" });
});

router.post("/stripe", async (req: Request, res: Response) => {
  const gateway = PaymentManager.getGateway(PaymentMethod.CARD);
  const rawBody = (req as any).rawBody as string;

  if (!gateway.verifyWebhookSignature(req.headers as Record<string, string>, rawBody)) {
    return res.status(400).json({ error: "Invalid signature" });
  }

  await PaymentManager.handleWebhook(PaymentMethod.CARD, req.body);
  res.json({ received: true });
});

router.post("/paypal", async (req: Request, res: Response) => {
  await PaymentManager.handleWebhook(PaymentMethod.PAYPAL, req.body);
  res.json({ received: true });
});

export default router;
