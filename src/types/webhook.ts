/**
 * Paymanator normalized event types.
 * Products code against these — never provider-specific event names.
 */
export enum PaymanatorEventType {
  // Invoice events
  INVOICE_PAID = 'invoice.paid',
  INVOICE_EXPIRED = 'invoice.expired',
  INVOICE_FAILED = 'invoice.failed',
  INVOICE_REFUNDED = 'invoice.refunded',

  // Subscription plan events
  SUBSCRIPTION_ACTIVATED = 'subscription.activated',
  SUBSCRIPTION_INACTIVATED = 'subscription.inactivated',
  SUBSCRIPTION_REQUIRES_ACTION = 'subscription.requires_action',

  // Subscription cycle events
  SUBSCRIPTION_CYCLE_CREATED = 'subscription.cycle_created',
  SUBSCRIPTION_CYCLE_SUCCEEDED = 'subscription.cycle_succeeded',
  SUBSCRIPTION_CYCLE_FAILED = 'subscription.cycle_failed',
  SUBSCRIPTION_CYCLE_RETRYING = 'subscription.cycle_retrying',

  // Payment method events
  PAYMENT_METHOD_ACTIVATED = 'payment_method.activated',

  // Catch-all
  UNKNOWN = 'unknown',
}

/**
 * Normalized event data delivered by Paymanator webhooks.
 */
export interface WebhookEventData {
  subscriptionUuid?: string;
  invoiceUuid?: string;
  customerUuid?: string;
  referenceId?: string;
  status?: string;
  amount?: number;
  currency?: string;
  cycleNumber?: number;
  attemptCount?: number;
  failureCode?: string;
  failureMessage?: string;
  paymentLinkUrl?: string;
  providerSubscriptionId?: string;
  providerInvoiceId?: string;
  providerCustomerId?: string;
}

/**
 * The full normalized webhook event payload.
 */
export interface WebhookEvent {
  event: PaymanatorEventType;
  provider: string;
  timestamp: string;
  eventId: string;
  data: WebhookEventData;
  raw: Record<string, any>;
}

/**
 * Headers sent by Paymanator on webhook delivery.
 */
export interface WebhookHeaders {
  'x-paymanator-signature': string;
  'x-paymanator-timestamp': string;
  'x-paymanator-delivery'?: string;
  'x-paymanator-attempt'?: string;
}
