# Eduko.ai

React and Vite study workspace with an Express API, Firebase Authentication and Firestore, Gemini tutoring, and payment checkout.

## Local development

Install Node.js 22 or newer, then run

```sh
npm ci
npm run dev
```

Copy .env.example to .env and supply the credentials for the features you use. The server listens on port 3000 by default. Firebase client configuration is in firebase-applet-config.json. Keep all server secrets out of VITE_ variables and source control.

## Validation

```sh
npm run lint
npm run build
```

For a local production build, set NODE_ENV=production and run npm start after building. The API health endpoint is /api/health.

## Payments

Razorpay requires RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET. Configure its webhook to POST to /api/payments/webhook.

Stripe Checkout requires STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET and APP_URL, the public HTTPS origin. Configure checkout.session.completed and checkout.session.async_payment_succeeded webhooks at /api/payments/stripe/webhook. Checkout uses INR prices from the server catalog. International card acceptance depends on the Stripe account configuration. Test with sandbox credentials before enabling live payments.

## Deployment considerations

The frontend build command is npm run build and the output directory is dist. The Express server handles API routes and the /ws/live WebSocket. The current subscription ledger and private verification documents are stored under .private_vault on local disk. They require a durable, access-controlled filesystem and a single server instance. Do not deploy the payment and document workflows to ephemeral serverless storage. A Vercel deployment needs a shared transactional database and private object storage, plus an Express/WebSocket entry point and verified environment configuration. Test payment webhooks and live tutoring after deploying.
