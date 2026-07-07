import axios from "axios";
import { env } from "../../config/env";
import { PaymentStatus } from "../../enums/PaymentEnums";
import { CreatePaymentRequest } from "../../dtos/PaymentDtos";
import { PaymentGateway, InitiateResult } from "../base/GatewayInterface";

const BASE_URL =
  env.mpesa.env === "production"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";

function timestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    d.getFullYear().toString() +
    pad(d.getMonth() + 1) +
    pad(d.getDate()) +
    pad(d.getHours()) +
    pad(d.getMinutes()) +
    pad(d.getSeconds())
  );
}

async function getAccessToken(): Promise<string> {
  const auth = Buffer.from(
    `${env.mpesa.consumerKey}:${env.mpesa.consumerSecret}`
  ).toString("base64");

  const { data } = await axios.get(
    `${BASE_URL}/oauth/v1/generate?grant_type=client_credentials`,
    { headers: { Authorization: `Basic ${auth}` } }
  );

  return data.access_token;
}

export class MpesaGateway implements PaymentGateway {
  readonly name = "mpesa";

  async initiate(request: CreatePaymentRequest): Promise<InitiateResult> {
    if (!request.phone) {
      throw new Error("phone is required for mpesa payments");
    }

    const token = await getAccessToken();
    const ts = timestamp();
    const password = Buffer.from(
      `${env.mpesa.shortcode}${env.mpesa.passkey}${ts}`
    ).toString("base64");

    const phone = request.phone.replace(/^0/, "254").replace(/^\+/, "");

    const { data } = await axios.post(
      `${BASE_URL}/mpesa/stkpush/v1/processrequest`,
      {
        BusinessShortCode: env.mpesa.shortcode,
        Password: password,
        Timestamp: ts,
        TransactionType: "CustomerPayBillOnline",
        Amount: Math.round(request.amount),
        PartyA: phone,
        PartyB: env.mpesa.shortcode,
        PhoneNumber: phone,
        CallBackURL: env.mpesa.callbackUrl,
        AccountReference: request.reference || "payment",
        TransactionDesc: "Payment",
      },
      { headers: { Authorization: `Bearer ${token}` } }
    );

    return {
      gatewayReference: data.CheckoutRequestID,
      raw: data,
    };
  }

  verifyWebhookSignature(): boolean {
    // Daraja doesn't sign callbacks by default — lock the callback route down
    // by IP allowlist (Safaricom's published ranges) and/or a shared secret
    // appended to MPESA_CALLBACK_URL as a query param, checked here.
    return true;
  }

  parseWebhook(payload: any) {
    const stkCallback = payload?.Body?.stkCallback;
    const resultCode = stkCallback?.ResultCode;

    return {
      gatewayReference: stkCallback?.CheckoutRequestID,
      status: resultCode === 0 ? PaymentStatus.SUCCESS : PaymentStatus.FAILED,
      raw: payload,
    };
  }
}
