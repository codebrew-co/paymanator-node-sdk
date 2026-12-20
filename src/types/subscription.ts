/**
 * Request payload for creating a subscription.
 */
export interface CreateSubscriptionParams {
  customerUuid: string;
  interval: 'day' | 'week' | 'month' | 'year';
  intervalCount?: number;
  amount: number;
  currency?: string;
  description?: string;
  successReturnUrl?: string;
  failureReturnUrl?: string;
  retry?: {
    interval?: 'DAY' | 'WEEK' | 'MONTH';
    intervalCount?: number;
    totalRetry?: number;
    notifyAtAttempts?: number[];
  };
  failedCycleAction?: 'stop' | 'continue';
  paymentLinkForFailedAttempt?: boolean;
  notifications?: {
    created?: ('email' | 'sms')[];
    succeeded?: ('email' | 'sms')[];
    failed?: ('email' | 'sms')[];
  };
  metadata?: Record<string, any>;
}

/**
 * Subscription response from Paymanator API.
 */
export interface Subscription {
  uuid: string;
  referenceId: string | null;
  customerUuid: string;
  status: string;
  interval: string;
  intervalCount: number;
  amount: number;
  currency: string;
  description: string | null;
  provider: string | null;
  checkoutUrl?: string;
  startedAt?: string;
  cancelledAt?: string;
  currentPeriodEnd?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

/** Result of forcing a payment attempt on a failed billing cycle. */
export interface RetryCycleResult {
  subscriptionUuid: string;
  cycleId: string;
  status: 'attempt_started';
}
