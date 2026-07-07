import { PaymentMethod, PaymentStatus } from "../enums/PaymentEnums";
import { CreatePaymentRequest, PaymentResponse } from "../dtos/PaymentDtos";
import { PaymentGateway } from "../gateways/base/GatewayInterface";
import { MpesaGateway } from "../gateways/mpesa/MpesaGateway";
import { CardGateway } from "../gateways/card/CardGateway";
import { PaypalGateway } from "../gateways/paypal/PaypalGateway";
import { BankGateway } from "../gateways/bank/BankGateway";
import { transactionStore, Transaction } from "../models/Transaction";

const gateways: Record<PaymentMethod, PaymentGateway> = {
  [PaymentMethod.MPESA]: new MpesaGateway(),
  [PaymentMethod.CARD]: new CardGateway(),
  [PaymentMethod.PAYPAL]: new PaypalGateway(),
  [PaymentMethod.BANK]: new BankGateway(),
};

function toResponse(tx: Transaction): PaymentResponse {
  return {
    id: tx.id,
    status: tx.status,
    method: tx.method,
    amount: tx.amount,
    currency: tx.currency,
    reference: tx.reference,
    gatewayReference: tx.gatewayReference,
    checkoutUrl: tx.checkoutUrl,
    createdAt: tx.createdAt,
    updatedAt: tx.updatedAt,
  };
}

export class PaymentManager {
  static getGateway(method: PaymentMethod): PaymentGateway {
    const gateway = gateways[method];
    if (!gateway) throw new Error(`No gateway registered for method: ${method}`);
    return gateway;
  }

  static async createPayment(request: CreatePaymentRequest): Promise<PaymentResponse> {
    const gateway = this.getGateway(request.method);

    // Record as PENDING first so we have an id even if the gateway call fails midway.
    let tx = transactionStore.create({
      merchantId: request.merchantId,
      method: request.method,
      amount: request.amount,
      currency: request.currency,
      status: PaymentStatus.PENDING,
      reference: request.reference,
      metadata: request.metadata,
    });

    try {
      const result = await gateway.initiate(request);
      tx = transactionStore.update(tx.id, {
        status: PaymentStatus.PROCESSING,
        gatewayReference: result.gatewayReference,
        checkoutUrl: result.checkoutUrl,
      })!;
    } catch (err) {
      tx = transactionStore.update(tx.id, { status: PaymentStatus.FAILED })!;
      throw err;
    }

    return toResponse(tx);
  }

  static getPayment(id: string): PaymentResponse | undefined {
    const tx = transactionStore.findById(id);
    return tx ? toResponse(tx) : undefined;
  }

  static listPayments(merchantId: string): PaymentResponse[] {
    return transactionStore.listByMerchant(merchantId).map(toResponse);
  }

  /** Called by webhook routes once a gateway callback has been verified. */
  static async handleWebhook(method: PaymentMethod, payload: unknown): Promise<PaymentResponse | undefined> {
    const gateway = this.getGateway(method);
    const parsed = gateway.parseWebhook(payload);
    const tx = transactionStore.findByGatewayReference(parsed.gatewayReference);
    if (!tx) return undefined;

    const updated = transactionStore.update(tx.id, { status: parsed.status })!;

    // TODO: dispatch a webhook to the merchant's registered webhook_url here
    // (WebhookDispatchService), with retry/backoff via the queue.

    return toResponse(updated);
  }

  /** Bank transfers are confirmed manually rather than via gateway webhook. */
  static confirmBankPayment(id: string): PaymentResponse | undefined {
    const tx = transactionStore.update(id, { status: PaymentStatus.SUCCESS });
    return tx ? toResponse(tx) : undefined;
  }
}
