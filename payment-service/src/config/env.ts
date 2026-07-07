import dotenv from "dotenv";
dotenv.config();

function required(name: string, fallback = ""): string {
  return process.env[name] ?? fallback;
}

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || "development",
  baseUrl: required("BASE_URL", "http://localhost:4000"),

  mpesa: {
    env: required("MPESA_ENV", "sandbox"),
    consumerKey: required("MPESA_CONSUMER_KEY"),
    consumerSecret: required("MPESA_CONSUMER_SECRET"),
    shortcode: required("MPESA_SHORTCODE"),
    passkey: required("MPESA_PASSKEY"),
    callbackUrl: required("MPESA_CALLBACK_URL"),
  },

  stripe: {
    secretKey: required("STRIPE_SECRET_KEY"),
    webhookSecret: required("STRIPE_WEBHOOK_SECRET"),
  },

  paypal: {
    clientId: required("PAYPAL_CLIENT_ID"),
    clientSecret: required("PAYPAL_CLIENT_SECRET"),
    env: required("PAYPAL_ENV", "sandbox"),
  },

  bank: {
    accountName: required("BANK_ACCOUNT_NAME"),
    accountNumber: required("BANK_ACCOUNT_NUMBER"),
    bankName: required("BANK_NAME"),
  },
};
