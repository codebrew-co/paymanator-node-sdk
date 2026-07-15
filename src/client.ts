import Axios, { AxiosInstance } from 'axios';
import { InvoicesResource } from './resources/invoices';
import { SubscriptionsResource } from './resources/subscriptions';
import { CustomersResource } from './resources/customers';
import { Webhooks } from './webhooks';

/**
 * Configuration options for the Paymanator client.
 */
export interface PaymanatorConfig {
  /** Base URL of the Paymanator API. Defaults to https://api.paymanator.com */
  baseUrl?: string;
  /** Request timeout in milliseconds. Defaults to 15000. */
  timeout?: number;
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
   */
  constructor(apiKey: string, config?: PaymanatorConfig) {
    if (!apiKey) {
      throw new Error(
        'Paymanator API key is required. Pass your secret key as the first argument.',
      );
    }

    this.http = Axios.create({
      baseURL: config?.baseUrl ?? 'https://api.paymanator.com',
      timeout: config?.timeout ?? 15000,
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': apiKey,
        'User-Agent': 'paymanator-node/0.1.0',
      },
    });

    this.invoices = new InvoicesResource(this.http);
    this.subscriptions = new SubscriptionsResource(this.http);
    this.customers = new CustomersResource(this.http);
  }
}
