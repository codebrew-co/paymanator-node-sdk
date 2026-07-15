/**
 * Request payload for creating a customer.
 */
export interface CreateCustomerParams {
  givenNames: string;
  surname?: string;
  email?: string;
  phone?: string;
}

/**
 * Customer response from Paymanator API.
 */
export interface Customer {
  uuid: string;
  email: string | null;
  phone: string | null;
  givenNames: string;
  surname: string | null;
  providerCustomerId: string | null;
  provider: string | null;
  createdAt: string;
  updatedAt: string;
}
