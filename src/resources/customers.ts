import { AxiosInstance } from 'axios';
import { CreateCustomerParams, Customer } from '../types';

/**
 * Customers resource — manages payment customers.
 */
export class CustomersResource {
  /** @internal */
  constructor(private readonly http: AxiosInstance) {}

  /**
   * Creates a customer.
   *
   * @param {CreateCustomerParams} params - Customer creation parameters.
   * @returns {Promise<Customer>} The created customer.
   */
  async create(params: CreateCustomerParams): Promise<Customer> {
    const response = await this.http.post<Customer>(
      '/v1/api/customers',
      params,
    );
    return response.data;
  }

  /**
   * Lists all customers for this product.
   *
   * @returns {Promise<Customer[]>} List of customers.
   */
  async list(): Promise<Customer[]> {
    const response = await this.http.get<Customer[]>('/v1/api/customers');
    return response.data;
  }
}
