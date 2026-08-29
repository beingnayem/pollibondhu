const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export class ApiError extends Error {
  error: string;
  code: string;
  status: number;

  constructor(message: string, error: string, code: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.error = error;
    this.code = code;
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  const token = localStorage.getItem('auth_token');

  const headers = new Headers(options.headers);
  const handleHttpErrorGlobally = !headers.has('X-Handle-Error-Locally');
  headers.delete('X-Handle-Error-Locally');
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let errData: { error?: string; detail?: string; code?: string } = {};
    try {
      errData = await response.json();
    } catch {
      // JSON parsing failed, use defaults
    }

    const apiError = new ApiError(
      errData.detail || 'An unexpected error occurred.',
      errData.error || 'Server Error',
      errData.code || 'UNKNOWN_ERROR',
      response.status
    );
    if (handleHttpErrorGlobally && [400, 403, 404, 408, 429, 500, 502, 503, 504].includes(response.status)) {
      window.dispatchEvent(new CustomEvent('pollibondhu:http-error', { detail: { status: response.status } }));
    }
    throw apiError;
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return {} as T;
  }

  return response.json() as Promise<T>;
}

export const apiClient = {
  get: <T>(path: string, options?: RequestInit) =>
    request<T>(path, { method: 'GET', ...options }),

  post: <T>(path: string, body?: unknown, options?: RequestInit) =>
    request<T>(path, {
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body),
      ...options,
    }),

  put: <T>(path: string, body?: unknown, options?: RequestInit) =>
    request<T>(path, {
      method: 'PUT',
      body: body instanceof FormData ? body : JSON.stringify(body),
      ...options,
    }),

  patch: <T>(path: string, body?: unknown, options?: RequestInit) =>
    request<T>(path, {
      method: 'PATCH',
      body: body instanceof FormData ? body : JSON.stringify(body),
      ...options,
    }),

  delete: <T>(path: string, options?: RequestInit) =>
    request<T>(path, { method: 'DELETE', ...options }),
};
