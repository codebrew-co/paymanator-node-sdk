import { AxiosInstance } from 'axios';
import { CreateInvoiceParams, Invoice } from '../types';

/**
 * Invoices resource — manages payment invoices/links.
 */
export class InvoicesResource {
  /** @internal */
  constructor(private readonly http: AxiosInstance) {}

  /**
   * Creates a payment invoice.
   *
   * @param {CreateInvoiceParams} params - Invoice creation parameters.
   * @returns {Promise<Invoice>} The created invoice.
   */
  async create(params: CreateInvoiceParams): Promise<Invoice> {
    const response = await this.http.post<Invoice>('/v1/api/invoices', params);
    return response.data;
  }

  /**
   * Lists invoices with optional filters.
   *
   * @param {object} [filters] - Optional query filters.
   * @param {string} [filters.externalId] - Filter by external ID.
   * @param {string} [filters.status] - Filter by status.
   * @returns {Promise<Invoice[]>} List of invoices.
   */
  async list(filters?: {
    externalId?: string;
    status?: string;
  }): Promise<Invoice[]> {
    const params: Record<string, string> = {};
    if (filters?.externalId) params.externalId = filters.externalId;
    if (filters?.status) params.status = filters.status;

    const response = await this.http.get<Invoice[]>('/v1/api/invoices', {
      params,
    });
    return response.data;
  }

  /**
   * Gets a single invoice by UUID.
   *
   * @param {string} uuid - The invoice UUID.
   * @returns {Promise<Invoice>} The invoice.
   */
  async get(uuid: string): Promise<Invoice> {
    const response = await this.http.get<Invoice>(`/v1/api/invoices/${uuid}`);
    return response.data;
  }
}
