import * as crypto from 'crypto';
import { WebhookEvent } from './types';

/** Default tolerance for timestamp validation (5 minutes in seconds). */
const DEFAULT_TOLERANCE_SECONDS = 300;

/**
 * Webhook verification and parsing utilities.
 * Use these to validate that incoming webhooks are genuinely from Paymanator.
 */
export class Webhooks {
  /**
   * Verifies a Paymanator webhook signature.
   *
   * Paymanator signs deliveries with HMAC-SHA256:
   *   signature = HMAC-SHA256(secretKey, "timestamp.body")
   *
   * @param {string} secret - Your product's secret key (same one used for X-API-Key).
   * @param {Record<string, string>} headers - The request headers (needs x-paymanator-signature and x-paymanator-timestamp).
   * @param {string} rawBody - The raw request body as a string.
   * @param {object} [options] - Verification options.
   * @param {number} [options.toleranceSeconds] - Max age of the event in seconds. Defaults to 300 (5 minutes). Set to 0 to disable.
   * @returns {boolean} True if the signature is valid and the event is within the tolerance window.
   */
  static verify(
    secret: string,
    headers: Record<string, string | string[] | undefined>,
    rawBody: string,
    options?: { toleranceSeconds?: number },
  ): boolean {
    const signature = Webhooks._getHeader(headers, 'x-paymanator-signature');
    const timestamp = Webhooks._getHeader(headers, 'x-paymanator-timestamp');

    if (!signature || !timestamp) {
      return false;
    }

    // Replay protection: reject events older than tolerance window
    const tolerance = options?.toleranceSeconds ?? DEFAULT_TOLERANCE_SECONDS;
    if (tolerance > 0) {
      const eventTime = parseInt(timestamp, 10);
      const now = Math.floor(Date.now() / 1000);
      if (isNaN(eventTime) || Math.abs(now - eventTime) > tolerance) {
        return false;
      }
    }

    const signedContent = `${timestamp}.${rawBody}`;
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(signedContent)
      .digest('hex');

    // Use timing-safe comparison to prevent timing attacks
    try {
      return crypto.timingSafeEqual(
        Buffer.from(signature, 'hex'),
        Buffer.from(expectedSignature, 'hex'),
      );
    } catch {
      // Buffer length mismatch = invalid signature
      return false;
    }
  }

  /**
   * Parses a raw webhook body into a typed WebhookEvent.
   * Call this after verifying the signature.
   *
   * @param {string} rawBody - The raw request body as a string.
   * @returns {WebhookEvent} The parsed webhook event.
   * @throws {Error} If the body is not valid JSON.
   */
  static parse(rawBody: string): WebhookEvent {
    return JSON.parse(rawBody) as WebhookEvent;
  }

  /**
   * Convenience method: verify + parse in one call.
   * Throws if signature is invalid or event is too old.
   *
   * @param {string} secret - Your product's secret key.
   * @param {Record<string, string>} headers - The request headers.
   * @param {string} rawBody - The raw request body as a string.
   * @param {object} [options] - Verification options.
   * @param {number} [options.toleranceSeconds] - Max age of the event in seconds. Defaults to 300 (5 minutes). Set to 0 to disable.
   * @returns {WebhookEvent} The parsed and verified webhook event.
   * @throws {Error} If signature verification fails or event is stale.
   */
  static verifyAndParse(
    secret: string,
    headers: Record<string, string | string[] | undefined>,
    rawBody: string,
    options?: { toleranceSeconds?: number },
  ): WebhookEvent {
    if (!Webhooks.verify(secret, headers, rawBody, options)) {
      throw new Error('Invalid Paymanator webhook signature');
    }
    return Webhooks.parse(rawBody);
  }

  /**
   * Extracts a header value, handling case-insensitive lookup and array values.
   *
   * @param {Record<string, string | string[] | undefined>} headers - Request headers.
   * @param {string} name - Header name (lowercase).
   * @returns {string | null} The header value or null.
   */
  private static _getHeader(
    headers: Record<string, string | string[] | undefined>,
    name: string,
  ): string | null {
    const value = headers[name] ?? headers[name.toLowerCase()];
    if (Array.isArray(value)) return value[0] ?? null;
    return value ?? null;
  }
}
