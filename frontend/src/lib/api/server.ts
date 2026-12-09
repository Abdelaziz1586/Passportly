import { cookies } from 'next/headers';
import { API_BASE_URL, buildQueryString, parseApiError } from '@/lib/api/client';

const INTERNAL_API_BASE_URL = (
  process.env.API_INTERNAL_URL || API_BASE_URL
).replace(/\/+$/, '');

export interface ServerFetchOptions {
  query?: Record<string, string | number | boolean | null | undefined>;
  revalidate?: number;
  withAuthCookies?: boolean;
}

/**
 * Server-side fetch helper for Dynamic SSR (withAuthCookies=true / cache: 'no-store')
 * and ISR/Static public pages (withAuthCookies=false + revalidate).
 */
export async function serverApiFetch<T>(
  path: string,
  options: ServerFetchOptions = {},
): Promise<T> {
  const { query, revalidate, withAuthCookies = false } = options;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${INTERNAL_API_BASE_URL}${normalizedPath}${buildQueryString(query)}`;

  const headers: Record<string, string> = {};
  if (withAuthCookies) {
    const cookieStore = await cookies();
    const serializedCookies = cookieStore
      .getAll()
      .map((c) => `${c.name}=${c.value}`)
      .join('; ');
    if (serializedCookies) {
      headers.Cookie = serializedCookies;
    }
  }

  const fetchInit: RequestInit & { next?: { revalidate: number } } = {
    method: 'GET',
    headers,
  };

  if (typeof revalidate === 'number') {
    fetchInit.next = { revalidate };
  } else {
    fetchInit.cache = 'no-store';
  }

  const response = await fetch(url, fetchInit);
  if (!response.ok) {
    throw await parseApiError(response);
  }
  return (await response.json()) as T;
}
