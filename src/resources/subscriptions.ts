import { AxiosInstance } from 'axios';
import { CreateSubscriptionParams, RetryCycleResult, Subscription } from '../types';

/**
 * Subscriptions resource — manages recurring payment subscriptions.
 */
export class SubscriptionsResource {
  /** @internal */
  constructor(private readonly http: AxiosInstance) {}

  /**
   * Creates a subscription.
   *
   * @param {CreateSubscriptionParams} params - Subscription creation parameters.
   * @returns {Promise<Subscription>} The created subscription.
   */
  async create(params: CreateSubscriptionParams): Promise<Subscription> {
    const response = await this.http.post<Subscription>(
      '/v1/api/subscriptions',
      params,
    );
    return response.data;
  }

  /**
   * Lists subscriptions with optional filters.
   *
   * @param {object} [filters] - Optional query filters.
   * @param {string} [filters.referenceId] - Filter by reference ID.
   * @param {string} [filters.status] - Filter by status.
   * @returns {Promise<Subscription[]>} List of subscriptions.
   */
  async list(filters?: {
    referenceId?: string;
    status?: string;
  }): Promise<Subscription[]> {
    const params: Record<string, string> = {};
    if (filters?.referenceId) params.referenceId = filters.referenceId;
    if (filters?.status) params.status = filters.status;

    const response = await this.http.get<Subscription[]>(
      '/v1/api/subscriptions',
      { params },
    );
    return response.data;
  }

  /**
   * Gets a single subscription by UUID.
   *
   * @param {string} uuid - The subscription UUID.
   * @returns {Promise<Subscription>} The subscription.
   */
  async get(uuid: string): Promise<Subscription> {
    const response = await this.http.get<Subscription>(
      `/v1/api/subscriptions/${uuid}`,
    );
    return response.data;
  }

  /**
   * Cancels a subscription.
   *
   * @param {string} uuid - The subscription UUID.
   * @returns {Promise<Subscription>} The cancelled subscription.
   */
  async cancel(uuid: string): Promise<Subscription> {
    const response = await this.http.delete<Subscription>(
      `/v1/api/subscriptions/${uuid}`,
    );
    return response.data;
  }

  /**
   * Forces a payment attempt on a failed billing cycle. Charges the saved
   * payment method once. Never retried automatically by the SDK.
   *
   * @param {string} uuid - The subscription UUID.
   * @param {string} cycleId - The provider cycle ID (from `data.providerCycleId` on cycle webhooks).
   * @returns {Promise<RetryCycleResult>} Confirmation that the attempt started.
   */
  async retryCycle(uuid: string, cycleId: string): Promise<RetryCycleResult> {
    const response = await this.http.post<RetryCycleResult>(
      `/v1/api/subscriptions/${encodeURIComponent(uuid)}/retry-cycle`,
      { cycleId },
      { noRetry: true },
    );
    return response.data;
  }
}
