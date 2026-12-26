import type { User } from '@/types/auth';

export interface AuthResponse {
  user: User;
  access_token: string;
  refresh_token: string;
  expires_in?: number;
}

export interface RegisterResponse {
  parent_id: string;
}

export interface RefreshResponse {
  access_token: string;
  expires_in?: number;
  user?: User;
}

export interface MeResponse {
  user: User;
}

export interface LogoutResponse {
  ok: boolean;
}

export interface ChangePasswordResponse {
  ok: boolean;
  message: string;
  access_token: string;
  refresh_token: string;
  expires_in: number;
  user: User;
}

export interface UpdateProfileResponse {
  user: User;
}
