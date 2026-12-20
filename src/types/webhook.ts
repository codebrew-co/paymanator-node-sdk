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
  // Payment failure linked to a subscription (delivered only to opted-in products)
  SUBSCRIPTION_PAYMENT_FAILED = 'subscription.payment_failed',

  // Payment method events
  PAYMENT_METHOD_ACTIVATED = 'payment_method.activated',

  // Catch-all
  UNKNOWN = 'unknown',
}

/**
 * Normalized payment failure reason. Values are stable and additive-only.
 */
export enum PaymentFailureReason {
  INSUFFICIENT_FUNDS = 'insufficient_funds',
  CARD_DECLINED = 'card_declined',
  CARD_EXPIRED = 'card_expired',
  CARD_BLOCKED_OR_INACTIVE = 'card_blocked_or_inactive',
  INVALID_CARD_DETAILS = 'invalid_card_details',
  AUTHENTICATION_FAILED = 'authentication_failed',
  LIMIT_EXCEEDED = 'limit_exceeded',
  CUSTOMER_DECLINED = 'customer_declined',
  ISSUER_UNAVAILABLE = 'issuer_unavailable',
  PROVIDER_ERROR = 'provider_error',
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
  failureReason?: PaymentFailureReason;
  failureMessage?: string;
  /** ISO timestamp of the next provider retry, when known */
  nextRetryAt?: string;
  paymentLinkUrl?: string;
  providerSubscriptionId?: string;
  providerCycleId?: string;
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
