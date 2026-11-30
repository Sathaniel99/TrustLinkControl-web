export interface Paginated<T> {
  total: number;
  limit: number;
  offset: number;
  items?: T[];
}

export interface ApiErrorPayload {
  message?: string;
  error?: string;
  detail?: string;
}
