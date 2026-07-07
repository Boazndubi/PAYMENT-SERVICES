import { Currency, PaymentMethod, PaymentStatus } from "../enums/PaymentEnums";

export interface CreatePaymentRequest {
  method: PaymentMethod;
  amount: number;
  currency: Currency;
  merchantId: string;
  reference?: string; // merchant's own order/invoice id
  phone?: string; // required for mpesa
  email?: string; // required for card/paypal receipts
  metadata?: Record<string, unknown>;
}

export interface PaymentResponse {
  id: string;
  status: PaymentStatus;
  method: PaymentMethod;
  amount: number;
  currency: Currency;
  reference?: string;
  gatewayReference?: string; // e.g. Mpesa CheckoutRequestID, Stripe PaymentIntent id
  checkoutUrl?: string; // for redirect-flow gateways (card/paypal)
  createdAt: string;
  updatedAt: string;
}
