import { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';

/**
 * Configuration for the retry mechanism.
 */
export interface RetryConfig {
  /** Maximum number of retry attempts. Defaults to 3. */
  maxRetries: number;
  /** Initial delay in ms before first retry. Defaults to 300. */
  initialDelayMs: number;
  /** Multiplier applied to delay after each attempt. Defaults to 2. */
  backoffFactor: number;
  /** Maximum delay in ms between retries. Defaults to 10000. */
  maxDelayMs: number;
  /** HTTP status codes that trigger a retry. Defaults to [408, 429, 500, 502, 503, 504]. */
  retryableStatusCodes: number[];
}

/** Default retry configuration. */
export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  initialDelayMs: 300,
  backoffFactor: 2,
  maxDelayMs: 10000,
  retryableStatusCodes: [408, 429, 500, 502, 503, 504],
};

declare module 'axios' {
  interface AxiosRequestConfig {
    /** When true, the retry interceptor never retries this request. */
    noRetry?: boolean;
  }
}

/** Extended config interface to track retry state on requests. */
interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  __retryCount?: number;
  __retryConfig?: RetryConfig;
}

/**
 * Attaches retry-with-exponential-backoff interceptor to an Axios instance.
 * Only retries on network errors and configured status codes.
 * Does NOT retry on 4xx client errors (except 408 and 429).
 *
 * @param {AxiosInstance} http - The Axios instance to attach retry logic to.
 * @param {Partial<RetryConfig>} [config] - Optional retry configuration overrides.
 */
export function attachRetryInterceptor(
  http: AxiosInstance,
  config?: Partial<RetryConfig>,
): void {
  const retryConfig: RetryConfig = { ...DEFAULT_RETRY_CONFIG, ...config };

  http.interceptors.response.use(undefined, async (error: AxiosError) => {
    const axiosConfig = error.config as RetryableRequestConfig | undefined;

    if (!axiosConfig) {
      return Promise.reject(error);
    }

    if (axiosConfig.noRetry) {
      return Promise.reject(error);
    }

    // Initialize retry state
    axiosConfig.__retryCount = axiosConfig.__retryCount ?? 0;
    axiosConfig.__retryConfig = retryConfig;

    const shouldRetry = _isRetryable(error, retryConfig);
    const hasAttemptsLeft = axiosConfig.__retryCount < retryConfig.maxRetries;

    if (!shouldRetry || !hasAttemptsLeft) {
      return Promise.reject(error);
    }

    axiosConfig.__retryCount += 1;

    const delay = _calculateDelay(
      axiosConfig.__retryCount,
      retryConfig,
      error,
    );

    await _sleep(delay);

    return http.request(axiosConfig);
  });
}

/**
 * Determines if the failed request is retryable.
 *
 * @param {AxiosError} error - The Axios error.
 * @param {RetryConfig} config - Retry configuration.
 * @returns {boolean} True if the request should be retried.
 */
function _isRetryable(error: AxiosError, config: RetryConfig): boolean {
  // Network errors (no response) are always retryable
  if (!error.response) {
    return true;
  }

  // Only retry specific status codes
  return config.retryableStatusCodes.includes(error.response.status);
}

/**
 * Calculates the delay before the next retry attempt.
 * Uses exponential backoff with jitter. Respects Retry-After header for 429s.
 *
 * @param {number} attempt - Current attempt number (1-based).
 * @param {RetryConfig} config - Retry configuration.
 * @param {AxiosError} error - The error (for Retry-After header extraction).
 * @returns {number} Delay in milliseconds.
 */
function _calculateDelay(
  attempt: number,
  config: RetryConfig,
  error: AxiosError,
): number {
  // Respect Retry-After header for 429 rate limits
  if (error.response?.status === 429) {
    const retryAfter = error.response.headers['retry-after'];
    if (retryAfter) {
      const seconds = parseInt(retryAfter, 10);
      if (!isNaN(seconds)) {
        return Math.min(seconds * 1000, config.maxDelayMs);
      }
    }
  }

  // Exponential backoff: initialDelay * backoffFactor^(attempt-1)
  const exponentialDelay =
    config.initialDelayMs * Math.pow(config.backoffFactor, attempt - 1);

  // Add jitter (±25%) to prevent thundering herd
  const jitter = exponentialDelay * 0.25 * (Math.random() * 2 - 1);

  return Math.min(exponentialDelay + jitter, config.maxDelayMs);
}

/**
 * Sleeps for a given number of milliseconds.
 *
 * @param {number} ms - Milliseconds to sleep.
 * @returns {Promise<void>}
 */
function _sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
