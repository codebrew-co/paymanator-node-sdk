# Paymanator Node.js SDK

Official Node.js SDK for the [Paymanator](https://api.paymanator.codebrew.co) payment orchestration API.

Paymanator is a payment orchestration service that sits between your application and payment gateways (Xendit, Stripe, PayMongo, etc.). It provides a unified API for invoices, subscriptions, and customers — regardless of which underlying gateway processes the payment.

---

## Table of Contents

- [Installation](#installation)
- [Quick Start](#quick-start)
- [Authentication](#authentication)
- [Resources](#resources)
  - [Customers](#customers)
  - [Invoices](#invoices)
  - [Subscriptions](#subscriptions)
- [Error Handling](#error-handling)
- [Automatic Retries](#automatic-retries)
- [Webhook Verification](#webhook-verification)
  - [Signature Verification](#signature-verification)
  - [Replay Protection](#replay-protection)
  - [Event Types](#event-types)
  - [Event Payload Shape](#event-payload-shape)
- [Configuration](#configuration)
- [Framework Examples](#framework-examples)
  - [NestJS](#nestjs)
  - [Express](#express)
- [Module Formats](#module-formats)
- [License](#license)

---

## Installation

```bash
npm install paymanator
```

## Quick Start

```typescript
import Paymanator from 'paymanator';

const paymanator = new Paymanator('sk_live_your_secret_key');

// Create a customer
const customer = await paymanator.customers.create({
  givenNames: 'Juan',
  surname: 'Dela Cruz',
  email: 'juan@example.com',
});

// Create a subscription
const subscription = await paymanator.subscriptions.create({
  customerUuid: customer.uuid,
  interval: 'month',
  amount: 499,
});

// Redirect user to checkout
console.log(subscription.checkoutUrl);
```

---

## Authentication

All API calls are authenticated via your product's secret key, passed in the `X-API-Key` header automatically.

```typescript
const paymanator = new Paymanator('sk_live_your_secret_key');
```

Your secret key is assigned when you register your product in Paymanator. Keep it safe — never expose it in client-side code.

- **Live keys** start with `sk_live_`
- **Test keys** start with `sk_test_`

---

## Resources

### Customers

Customers represent end-users who make payments.

```typescript
// Create a customer
const customer = await paymanator.customers.create({
  givenNames: 'Juan',
  surname: 'Dela Cruz',
  email: 'juan@example.com',
  phone: '+639123456789',
});

// List all customers
const customers = await paymanator.customers.list();
```

**Create parameters:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `givenNames` | string | ✅ | Customer's first/given name |
| `surname` | string | | Customer's last name |
| `email` | string | | Email address |
| `phone` | string | | Phone number (E.164 format) |

---

### Invoices

Invoices represent one-time payment requests with a payment link.

```typescript
// Create an invoice
const invoice = await paymanator.invoices.create({
  amount: 1000,
  currency: 'PHP',
  description: 'One-time payment',
  customerEmail: 'juan@example.com',
  successRedirectUrl: 'https://yourapp.com/success',
  failureRedirectUrl: 'https://yourapp.com/failed',
  expirySeconds: 86400,
  metadata: { orderId: 'ORD-123' },
});

// Get the payment URL to redirect the user
console.log(invoice.invoiceUrl);

// List invoices with filters
const paidInvoices = await paymanator.invoices.list({ status: 'paid' });

// Get a single invoice
const inv = await paymanator.invoices.get('invoice-uuid');
```

**Create parameters:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `amount` | number | ✅ | Amount in minor units (e.g., 1000 = ₱10.00) |
| `currency` | string | | Currency code. Defaults to `PHP` |
| `description` | string | | Human-readable description |
| `customerUuid` | string | | Link to a Paymanator customer |
| `customerEmail` | string | | Email for payment notifications |
| `successRedirectUrl` | string | | Redirect after successful payment |
| `failureRedirectUrl` | string | | Redirect after failed/expired payment |
| `expirySeconds` | number | | Time until invoice expires (default: 86400 = 24h) |
| `metadata` | object | | Custom key-value data (returned in webhooks) |

---

### Subscriptions

Subscriptions represent recurring payment plans with automatic billing.

```typescript
// Create a subscription
const subscription = await paymanator.subscriptions.create({
  customerUuid: customer.uuid,
  interval: 'month',
  intervalCount: 1,
  amount: 499,
  currency: 'PHP',
  description: 'Premium monthly plan',
  successReturnUrl: 'https://yourapp.com/success',
  failureReturnUrl: 'https://yourapp.com/failed',
  retry: {
    interval: 'DAY',
    intervalCount: 1,
    totalRetry: 10,
    notifyAtAttempts: [1, 5, 7, 10],
  },
  failedCycleAction: 'stop',
  paymentLinkForFailedAttempt: true,
  notifications: {
    created: ['email', 'sms'],
    succeeded: ['email'],
    failed: ['email', 'sms'],
  },
  metadata: { planId: 'plan_premium' },
});

// Get checkout URL (user completes first payment here)
console.log(subscription.checkoutUrl);

// List subscriptions with filters
const active = await paymanator.subscriptions.list({ status: 'active' });

// Get a single subscription
const sub = await paymanator.subscriptions.get('subscription-uuid');

// Cancel a subscription
const cancelled = await paymanator.subscriptions.cancel('subscription-uuid');

// Force a payment attempt on a failed cycle (charges the saved payment method once; never auto-retried)
const result = await paymanator.subscriptions.retryCycle('subscription-uuid', 'cycle-id');
// result.status === 'attempt_started'
```

**Create parameters:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `customerUuid` | string | ✅ | Paymanator customer UUID |
| `interval` | string | ✅ | Billing interval: `day`, `week`, `month`, `year` |
| `amount` | number | ✅ | Amount per cycle |
| `intervalCount` | number | | Number of intervals between charges (default: 1) |
| `currency` | string | | Currency code (default: `PHP`) |
| `description` | string | | Plan description |
| `successReturnUrl` | string | | Redirect after successful payment |
| `failureReturnUrl` | string | | Redirect after failed payment |
| `retry` | object | | Retry config (see below) |
| `failedCycleAction` | string | | Action when all retries fail: `stop` or `continue` |
| `paymentLinkForFailedAttempt` | boolean | | Generate payment link for manual retry |
| `notifications` | object | | Notification channels per event |
| `metadata` | object | | Custom key-value data |

**Retry configuration:**

| Field | Type | Description |
|-------|------|-------------|
| `retry.interval` | `DAY` \| `WEEK` \| `MONTH` | Time between retries |
| `retry.intervalCount` | number | How many intervals between retries |
| `retry.totalRetry` | number | Max retry attempts before giving up |
| `retry.notifyAtAttempts` | number[] | Which attempts trigger user notification |

---

## Error Handling

All API errors are thrown as `PaymanatorError` with structured fields:

```typescript
import Paymanator, { PaymanatorError } from 'paymanator';

try {
  await paymanator.invoices.create({ amount: -1 });
} catch (err) {
  if (err instanceof PaymanatorError) {
    console.log(err.message);       // 'Amount must be positive'
    console.log(err.statusCode);    // 400
    console.log(err.code);          // 'VALIDATION_ERROR'
    console.log(err.requestUrl);    // '/v1/api/invoices'
    console.log(err.requestMethod); // 'POST'
    console.log(err.rawResponse);   // Full API error body

    // Type helpers
    err.isClientError();  // true  — 4xx (your request is wrong)
    err.isServerError();  // false — 5xx (Paymanator issue)
    err.isNetworkError(); // false — no response received
  }
}
```

**Error types:**

| Method | Status Codes | Meaning |
|--------|-------------|---------|
| `isClientError()` | 400-499 | Bad request, unauthorized, not found, validation error |
| `isServerError()` | 500-599 | Paymanator internal error (auto-retried by default) |
| `isNetworkError()` | none | Timeout, DNS failure, connection refused (auto-retried) |

---

## Automatic Retries

The SDK automatically retries failed requests using exponential backoff. This handles transient network issues and temporary server errors without any code on your side.

**How it works:**

```
Attempt 1: request fails with 503
  ↓ wait 300ms
Attempt 2: request fails with 503
  ↓ wait 600ms (300 × 2^1)
Attempt 3: request fails with 503
  ↓ wait 1200ms (300 × 2^2)
Attempt 4: all retries exhausted → throws PaymanatorError
```

**Default behavior (no config needed):**

```typescript
const paymanator = new Paymanator('sk_live_...');
// Retries up to 3 times with exponential backoff. Just works.
```

**Default settings:**

| Option | Default | Description |
|--------|---------|-------------|
| `maxRetries` | 3 | Maximum retry attempts before giving up |
| `initialDelayMs` | 300 | Wait time (ms) before the first retry |
| `backoffFactor` | 2 | Multiplier applied to the delay after each attempt |
| `maxDelayMs` | 10000 | Maximum wait time (ms) between any two retries |
| `retryableStatusCodes` | `[408, 429, 500, 502, 503, 504]` | Which HTTP errors trigger a retry |

**What each option means:**

- **`initialDelayMs`** — How long to wait before the first retry. Gives the server time to recover.
- **`backoffFactor`** — Each retry waits `backoffFactor` times longer than the previous one. With factor 2: 300ms → 600ms → 1200ms → 2400ms. This avoids hammering a struggling server.
- **`maxDelayMs`** — Caps the delay so it never gets absurdly long. Even with factor 2 and many retries, you'll never wait more than this.
- **`maxRetries`** — After this many failures, stop trying and throw the error to your code.

**Custom configuration:**

```typescript
const paymanator = new Paymanator('sk_live_...', {
  retry: {
    maxRetries: 5,          // Try up to 5 times
    initialDelayMs: 500,    // Start with 500ms wait
    backoffFactor: 3,       // Triple the wait each time (500 → 1500 → 4500)
    maxDelayMs: 15000,      // Never wait more than 15 seconds
  },
});
```

**Disable retries entirely:**

```typescript
const paymanator = new Paymanator('sk_live_...', {
  retry: false,
});
```

**What gets retried:**

| Scenario | Retried? | Why |
|----------|----------|-----|
| Network timeout | ✅ | Transient — might work on next attempt |
| Connection refused | ✅ | Server might be restarting |
| 500 Internal Server Error | ✅ | Transient server issue |
| 502 Bad Gateway | ✅ | Load balancer issue |
| 503 Service Unavailable | ✅ | Server temporarily overloaded |
| 429 Too Many Requests | ✅ | Rate limited — respects `Retry-After` header |
| 400 Bad Request | ❌ | Your request is invalid, retrying won't help |
| 401 Unauthorized | ❌ | Bad API key, fix your config |
| 404 Not Found | ❌ | Resource doesn't exist |

**Rate limit handling (429):**

When Paymanator returns a `429` with a `Retry-After` header, the SDK respects it instead of using the calculated backoff delay.

---

## Webhook Verification

Paymanator delivers normalized events to your webhook endpoint whenever payment state changes. Every delivery is signed with HMAC-SHA256 using your product's secret key.

### Signature Verification

```typescript
import Paymanator, { Webhooks } from 'paymanator';

// Option 1: Verify only (returns boolean)
const isValid = Paymanator.webhooks.verify(
  'sk_live_your_secret_key',
  request.headers,
  rawBody, // must be the raw string body, not parsed JSON
);

// Option 2: Verify + parse in one call (throws on failure)
try {
  const event = Paymanator.webhooks.verifyAndParse(
    'sk_live_your_secret_key',
    request.headers,
    rawBody,
  );
  // event is typed as WebhookEvent
} catch (err) {
  // Invalid signature or stale event
}

// Option 3: Parse without verification (NOT recommended for production)
const event = Webhooks.parse(rawBody);
```

**Important:** You must pass the raw request body as a string, not a parsed object. Parsing and re-stringifying changes whitespace and key ordering, which breaks signature verification.

### Replay Protection

By default, events older than **5 minutes** are rejected. This prevents replay attacks where an attacker re-sends a previously captured webhook.

```typescript
// Default: 5 minute tolerance
Paymanator.webhooks.verify(secret, headers, body);

// Custom tolerance (10 minutes)
Paymanator.webhooks.verify(secret, headers, body, {
  toleranceSeconds: 600,
});

// Disable replay protection (for testing only)
Paymanator.webhooks.verify(secret, headers, body, {
  toleranceSeconds: 0,
});
```

### Event Types

```typescript
import { PaymanatorEventType } from 'paymanator';
```

| Event | Description |
|-------|-------------|
| `invoice.paid` | Invoice payment received |
| `invoice.expired` | Invoice expired without payment |
| `invoice.failed` | Invoice payment attempt failed |
| `invoice.refunded` | Invoice payment was refunded |
| `subscription.activated` | Subscription is now active |
| `subscription.inactivated` | Subscription was cancelled or expired |
| `subscription.requires_action` | User action needed (e.g., authenticate payment) |
| `subscription.cycle_created` | New billing cycle scheduled |
| `subscription.cycle_succeeded` | Recurring payment succeeded |
| `subscription.cycle_failed` | Recurring payment failed (may retry) |
| `subscription.cycle_retrying` | Payment retry in progress |
| `payment_method.activated` | Payment method linked successfully |

### Event Payload Shape

Every webhook delivery has this structure:

```typescript
interface WebhookEvent {
  event: PaymanatorEventType;  // e.g., 'subscription.cycle_succeeded'
  provider: string;            // e.g., 'xendit', 'stripe'
  timestamp: string;           // ISO 8601 timestamp
  eventId: string;             // Unique event ID (for deduplication)
  data: {
    subscriptionUuid?: string;
    invoiceUuid?: string;
    customerUuid?: string;
    referenceId?: string;
    status?: string;           // e.g., 'succeeded', 'failed', 'active'
    amount?: number;
    currency?: string;
    cycleNumber?: number;
    attemptCount?: number;
    failureCode?: string;
    failureMessage?: string;
    paymentLinkUrl?: string;   // Manual retry URL for failed payments
    providerSubscriptionId?: string;
    providerInvoiceId?: string;
    providerCustomerId?: string;
  };
  raw: Record<string, any>;   // Original provider payload (for debugging)
}
```

**Webhook delivery headers:**

| Header | Description |
|--------|-------------|
| `X-Paymanator-Signature` | HMAC-SHA256 hex signature |
| `X-Paymanator-Timestamp` | Unix timestamp (seconds) when the event was signed |
| `X-Paymanator-Delivery` | Unique delivery UUID |
| `X-Paymanator-Attempt` | Delivery attempt number (starts at 1) |

---

## Configuration

```typescript
const paymanator = new Paymanator('sk_live_...', {
  baseUrl: 'https://api.paymanator.codebrew.co',  // default
  timeout: 15000,                                   // request timeout in ms
  retry: {                                          // or `false` to disable
    maxRetries: 3,
    initialDelayMs: 300,
    backoffFactor: 2,
    maxDelayMs: 10000,
  },
});
```

---

## Framework Examples

### NestJS

```typescript
import { Module, Injectable, Inject } from '@nestjs/common';
import Paymanator from 'paymanator';

export const PAYMANATOR_CLIENT = 'PAYMANATOR_CLIENT';

@Module({
  providers: [
    {
      provide: PAYMANATOR_CLIENT,
      useFactory: () =>
        new Paymanator(process.env.PAYMANATOR_SECRET_KEY, {
          baseUrl: process.env.PAYMANATOR_API_URL,
        }),
    },
  ],
  exports: [PAYMANATOR_CLIENT],
})
export class PaymanatorModule {}

// Usage in a service:
@Injectable()
class SubscriptionService {
  constructor(
    @Inject(PAYMANATOR_CLIENT) private paymanator: Paymanator,
  ) {}

  async createSubscription(customerUuid: string, amount: number) {
    return this.paymanator.subscriptions.create({
      customerUuid,
      interval: 'month',
      amount,
    });
  }
}
```

**Webhook controller:**

```typescript
import { Controller, Post, Req, HttpCode, BadRequestException } from '@nestjs/common';
import Paymanator from 'paymanator';

@Controller('/webhooks/paymanator')
export class PaymanatorWebhookController {
  @Post()
  @HttpCode(200)
  async handle(@Req() req: any) {
    const rawBody = typeof req.body === 'string'
      ? req.body
      : JSON.stringify(req.body);

    const event = Paymanator.webhooks.verifyAndParse(
      process.env.PAYMANATOR_SECRET_KEY,
      req.headers,
      rawBody,
    );

    // Route event to your domain logic
    switch (event.event) {
      case 'subscription.cycle_succeeded':
        // extend subscription...
        break;
      case 'subscription.inactivated':
        // downgrade to free plan...
        break;
    }

    return { received: true };
  }
}
```

### Express

```typescript
import Paymanator, { PaymanatorError } from 'paymanator';
import express from 'express';

const paymanator = new Paymanator(process.env.PAYMANATOR_SECRET_KEY);
const app = express();

// IMPORTANT: Use raw body for webhooks (before json parser)
app.post(
  '/webhooks/paymanator',
  express.raw({ type: 'application/json' }),
  (req, res) => {
    try {
      const event = Paymanator.webhooks.verifyAndParse(
        process.env.PAYMANATOR_SECRET_KEY,
        req.headers,
        req.body.toString(),
      );

      switch (event.event) {
        case 'invoice.paid':
          // fulfill order...
          break;
        case 'subscription.cycle_succeeded':
          // extend subscription...
          break;
      }

      res.status(200).json({ received: true });
    } catch (err) {
      res.status(400).json({ error: 'Invalid webhook signature' });
    }
  },
);

// API calls with error handling
app.post('/subscribe', async (req, res) => {
  try {
    const subscription = await paymanator.subscriptions.create({
      customerUuid: req.body.customerUuid,
      interval: 'month',
      amount: 499,
    });
    res.json(subscription);
  } catch (err) {
    if (err instanceof PaymanatorError) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  }
});
```

---

## Module Formats

The SDK ships with both CommonJS and ES Module builds:

| Format | Path | Usage |
|--------|------|-------|
| CJS | `dist/cjs/` | `const Paymanator = require('paymanator')` |
| ESM | `dist/esm/` | `import Paymanator from 'paymanator'` |

Node.js, Bun, Deno, and bundlers (webpack, esbuild, vite) all resolve the correct format automatically via the `exports` field in `package.json`.

---

## License

MIT
