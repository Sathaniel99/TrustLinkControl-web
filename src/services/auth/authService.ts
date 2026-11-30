import api from '@/services/http/client';
import { API_ENDPOINTS } from '@/lib/endpoints';
import type {
  AuthResponse,
  ChangePasswordResponse,
  RefreshResponse,
  RegisterResponse,
  UpdateProfileResponse,
} from '@/types/api/auth';

export async function login(email: string, password: string): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>(API_ENDPOINTS.auth.login, { email, password });
  return data;
}

export async function register(
  email: string,
  password: string,
  displayName: string
): Promise<RegisterResponse> {
  const { data } = await api.post<RegisterResponse>(API_ENDPOINTS.auth.register, {
    email,
    password,
    display_name: displayName,
  });
  return data;
}

export async function refresh(refreshToken: string): Promise<RefreshResponse> {
  const { data } = await api.post<RefreshResponse>(API_ENDPOINTS.auth.refresh, {
    refresh_token: refreshToken,
  });
  return data;
}

export async function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<ChangePasswordResponse> {
  const { data } = await api.post<ChangePasswordResponse>(API_ENDPOINTS.auth.password, {
    current_password: currentPassword,
    new_password: newPassword,
  });
  return data;
}

export async function updateProfile(displayName: string): Promise<UpdateProfileResponse> {
  const { data } = await api.patch<UpdateProfileResponse>(API_ENDPOINTS.auth.profile, {
    display_name: displayName,
  });
  return data;
}
