export enum PaymentStatus {
  PENDING = "pending",
  PROCESSING = "processing",
  SUCCESS = "success",
  FAILED = "failed",
  REFUNDED = "refunded",
  CANCELLED = "cancelled",
}

export enum PaymentMethod {
  MPESA = "mpesa",
  CARD = "card",
  PAYPAL = "paypal",
  BANK = "bank",
}

export enum Currency {
  KES = "KES",
  USD = "USD",
  EUR = "EUR",
  GBP = "GBP",
}
