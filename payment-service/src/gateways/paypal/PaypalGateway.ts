import axios from "axios";
import { env } from "../../config/env";
import { PaymentStatus } from "../../enums/PaymentEnums";
import { CreatePaymentRequest } from "../../dtos/PaymentDtos";
import { PaymentGateway, InitiateResult } from "../base/GatewayInterface";

const BASE_URL =
  env.paypal.env === "production"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";

async function getAccessToken(): Promise<string> {
  const auth = Buffer.from(`${env.paypal.clientId}:${env.paypal.clientSecret}`).toString("base64");
  const { data } = await axios.post(
    `${BASE_URL}/v1/oauth2/token`,
    "grant_type=client_credentials",
    { headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" } }
  );
  return data.access_token;
}

export class PaypalGateway implements PaymentGateway {
  readonly name = "paypal";

  async initiate(request: CreatePaymentRequest): Promise<InitiateResult> {
    const token = await getAccessToken();

    const { data } = await axios.post(
      `${BASE_URL}/v2/checkout/orders`,
      {
        intent: "CAPTURE",
        purchase_units: [
          {
            amount: { currency_code: request.currency, value: request.amount.toFixed(2) },
            reference_id: request.reference,
          },
        ],
        application_context: {
          return_url: `${env.baseUrl}/checkout/success`,
          cancel_url: `${env.baseUrl}/checkout/cancelled`,
        },
      },
      { headers: { Authorization: `Bearer ${token}` } }
    );

    const approveLink = data.links?.find((l: any) => l.rel === "approve")?.href;

    return { gatewayReference: data.id, checkoutUrl: approveLink, raw: data };
  }

  verifyWebhookSignature(): boolean {
    // TODO: implement PayPal webhook signature verification
    // (POST to /v1/notifications/verify-webhook-signature with the transmission headers)
    return true;
  }

  parseWebhook(payload: any) {
    const success = payload?.event_type === "CHECKOUT.ORDER.APPROVED" || payload?.event_type === "PAYMENT.CAPTURE.COMPLETED";
    return {
      gatewayReference: payload?.resource?.id,
      status: success ? PaymentStatus.SUCCESS : PaymentStatus.FAILED,
      raw: payload,
    };
  }
}
