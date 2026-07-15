# Paymanator Node.js SDK

Official Node.js SDK for the [Paymanator](https://api.paymanator.codebrew.com) payment orchestration API.

## Installation

```bash
npm install paymanator
```

## Quick Start

```typescript
import Paymanator from 'paymanator';

const paymanator = new Paymanator('sk_live_your_secret_key');
```

## Usage

### Customers

```typescript
// Create a customer
const customer = await paymanator.customers.create({
  givenNames: 'Juan',
  surname: 'Dela Cruz',
  email: 'juan@example.com',
  phone: '+639123456789',
});

// List customers
const customers = await paymanator.customers.list();
```

### Invoices

```typescript
// Create an invoice
const invoice = await paymanator.invoices.create({
  amount: 1000,
  currency: 'PHP',
  description: 'One-time payment',
  customerEmail: 'juan@example.com',
  successRedirectUrl: 'https://yourapp.com/success',
  failureRedirectUrl: 'https://yourapp.com/failed',
  metadata: { orderId: 'ORD-123' },
});

// Get invoice URL for redirect
console.log(invoice.invoiceUrl);

// List invoices
const invoices = await paymanator.invoices.list({ status: 'paid' });

// Get single invoice
const inv = await paymanator.invoices.get('invoice-uuid');
```

### Subscriptions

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

// Get checkout URL
console.log(subscription.checkoutUrl);

// List subscriptions
const subs = await paymanator.subscriptions.list({ status: 'active' });

// Cancel a subscription
const cancelled = await paymanator.subscriptions.cancel('subscription-uuid');
```

### Webhook Verification

Paymanator signs webhook deliveries with HMAC-SHA256. Always verify before processing.

```typescript
import Paymanator, { Webhooks, WebhookEvent } from 'paymanator';

// Option 1: Verify then parse separately
const isValid = Paymanator.webhooks.verify(
  'sk_live_your_secret_key',
  request.headers,
  rawBody,
);

if (isValid) {
  const event = Webhooks.parse(rawBody);
  // handle event...
}

// Option 2: Verify + parse in one call (throws on invalid signature)
try {
  const event = Paymanator.webhooks.verifyAndParse(
    'sk_live_your_secret_key',
    request.headers,
    rawBody,
  );
  // handle event...
} catch (err) {
  // Invalid signature
}
```

### Webhook Event Types

```typescript
import { PaymanatorEventType } from 'paymanator';

switch (event.event) {
  case PaymanatorEventType.INVOICE_PAID:
    // Payment received
    break;
  case PaymanatorEventType.SUBSCRIPTION_CYCLE_SUCCEEDED:
    // Recurring payment succeeded
    break;
  case PaymanatorEventType.SUBSCRIPTION_CYCLE_FAILED:
    // Recurring payment failed
    break;
  case PaymanatorEventType.SUBSCRIPTION_INACTIVATED:
    // Subscription cancelled/expired
    break;
}
```

## Configuration

```typescript
const paymanator = new Paymanator('sk_live_...', {
  baseUrl: 'https://api.paymanator.com',  // default
  timeout: 15000,                          // default, in ms
});
```

## Frameworks

The SDK is framework-agnostic. Here's how to integrate with common frameworks:

### NestJS

```typescript
import { Module } from '@nestjs/common';
import Paymanator from 'paymanator';

const PAYMANATOR_CLIENT = 'PAYMANATOR_CLIENT';

@Module({
  providers: [
    {
      provide: PAYMANATOR_CLIENT,
      useFactory: () => new Paymanator(process.env.PAYMANATOR_SECRET_KEY),
    },
  ],
  exports: [PAYMANATOR_CLIENT],
})
export class PaymanatorModule {}
```

### Express

```typescript
import Paymanator from 'paymanator';

const paymanator = new Paymanator(process.env.PAYMANATOR_SECRET_KEY);

app.post('/webhooks/paymanator', (req, res) => {
  const event = Paymanator.webhooks.verifyAndParse(
    process.env.PAYMANATOR_SECRET_KEY,
    req.headers,
    req.body, // raw string body
  );

  // handle event...
  res.status(200).json({ received: true });
});
```

## License

MIT
