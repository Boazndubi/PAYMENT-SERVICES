import Stripe from "stripe";
import { env } from "../../config/env";
import { PaymentStatus } from "../../enums/PaymentEnums";
import { CreatePaymentRequest } from "../../dtos/PaymentDtos";
import { PaymentGateway, InitiateResult } from "../base/GatewayInterface";

const stripe = new Stripe(env.stripe.secretKey || "sk_test_placeholder");

export class CardGateway implements PaymentGateway {
  readonly name = "card";

  async initiate(request: CreatePaymentRequest): Promise<InitiateResult> {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: request.currency.toLowerCase(),
            product_data: { name: request.reference || "Payment" },
            unit_amount: Math.round(request.amount * 100),
          },
          quantity: 1,
        },
      ],
      customer_email: request.email,
      success_url: `${env.baseUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${env.baseUrl}/checkout/cancelled`,
      metadata: { reference: request.reference || "", merchantId: request.merchantId },
    });

    return {
      gatewayReference: session.id,
      checkoutUrl: session.url ?? undefined,
      raw: session,
    };
  }

  verifyWebhookSignature(headers: Record<string, string>, rawBody: string): boolean {
    try {
      stripe.webhooks.constructEvent(rawBody, headers["stripe-signature"], env.stripe.webhookSecret);
      return true;
    } catch {
      return false;
    }
  }

  parseWebhook(payload: any) {
    const obj = payload?.data?.object;
    const success = payload?.type === "checkout.session.completed";

    return {
      gatewayReference: obj?.id,
      status: success ? PaymentStatus.SUCCESS : PaymentStatus.FAILED,
      raw: payload,
    };
  }
}
