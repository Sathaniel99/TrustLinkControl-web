import type { AxiosError } from 'axios';

export class ApiError extends Error {
  readonly status: number;
  readonly payload: unknown;

  constructor(message: string, status = 0, payload: unknown = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}

/** Extrae un mensaje legible de cualquier error de axios. */
export function toApiError(error: AxiosError<{ message?: string; error?: string; detail?: string }>): ApiError {
  const data = error.response?.data;
  const message = data?.message || data?.error || data?.detail || error.message || 'Error de red';
  return new ApiError(message, error.response?.status ?? 0, data ?? null);
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Error desconocido';
}
