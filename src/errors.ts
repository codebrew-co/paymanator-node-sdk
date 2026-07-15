import { AxiosError } from 'axios';

/**
 * Structured error thrown by the Paymanator SDK.
 * Wraps API errors with typed fields for easy handling.
 *
 * @example
 * ```typescript
 * try {
 *   await paymanator.invoices.create({ amount: -1 });
 * } catch (err) {
 *   if (err instanceof PaymanatorError) {
 *     console.log(err.statusCode); // 400
 *     console.log(err.code);       // 'VALIDATION_ERROR'
 *     console.log(err.message);    // 'Amount must be positive'
 *   }
 * }
 * ```
 */
export class PaymanatorError extends Error {
  /** HTTP status code from the API response (e.g., 400, 401, 404, 500). */
  public readonly statusCode: number | undefined;

  /** Machine-readable error code from the API (e.g., 'VALIDATION_ERROR', 'NOT_FOUND'). */
  public readonly code: string | undefined;

  /** The original request URL that failed. */
  public readonly requestUrl: string | undefined;

  /** The HTTP method of the failed request. */
  public readonly requestMethod: string | undefined;

  /** Raw response body from the API (for debugging). */
  public readonly rawResponse: unknown;

  /**
   * Creates a PaymanatorError instance.
   *
   * @param {string} message - Human-readable error message.
   * @param {object} details - Error metadata.
   */
  constructor(
    message: string,
    details: {
      statusCode?: number;
      code?: string;
      requestUrl?: string;
      requestMethod?: string;
      rawResponse?: unknown;
    } = {},
  ) {
    super(message);
    this.name = 'PaymanatorError';
    this.statusCode = details.statusCode;
    this.code = details.code;
    this.requestUrl = details.requestUrl;
    this.requestMethod = details.requestMethod;
    this.rawResponse = details.rawResponse;

    // Maintains proper stack trace in V8
    if ((Error as any).captureStackTrace) {
      (Error as any).captureStackTrace(this, PaymanatorError);
    }
  }

  /**
   * Creates a PaymanatorError from an Axios error.
   *
   * @param {AxiosError} error - The Axios error to convert.
   * @returns {PaymanatorError} A structured Paymanator error.
   */
  static fromAxiosError(error: AxiosError<any>): PaymanatorError {
    const responseData = error.response?.data;
    const message =
      responseData?.message ||
      responseData?.error ||
      error.message ||
      'Unknown Paymanator API error';
    const code = responseData?.code || responseData?.error_code;

    return new PaymanatorError(message, {
      statusCode: error.response?.status,
      code,
      requestUrl: error.config?.url,
      requestMethod: error.config?.method?.toUpperCase(),
      rawResponse: responseData,
    });
  }

  /**
   * Returns true if this is a network/timeout error (no response received).
   *
   * @returns {boolean}
   */
  isNetworkError(): boolean {
    return this.statusCode === undefined;
  }

  /**
   * Returns true if this is a client error (4xx).
   *
   * @returns {boolean}
   */
  isClientError(): boolean {
    return this.statusCode !== undefined && this.statusCode >= 400 && this.statusCode < 500;
  }

  /**
   * Returns true if this is a server error (5xx).
   *
   * @returns {boolean}
   */
  isServerError(): boolean {
    return this.statusCode !== undefined && this.statusCode >= 500;
  }
}
