import { env } from '@/config/env';
import { API_ENDPOINTS, fileRangeUrl } from '@/lib/endpoints';

/** Descarga un archivo del dispositivo usando el endpoint con soporte Range. */
export function fileRangeHref(
  deviceId: string,
  token: string | null,
  params: { path?: string; uri?: string; name?: string; size?: number }
): string {
  return fileRangeUrl(env.apiBase, deviceId, token, params);
}

export function apkDownloadUrl(): string {
  return `${env.apiBase}${API_ENDPOINTS.download.apk}`;
}
