import { ApiErrorEnvelope, ApiSuccessEnvelope } from '@ethswap/contracts';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000/api/v1';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly requestId: string;
  public readonly details: Array<{ field?: string; message: string }>;

  constructor(
    status: number,
    code: string,
    message: string,
    requestId = 'unknown',
    details: Array<{ field?: string; message: string }> = [],
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.requestId = requestId;
    this.details = details;
  }
}

function getCsrfTokenFromCookie(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith('ethswap_csrf='));
  return match ? decodeURIComponent(match.split('=')[1]) : null;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { skipAuthRefresh?: boolean } = {},
): Promise<ApiSuccessEnvelope<T>> {
  const { skipAuthRefresh, headers: customHeaders, ...rest } = options;
  const method = (rest.method || 'GET').toUpperCase();
  const headers = new Headers(customHeaders);

  if (rest.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrfToken = getCsrfTokenFromCookie();
    if (csrfToken) {
      headers.set('x-csrf-token', csrfToken);
    }
  }

  const url = path.startsWith('http') ? path : `${API_BASE_URL}${path}`;
  const response = await fetch(url, {
    ...rest,
    method,
    headers,
    credentials: 'include', // HttpOnly session cookies — never localStorage
  });

  if (
    response.status === 401 &&
    !skipAuthRefresh &&
    !path.startsWith('/auth/login') &&
    !path.startsWith('/auth/refresh')
  ) {
    const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: getCsrfTokenFromCookie()
        ? { 'x-csrf-token': getCsrfTokenFromCookie()! }
        : undefined,
    });
    if (refreshRes.ok) {
      return apiRequest<T>(path, { ...options, skipAuthRefresh: true });
    }
  }

  const json = await response.json().catch(() => null);

  if (!response.ok) {
    const errPayload = json as ApiErrorEnvelope | null;
    throw new ApiClientError(
      response.status,
      errPayload?.error?.code || 'REQUEST_FAILED',
      errPayload?.error?.message || `Request failed (${response.status})`,
      errPayload?.error?.requestId || 'unknown',
      errPayload?.error?.details || [],
    );
  }

  return json as ApiSuccessEnvelope<T>;
}
