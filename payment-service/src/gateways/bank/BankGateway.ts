import { env } from "../../config/env";
import { PaymentStatus } from "../../enums/PaymentEnums";
import { CreatePaymentRequest } from "../../dtos/PaymentDtos";
import { PaymentGateway, InitiateResult } from "../base/GatewayInterface";

/**
 * Bank transfers aren't instant/API-driven the way M-Pesa/Stripe are.
 * initiate() just returns the account details + a reference the payer
 * must quote. Status moves from PENDING -> SUCCESS when an admin (or a
 * bank statement reconciliation job) confirms the deposit via
 * POST /v1/payments/:id/confirm.
 */
export class BankGateway implements PaymentGateway {
  readonly name = "bank";

  async initiate(request: CreatePaymentRequest): Promise<InitiateResult> {
    return {
      gatewayReference: request.reference,
      raw: {
        accountName: env.bank.accountName,
        accountNumber: env.bank.accountNumber,
        bankName: env.bank.bankName,
        amount: request.amount,
        reference: request.reference,
        instructions: "Use the reference above so we can match your deposit.",
      },
    };
  }

  verifyWebhookSignature(): boolean {
    return true; // no inbound webhook; confirmation is manual/admin-triggered
  }

  parseWebhook() {
    return { gatewayReference: "", status: PaymentStatus.PENDING, raw: null };
  }
}
