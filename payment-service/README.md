# payment-service

Universal payment microservice. M-Pesa, Card (Stripe), PayPal, Bank — all behind
one API, so every one of your other projects (PHP, Node, whatever) integrates
the same way instead of reimplementing gateway logic per app.

## Setup

```powershell
cd "payment system"
npm install
copy .env.example .env
# then fill in your M-Pesa / Stripe / PayPal credentials in .env
npm run dev
```

Server starts on `http://localhost:4000`.

## Auth (dev mode)

Every request needs `Authorization: Bearer dev_local_key` for now — see
`src/middleware/apiKeyAuth.ts`. Replace this with real per-merchant API keys
(backed by a database) before connecting more than one project.

## Create a payment

```
POST http://localhost:4000/v1/payments
Authorization: Bearer dev_local_key
Content-Type: application/json

{
  "method": "mpesa",
  "amount": 100,
  "currency": "KES",
  "phone": "0712345678",
  "reference": "order-123"
}
```

Response includes an `id` you poll via `GET /v1/payments/:id`, plus
`gatewayReference` / `checkoutUrl` depending on the method.

## What's stubbed vs real

- **M-Pesa**: real Daraja STK Push implementation (`src/gateways/mpesa`) — needs your sandbox/production credentials in `.env`.
- **Card (Stripe)**: real Stripe Checkout Session implementation — needs `STRIPE_SECRET_KEY`.
- **PayPal**: real Orders API implementation — needs `PAYPAL_CLIENT_ID`/`SECRET`.
- **Bank**: manual-confirmation flow (no live API — banks don't offer one uniformly) — confirm via `POST /v1/payments/:id/confirm`.
- **Storage**: in-memory (`src/models/Transaction.ts`) — data is lost on restart. Swap in Postgres/MySQL/Mongo before real use.
- **Multi-tenancy**: not yet — single dev API key. See `docs/` for the planned Merchant model.
- **Checkout page**: placeholder HTML only — build out the actual selector/forms in `public/checkout/`.

## Next steps

1. Wire a real database (Prisma + Postgres is a solid default) and replace `TransactionStore`.
2. Build the `Merchant` model + real API key issuance so multiple projects can use this safely.
3. Build the hosted checkout page UI.
4. Add `WebhookDispatchService` so this service notifies each merchant app when a payment completes.
