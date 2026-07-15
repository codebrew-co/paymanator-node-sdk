/**
 * Request payload for creating an invoice.
 */
export interface CreateInvoiceParams {
  amount: number;
  currency?: string;
  description?: string;
  customerUuid?: string;
  customerEmail?: string;
  successRedirectUrl?: string;
  failureRedirectUrl?: string;
  expirySeconds?: number;
  metadata?: Record<string, any>;
}

/**
 * Invoice response from Paymanator API.
 */
export interface Invoice {
  uuid: string;
  externalId: string | null;
  customerUuid: string | null;
  status: string;
  amount: number;
  currency: string;
  description: string | null;
  provider: string | null;
  invoiceUrl: string | null;
  paidAt?: string;
  expiresAt?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}
