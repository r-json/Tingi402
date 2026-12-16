export interface TimedFetchOptions {
  method?: "GET" | "POST";
  headers?: Record<string, string>;
  body?: string;
  timeoutMs: number;
  timeoutMessage: string;
}

function isAbortLikeError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return error.name === "AbortError" || error.name === "TimeoutError";
}

export async function fetchWithFriendlyTimeout(
  url: string,
  options: TimedFetchOptions
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs);
  try {
    return await fetch(url, {
      method: options.method ?? "POST",
      headers: options.headers,
      body: options.body,
      cache: "no-store",
      signal: controller.signal,
    });
  } catch (error) {
    if (isAbortLikeError(error)) throw new Error(options.timeoutMessage);
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Network hiccup (${detail}). Please click Retry.`);
  } finally {
    clearTimeout(timer);
  }
}

export async function parseJsonResponseSafe<T>(res: Response): Promise<T | null> {
  const text = await res.text().catch(() => "");
  if (!text.trim()) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}
