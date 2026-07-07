import { CreatePaymentRequest, PaymentResponse } from "../../dtos/PaymentDtos";

export interface InitiateResult {
  gatewayReference?: string;
  checkoutUrl?: string;
  raw?: unknown;
}

/**
 * Every gateway (M-Pesa, Card/Stripe, PayPal, Bank) implements this.
 * PaymentManager only ever talks to gateways through this interface.
 */
export interface PaymentGateway {
  readonly name: string;

  /** Kick off the payment. For mpesa: triggers STK push. For card/paypal: returns a checkoutUrl. */
  initiate(request: CreatePaymentRequest): Promise<InitiateResult>;

  /** Verify an inbound webhook actually came from this gateway. */
  verifyWebhookSignature(headers: Record<string, string>, rawBody: string): boolean;

  /** Parse a verified webhook payload into a normalized status update. */
  parseWebhook(payload: unknown): {
    gatewayReference: string;
    status: PaymentResponse["status"];
    raw: unknown;
  };
}
