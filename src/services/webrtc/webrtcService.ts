import api from '@/services/http/client';
import { API_ENDPOINTS } from '@/lib/endpoints';

/** Devuelve la configuración ICE (STUN/TURN) del servidor. */
export async function fetchIceServers(): Promise<RTCIceServer[]> {
  const { data } = await api.get<{ ice_servers?: RTCIceServer[] }>(API_ENDPOINTS.webrtc.ice);
  return (data?.ice_servers || []) as RTCIceServer[];
}
