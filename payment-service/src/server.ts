import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env";
import paymentsRoutes from "./routes/payments.routes";
import webhooksRoutes from "./routes/webhooks.routes";

const app = express();

app.use(cors());
app.use(helmet());

// Stripe webhook needs the raw body for signature verification, so capture
// it before the JSON parser runs.
app.use(
  express.json({
    verify: (req: any, _res, buf) => {
      req.rawBody = buf.toString();
    },
  })
);

app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.use("/v1/payments", paymentsRoutes);
app.use("/webhooks", webhooksRoutes);
app.use("/checkout", express.static("public/checkout"));

app.listen(env.port, () => {
  console.log(`payment-service listening on http://localhost:${env.port}`);
});
