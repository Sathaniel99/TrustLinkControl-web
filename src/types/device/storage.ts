/**
 * Contrato de `storage.stats` consumido por el panel.
 *
 * La APK `11`/`3.4.0` responde con `breakdown` (v2); las versiones legacy
 * (≤ `10`/`3.3.0`) solo envían totales `*_bytes`/`*_count` y `media_available`.
 * Los cuerpos de error mínimos pueden llegar sin `breakdown` ni `total`.
 * Fuente canónica: `TrustLinkControl-server/doc/ingenieria/03-api-y-protocolo.md` §4.9.
 */

export interface StorageBreakdownCategory {
  bytes: number;
  count: number;
  percent: number;
  available: boolean;
}

export interface StorageBreakdownOther {
  bytes: number;
  percent: number;
  available: boolean;
  files_bytes: number;
  files_count: number;
  system_bytes: number;
}

export interface StorageBreakdown {
  images: StorageBreakdownCategory;
  videos: StorageBreakdownCategory;
  audio: StorageBreakdownCategory;
  documents: StorageBreakdownCategory;
  apks: StorageBreakdownCategory;
  /** `other` no incluye `count`; no debe inventarse en la UI. */
  other: StorageBreakdownOther;
}

export interface StoragePermissions {
  manage_all: boolean;
  images: boolean;
  video: boolean;
  audio: boolean;
}

export interface StorageStatsResponse {
  command?: string;
  schema_version?: number;
  /** Estado de `StatFs` en el cable (el snapshot en disco usa `stat_available`). */
  available: boolean;
  total?: number;
  free?: number;
  used?: number;
  percent?: number;
  media_available?: boolean;
  images_bytes?: number;
  images_count?: number;
  videos_bytes?: number;
  videos_count?: number;
  audio_bytes?: number;
  audio_count?: number;
  other_bytes?: number;
  // Campos v2 (ausentes en APK legacy y en cuerpos de error mínimos).
  images_available?: boolean;
  videos_available?: boolean;
  audio_available?: boolean;
  documents_bytes?: number;
  documents_count?: number;
  documents_available?: boolean;
  apks_bytes?: number;
  apks_count?: number;
  apks_available?: boolean;
  other_files_bytes?: number;
  other_files_count?: number;
  other_files_available?: boolean;
  query_available?: boolean;
  system_apps_bytes?: number;
  files_total_bytes?: number;
  files_total_count?: number;
  partial_media_access?: boolean;
  permissions?: StoragePermissions;
  coverage?: 'full' | 'partial';
  breakdown?: StorageBreakdown;
  from_cache?: boolean;
  stale?: boolean;
  refreshing?: boolean;
  computed_at?: number;
  interval_ms?: number;
  warning?: string;
  error?: string;
}

/** Comprueba el formato v2 antes de asumir `breakdown` (APK legacy no lo envía). */
export function hasStorageBreakdown(
  stats: StorageStatsResponse | null | undefined
): stats is StorageStatsResponse & { breakdown: StorageBreakdown } {
  return !!stats && typeof stats.breakdown === 'object' && stats.breakdown !== null;
}
