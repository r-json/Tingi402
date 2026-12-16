export interface TransientRetryOptions {
  maxRetries?: number;
  delayMs?: number;
  shouldRetry?: (error: unknown) => boolean;
}

const TRANSIENT_ERROR_PATTERN =
  /(429|502|503|504|timeout|timed out|aborted|network|fetch failed|econnreset|socket|temporarily unavailable)/i;

export function isTransientTransportError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return TRANSIENT_ERROR_PATTERN.test(message);
}

function normalizeRetryOptions(options?: TransientRetryOptions) {
  return {
    maxRetries: Math.max(0, options?.maxRetries ?? 1),
    delayMs: Math.max(0, options?.delayMs ?? 250),
    shouldRetry: options?.shouldRetry ?? isTransientTransportError,
  };
}

async function waitRetryBackoff(delayMs: number, attempt: number): Promise<void> {
  if (delayMs <= 0) return;
  await new Promise((resolve) => setTimeout(resolve, delayMs * (attempt + 1)));
}

/**
 * Executes an async operation with bounded linear backoff on transient RPC/network failures.
 * Never retries deterministic contract or validation errors unless `shouldRetry` explicitly allows it.
 */
export async function withTransientRetry<T>(
  operation: () => Promise<T>,
  options?: TransientRetryOptions
): Promise<T> {
  const { maxRetries, delayMs, shouldRetry } = normalizeRetryOptions(options);
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt >= maxRetries || !shouldRetry(error)) throw error;
      await waitRetryBackoff(delayMs, attempt);
    }
  }
  throw lastError;
}
