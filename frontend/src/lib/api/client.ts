import { ApiErrorPayload } from '@/types/api';

const DEFAULT_API_URL = 'http://localhost:3000/api';
const DEFAULT_BACKEND_ORIGIN = 'http://localhost:3000';

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL
).replace(/\/+$/, '');

export const BACKEND_ORIGIN = (
  process.env.NEXT_PUBLIC_BACKEND_ORIGIN ||
  API_BASE_URL.replace(/\/api$/, '') ||
  DEFAULT_BACKEND_ORIGIN
).replace(/\/+$/, '');

export class ApiError extends Error {
  readonly statusCode: number;
  readonly error: string;
  readonly messages: string[];
  readonly path?: string;

  constructor(payload: Partial<ApiErrorPayload> & { statusCode: number; fallbackMessage?: string }) {
    const rawMsg = payload.message;
    const messages = Array.isArray(rawMsg)
      ? rawMsg.map((m) => String(m))
      : rawMsg
        ? [String(rawMsg)]
        : [payload.fallbackMessage || 'Request failed'];
    super(messages.join(' • '));
    this.name = 'ApiError';
    this.statusCode = payload.statusCode;
    this.error = payload.error || 'RequestError';
    this.messages = messages;
    this.path = payload.path;
  }
}

export function buildQueryString(
  params?: Record<string, string | number | boolean | null | undefined>,
): string {
  if (!params) return '';
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    searchParams.set(key, String(value));
  }
  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

export function resolveAssetUrl(pathOrUrl?: string | null): string | undefined {
  if (!pathOrUrl) return undefined;
  const trimmed = pathOrUrl.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) return `${BACKEND_ORIGIN}${trimmed}`;
  return `${BACKEND_ORIGIN}/${trimmed}`;
}

export async function parseApiError(response: Response): Promise<ApiError> {
  const fallbackMessage = response.statusText || `HTTP ${response.status}`;
  try {
    const data = (await response.json()) as Partial<ApiErrorPayload>;
    return new ApiError({
      statusCode: data.statusCode ?? response.status,
      error: data.error,
      message: data.message,
      path: data.path,
      fallbackMessage,
    });
  } catch {
    return new ApiError({
      statusCode: response.status,
      fallbackMessage,
    });
  }
}

export interface ApiFetchOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  query?: Record<string, string | number | boolean | null | undefined>;
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { body, query, headers: customHeaders, ...rest } = options;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}${buildQueryString(query)}`;

  const headers = new Headers(customHeaders);
  let serializedBody: BodyInit | undefined;

  if (body instanceof FormData) {
    serializedBody = body;
  } else if (body !== undefined && body !== null) {
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    serializedBody = typeof body === 'string' ? body : JSON.stringify(body);
  }

  const response = await fetch(url, {
    ...rest,
    headers,
    body: serializedBody,
    credentials: 'include',
  });

  if (!response.ok) {
    throw await parseApiError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return (await response.json()) as T;
  }
  return (await response.text()) as unknown as T;
}

export function getErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (err instanceof ApiError) {
    return err.messages[0] || err.message || fallback;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}
