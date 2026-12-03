import {
  reservationRecordSchema,
  type ApiErrorResponse,
  type ApiFieldError,
  type ApiResponse,
  type CreateReservationInput,
  type HealthCheckData,
  type ReservationRecord,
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
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...init?.headers,
      },
    });
  } catch (error) {
    // Aborts are the caller's decision (unmount, timeout): let them through.
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    // Anything else is a transport failure: offline, DNS, CORS, refused.
    throw new ApiClientError(0, 'NETWORK_ERROR', 'Unable to reach the server.');
  }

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

  /**
   * POST /api/reservations. The server re-validates the input and returns the
   * persisted record with its authoritative reference code and total.
   */
  async createReservation(
    input: CreateReservationInput,
    signal?: AbortSignal,
  ): Promise<ReservationRecord> {
    const data = await request<unknown>('/api/reservations', {
      method: 'POST',
      body: JSON.stringify(input),
      signal,
    });
    const parsed = reservationRecordSchema.safeParse(data);
    if (!parsed.success) {
      throw new ApiClientError(
        502,
        'INVALID_RESPONSE',
        'The server returned an unexpected reservation payload.',
      );
    }
    return parsed.data;
  },
};
