import Axios, { AxiosInstance, AxiosError } from 'axios';
import { InvoicesResource } from './resources/invoices';
import { SubscriptionsResource } from './resources/subscriptions';
import { CustomersResource } from './resources/customers';
import { Webhooks } from './webhooks';
import { PaymanatorError } from './errors';
import { attachRetryInterceptor, RetryConfig } from './retry';

/**
 * Configuration options for the Paymanator client.
 */
export interface PaymanatorConfig {
  /** Base URL of the Paymanator API. Defaults to https://api.paymanator.codebrew.co */
  baseUrl?: string;
  /** Request timeout in milliseconds. Defaults to 15000. */
  timeout?: number;
  /** Retry configuration. Set to false to disable retries entirely. */
  retry?: Partial<RetryConfig> | false;
}

/**
 * Paymanator Node.js SDK client.
 *
 * @example
 * ```typescript
 * import Paymanator from 'paymanator';
 *
 * const paymanator = new Paymanator('sk_live_...');
 *
 * const invoice = await paymanator.invoices.create({
 *   amount: 1000,
 *   currency: 'PHP',
 *   description: 'Monthly subscription',
 * });
 *
 * const subscription = await paymanator.subscriptions.create({
 *   customerUuid: 'cust_xxx',
 *   interval: 'month',
 *   amount: 499,
 * });
 *
 * // Webhook verification
 * const isValid = Paymanator.webhooks.verify(secret, headers, rawBody);
 * ```
 */
export class Paymanator {
  /** Invoices resource — create, list, get invoices. */
  public readonly invoices: InvoicesResource;

  /** Subscriptions resource — create, list, get, cancel subscriptions. */
  public readonly subscriptions: SubscriptionsResource;

  /** Customers resource — create, list customers. */
  public readonly customers: CustomersResource;

  /** Static webhook utilities — verify signatures, parse events. */
  static readonly webhooks = Webhooks;

  /** @internal */
  private readonly http: AxiosInstance;

  /**
   * Creates a new Paymanator client instance.
   *
   * @param {string} apiKey - Your product's secret API key (sk_live_... or sk_test_...).
   * @param {PaymanatorConfig} [config] - Optional configuration overrides.
   * @throws {PaymanatorError} If apiKey is empty.
   */
  constructor(apiKey: string, config?: PaymanatorConfig) {
    if (!apiKey) {
      throw new PaymanatorError(
        'Paymanator API key is required. Pass your secret key as the first argument.',
        { code: 'MISSING_API_KEY' },
      );
    }

    this.http = Axios.create({
      baseURL: config?.baseUrl ?? 'https://api.paymanator.codebrew.co',
      timeout: config?.timeout ?? 15000,
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': apiKey,
        'User-Agent': 'paymanator-node/0.1.0',
      },
    });

    // Attach retry interceptor (before error interceptor so retries happen first)
    if (config?.retry !== false) {
      attachRetryInterceptor(this.http, config?.retry || undefined);
    }

    // Transform Axios errors into PaymanatorError (after retries are exhausted)
    this.http.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        if (error instanceof PaymanatorError) {
          throw error;
        }
        throw PaymanatorError.fromAxiosError(error);
      },
    );

    this.invoices = new InvoicesResource(this.http);
    this.subscriptions = new SubscriptionsResource(this.http);
    this.customers = new CustomersResource(this.http);
  }
}
