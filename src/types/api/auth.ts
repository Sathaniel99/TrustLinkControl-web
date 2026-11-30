import type { User } from '@/types/auth';

export interface AuthResponse {
  user: User;
  access_token: string;
  refresh_token: string;
}

export interface RegisterResponse {
  parent_id: string;
}

export interface RefreshResponse {
  access_token: string;
  user?: User;
}
