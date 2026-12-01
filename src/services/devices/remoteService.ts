import api from '@/services/http/client';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { REMOTE_SESSIONS_LIMIT } from '@/config/constants';
import type { RemoteSession } from '@/types/family';
import type { RemoteStartResponse } from '@/types/api/device';

export async function startRemoteSession(deviceId: string, accessSessionId?: string): Promise<RemoteStartResponse> {
  const { data } = await api.post<RemoteStartResponse>(API_ENDPOINTS.remote.start, {
    device_id: deviceId,
    client_type: 'web',
    ...(accessSessionId ? { access_session_id: accessSessionId } : {}),
  });
  return data;
}

export async function endRemoteSession(sessionId: string): Promise<void> {
  await api.post(API_ENDPOINTS.remote.end(sessionId));
}

export async function fetchRemoteSessions(): Promise<RemoteSession[]> {
  const { data } = await api.get<{ sessions: RemoteSession[] }>(
    API_ENDPOINTS.remote.list(REMOTE_SESSIONS_LIMIT)
  );
  return data.sessions ?? [];
}
