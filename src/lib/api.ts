// Load once per page visit; refreshing picks up changes without rebuilding.
let configPromise: Promise<string> | undefined;

export class ApiError extends Error {
  readonly status: number;
  // True for transient failures (network, firewall challenge, 429/5xx) that are worth one more try.
  readonly retryable: boolean;

  constructor(message: string, status: number, retryable = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.retryable = retryable;
  }
}

// A failed request is not evidence that published content has been removed.
export function isMissingContentError(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 404 || error.status === 410);
}

async function getApiBaseUrl(): Promise<string> {
  const developmentUrl = import.meta.env.DEV ? import.meta.env.VITE_API_URL : undefined;
  if (developmentUrl?.trim()) return developmentUrl.trim().replace(/\/+$/, '');

  configPromise ??= fetch('/config.json', { cache: 'no-store' })
    .then(async (response) => {
      if (!response.ok) throw new Error('No se pudo cargar config.json.');
      const config = await response.json();
      const value = typeof config.apiUrl === 'string' ? config.apiUrl.trim() : '';
      const url = new URL(value);
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
        throw new Error('La URL del backend en config.json no es valida.');
      }
      return value.replace(/\/+$/, '');
    })
    .catch((error) => {
      configPromise = undefined;
      throw error;
    });
  return configPromise;
}

// Responses the server may recover from on its own (rate limit, firewall, outage).
const RETRYABLE_STATUS = new Set([408, 425, 429, 500, 502, 503, 504]);
const RETRY_DELAY_MS = 1500;
// Identical GETs share one network request and are reused briefly, so remounts,
// StrictMode and back/forward navigation do not hit the API host again.
const RESPONSE_CACHE_MS = 60_000;
const responseCache = new Map<string, { expires: number; value: unknown }>();
const inFlight = new Map<string, Promise<unknown>>();

function friendlyMessage(): string {
  const spanish = typeof document !== 'undefined' && document.documentElement.lang.toLowerCase().startsWith('es');
  return spanish
    ? 'No pudimos cargar la informacion en este momento. Intenta de nuevo en unos segundos.'
    : 'We could not load this content right now. Please try again in a few seconds.';
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

function abortError(): DOMException {
  return new DOMException('The operation was aborted.', 'AbortError');
}

// Parses JSON without trusting the status code: a firewall challenge (Imunify360
// "One moment, please...") answers with an HTML page instead of JSON.
async function readJson(response: Response): Promise<{ ok: true; value: unknown } | { ok: false }> {
  const text = await response.text().catch(() => '');
  if (!text.trim()) return { ok: true, value: {} };
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}

async function send(url: string, options: RequestInit): Promise<unknown> {
  // A Content-Type header on a GET turns it into a CORS "non-simple" request,
  // which costs an extra OPTIONS preflight to the API host. Only send it with a body.
  const hasJsonBody = options.body != null && !(options.body instanceof FormData);
  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers: {
        Accept: 'application/json',
        ...(hasJsonBody ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new ApiError(friendlyMessage(), 0, true);
  }

  const parsed = await readJson(response);
  const status = response.status;
  if (!response.ok) {
    const blocked = status === 403 || status === 429 || status >= 500;
    if (!parsed.ok || blocked) {
      throw new ApiError(blocked ? friendlyMessage() : 'No se pudo completar la solicitud.', status, RETRYABLE_STATUS.has(status));
    }
    const payload = parsed.value as { errors?: Record<string, unknown>; message?: string } | null;
    const validationErrors = payload?.errors ? Object.values(payload.errors).flat().join(' ') : '';
    throw new ApiError(validationErrors || payload?.message || 'No se pudo completar la solicitud.', status);
  }

  // HTTP 200 with HTML (bot challenge, captive portal): never hand it to the page as data.
  if (!parsed.ok) throw new ApiError(friendlyMessage(), 503, true);
  return parsed.value;
}

async function getWithRetry(url: string, headers: HeadersInit | undefined): Promise<unknown> {
  try {
    return await send(url, { headers });
  } catch (error) {
    if (!(error instanceof ApiError) || !error.retryable) throw error;
    // One delayed retry only: hammering a firewall that is challenging us makes it worse.
    await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS + Math.random() * 500));
    return send(url, { headers });
  }
}

function withSignal<T>(promise: Promise<T>, signal?: AbortSignal | null): Promise<T> {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(abortError());
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(abortError());
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort));
  });
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const API_BASE_URL = await getApiBaseUrl();
  const url = `${API_BASE_URL}${path}`;
  const method = (options.method || 'GET').toUpperCase();
  if (method !== 'GET' || options.body != null) return (await send(url, options)) as T;

  const cached = responseCache.get(url);
  if (cached && cached.expires > Date.now()) return cached.value as T;

  let shared = inFlight.get(url);
  if (!shared) {
    shared = getWithRetry(url, options.headers)
      .then((value) => {
        responseCache.set(url, { expires: Date.now() + RESPONSE_CACHE_MS, value });
        return value;
      })
      .finally(() => inFlight.delete(url));
    inFlight.set(url, shared);
  }
  return (await withSignal(shared, options.signal)) as T;
}

