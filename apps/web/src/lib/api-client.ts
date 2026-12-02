import type {
  ApiErrorResponse,
  ApiFieldError,
  ApiResponse,
  HealthCheckData,
} from '@veyra/shared';
import { webEnv } from './env';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: ApiFieldError[];

  constructor(
    status: number,
    code: string,
    message: string,
    details?: ApiFieldError[],
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${webEnv.apiBaseUrl}${path}`;
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });

  let payload: ApiResponse<T> | null = null;
  try {
    payload = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new ApiClientError(
      response.status,
      'INVALID_RESPONSE',
      'The server returned a non-JSON response.',
    );
  }

  if (!response.ok || !payload.success) {
    const errorPayload = payload as ApiErrorResponse;
    throw new ApiClientError(
      response.status,
      errorPayload.error?.code ?? 'REQUEST_FAILED',
      errorPayload.error?.message ?? 'Request failed.',
      errorPayload.error?.details,
    );
  }

  return payload.data;
}

export const apiClient = {
  getHealth(signal?: AbortSignal): Promise<HealthCheckData> {
    return request<HealthCheckData>('/api/health', {
      method: 'GET',
      signal,
    });
  },
};
