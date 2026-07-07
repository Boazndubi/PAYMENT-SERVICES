import { v4 as uuid } from "uuid";
import { PaymentMethod, PaymentStatus, Currency } from "../enums/PaymentEnums";

export interface Transaction {
  id: string;
  merchantId: string;
  method: PaymentMethod;
  amount: number;
  currency: Currency;
  status: PaymentStatus;
  reference?: string;
  gatewayReference?: string;
  checkoutUrl?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

/**
 * TEMPORARY in-memory store so the service runs out of the box.
 * Replace with a real DB (Postgres/MySQL via Prisma/Knex, or Mongo) before
 * production — this loses all data on restart and won't scale past one process.
 */
class TransactionStore {
  private items = new Map<string, Transaction>();

  create(data: Omit<Transaction, "id" | "createdAt" | "updatedAt">): Transaction {
    const now = new Date().toISOString();
    const tx: Transaction = { ...data, id: uuid(), createdAt: now, updatedAt: now };
    this.items.set(tx.id, tx);
    return tx;
  }

  findById(id: string): Transaction | undefined {
    return this.items.get(id);
  }

  findByGatewayReference(ref: string): Transaction | undefined {
    return [...this.items.values()].find((t) => t.gatewayReference === ref);
  }

  update(id: string, patch: Partial<Transaction>): Transaction | undefined {
    const existing = this.items.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...patch, updatedAt: new Date().toISOString() };
    this.items.set(id, updated);
    return updated;
  }

  listByMerchant(merchantId: string): Transaction[] {
    return [...this.items.values()].filter((t) => t.merchantId === merchantId);
  }
}

export const transactionStore = new TransactionStore();
