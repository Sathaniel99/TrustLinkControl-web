import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OverviewStoragePanel } from '@/pages/dashboard/pages/OverviewSection';
import type { StorageAnalyticsState } from '@/hooks/useStorageAnalytics';
import type { Device } from '@/store/devices';
import type { StorageBreakdown, StorageStatsResponse } from '@/types/device/storage';
import { formatBytes } from '@/services/device/commands';

const GB = 1024 ** 3;

const device: Device = {
  id: 'dev-1',
  name: 'Teléfono de prueba',
  brand: null,
  model: null,
  manufacturer: null,
  android_version: null,
  sdk_level: null,
  app_version: '3.4.0',
  status: 'active',
  online: true,
  last_seen_at: null,
  battery_level: 80,
  charging: false,
  linked_at: '2026-01-01T00:00:00.000Z',
  is_minor: false,
};

function makeBreakdown(overrides: Partial<StorageBreakdown> = {}): StorageBreakdown {
  return {
    images: { bytes: 1 * GB, count: 10, percent: 16.7, available: true },
    videos: { bytes: 2 * GB, count: 2, percent: 33.3, available: true },
    audio: { bytes: 512 * 1024 * 1024, count: 5, percent: 8.3, available: true },
    documents: { bytes: 256 * 1024 * 1024, count: 3, percent: 4.2, available: true },
    apks: { bytes: 256 * 1024 * 1024, count: 1, percent: 4.2, available: true },
    other: {
      bytes: 2 * GB,
      percent: 33.3,
      available: true,
      files_bytes: 512 * 1024 * 1024,
      files_count: 7,
      system_bytes: 1.5 * GB,
    },
    ...overrides,
  };
}

function makeV2(overrides: Partial<StorageStatsResponse> = {}): StorageStatsResponse {
  return {
    command: 'storage.stats',
    schema_version: 1,
    available: true,
    total: 10 * GB,
    free: 4 * GB,
    used: 6 * GB,
    percent: 60,
    media_available: true,
    images_bytes: 1 * GB,
    images_count: 10,
    videos_bytes: 2 * GB,
    videos_count: 2,
    audio_bytes: 512 * 1024 * 1024,
    audio_count: 5,
    other_bytes: 2 * GB,
    images_available: true,
    videos_available: true,
    audio_available: true,
    documents_bytes: 256 * 1024 * 1024,
    documents_count: 3,
    documents_available: true,
    apks_bytes: 256 * 1024 * 1024,
    apks_count: 1,
    apks_available: true,
    other_files_bytes: 512 * 1024 * 1024,
    other_files_count: 7,
    other_files_available: true,
    query_available: true,
    system_apps_bytes: 1.5 * GB,
    files_total_bytes: 4 * GB,
    files_total_count: 28,
    partial_media_access: false,
    permissions: { manage_all: true, images: true, video: true, audio: true },
    coverage: 'full',
    breakdown: makeBreakdown(),
    from_cache: true,
    stale: false,
    refreshing: false,
    computed_at: Date.now() - 120_000,
    interval_ms: 1_800_000,
    ...overrides,
  };
}

function renderPanel(
  stats: StorageStatsResponse | null,
  overrides: Partial<StorageAnalyticsState> = {},
  selectedDevice: Device | null = device
) {
  const refresh = vi.fn();
  const onNavigate = vi.fn();
  const analytics: StorageAnalyticsState = {
    stats,
    loading: false,
    refreshing: false,
    error: null,
    canSend: true,
    refresh,
    ...overrides,
  };
  render(
    <OverviewStoragePanel
      selectedDevice={selectedDevice ?? undefined}
      analytics={analytics}
      onNavigate={onNavigate}
    />
  );
  return { refresh, onNavigate };
}

function rowText(label: string) {
  return screen.getByText(label).textContent ?? '';
}

describe('OverviewStoragePanel', () => {
  afterEach(() => {
    cleanup();
  });

  it('muestra la respuesta v2 real con desglose, antigüedad e indicadores sin MockDataBadge', () => {
    const { refresh } = renderPanel(makeV2());

    expect(screen.getByText('Almacenamiento')).toBeInTheDocument();
    expect(screen.queryByTitle(/Dato local de prueba/)).not.toBeInTheDocument();
    expect(screen.queryByText('Datos de prueba')).not.toBeInTheDocument();
    expect(screen.getByText(formatBytes(6 * GB))).toBeInTheDocument();
    expect(screen.getByText(`de ${formatBytes(10 * GB)} utilizados`)).toBeInTheDocument();
    expect(screen.getByText(`Libre: ${formatBytes(4 * GB)}`)).toBeInTheDocument();
    expect(screen.getByText('En caché')).toBeInTheDocument();
    expect(screen.getByText(/Calculado hace 2 min/)).toBeInTheDocument();

    expect(rowText('Imágenes')).toContain(formatBytes(1 * GB));
    expect(rowText('Imágenes')).toContain('10');
    expect(rowText('Vídeos')).toContain(formatBytes(2 * GB));
    expect(rowText('Audio')).toContain(formatBytes(512 * 1024 * 1024));
    expect(rowText('Documentos')).toContain(formatBytes(256 * 1024 * 1024));
    expect(rowText('APKs')).toContain(formatBytes(256 * 1024 * 1024));
    expect(rowText('Otros')).toContain(formatBytes(2 * GB));
    expect(rowText('Otros')).not.toContain('·');

    const button = screen.getByRole('button', { name: 'Actualizar almacenamiento' });
    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('muestra «Acceso parcial» en imágenes y vídeos y avisa siempre de cobertura parcial', () => {
    const breakdown = makeBreakdown({
      images: { bytes: 0, count: 0, percent: 0, available: false },
      videos: { bytes: 0, count: 0, percent: 0, available: false },
      audio: { bytes: 0, count: 0, percent: 0, available: false },
    });
    renderPanel(makeV2({
      partial_media_access: true,
      coverage: 'partial',
      media_available: false,
      breakdown,
    }));

    expect(rowText('Imágenes')).toContain('Acceso parcial');
    expect(rowText('Vídeos')).toContain('Acceso parcial');
    expect(rowText('Audio')).toContain('Sin permiso');
    expect(screen.getByText(/Cobertura parcial/)).toBeInTheDocument();
    expect(screen.getByText(/Acceso parcial a fotos y vídeos/)).toBeInTheDocument();
    expect(screen.queryByText(/0 B/)).not.toBeInTheDocument();
  });

  it('nunca pinta 0 B cuando una categoría tiene available=false', () => {
    const unavailable = { bytes: 0, count: 0, percent: 0, available: false };
    const breakdown = makeBreakdown({
      images: unavailable,
      videos: unavailable,
      audio: unavailable,
      documents: unavailable,
      apks: unavailable,
      other: { bytes: 0, percent: 0, available: false, files_bytes: 0, files_count: 0, system_bytes: 0 },
    });
    renderPanel(makeV2({
      partial_media_access: false,
      media_available: false,
      breakdown,
    }));

    expect(rowText('Imágenes')).toContain('Sin permiso');
    expect(rowText('Vídeos')).toContain('Sin permiso');
    expect(rowText('Audio')).toContain('Sin permiso');
    expect(rowText('Documentos')).toContain('—');
    expect(rowText('APKs')).toContain('—');
    expect(rowText('Otros')).toContain('—');
    expect(screen.queryByText(/0 B/)).not.toBeInTheDocument();
  });

  it('muestra used/free de StatFs y aviso cuando query_available=false', () => {
    const unavailable = { bytes: 0, count: 0, percent: 0, available: false };
    const breakdown = makeBreakdown({
      images: unavailable,
      videos: unavailable,
      audio: unavailable,
      documents: unavailable,
      apks: unavailable,
      other: { bytes: 0, percent: 0, available: false, files_bytes: 0, files_count: 0, system_bytes: 0 },
    });
    renderPanel(makeV2({
      query_available: false,
      media_available: false,
      warning: 'MediaStore no disponible o consulta fallida',
      breakdown,
    }));

    expect(screen.getByText(formatBytes(6 * GB))).toBeInTheDocument();
    expect(screen.getByText(`Libre: ${formatBytes(4 * GB)}`)).toBeInTheDocument();
    expect(screen.getByText('MediaStore no disponible o consulta fallida')).toBeInTheDocument();
    expect(rowText('Imágenes')).toContain('—');
    expect(rowText('Otros')).toContain('—');
    expect(screen.queryByText(/0 B/)).not.toBeInTheDocument();
  });

  it('trata available=false sin breakdown ni total como error y nunca como 0 B', () => {
    renderPanel({
      command: 'storage.stats',
      schema_version: 1,
      available: false,
      error: 'No se pudo calcular el almacenamiento',
      from_cache: false,
      computed_at: 0,
      stale: true,
      refreshing: false,
      interval_ms: 1_800_000,
    });

    expect(screen.getByText('No se pudo calcular el almacenamiento')).toBeInTheDocument();
    expect(screen.queryByText(/0 B/)).not.toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('muestra el error de transporte sin estadísticas y permite reintentar con Actualizar', () => {
    const { refresh } = renderPanel(null, {
      error: 'El dispositivo está desconectado',
      canSend: true,
    });

    expect(screen.getByText('El dispositivo está desconectado')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Actualizar almacenamiento' }));
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('tolera la respuesta legacy sin breakdown y advierte de actualización y falsos 0 B', () => {
    renderPanel({
      command: 'storage.stats',
      available: true,
      total: 10 * GB,
      free: 4 * GB,
      used: 6 * GB,
      percent: 60,
      media_available: true,
      images_bytes: 0,
      images_count: 0,
      videos_bytes: 2 * GB,
      videos_count: 2,
      audio_bytes: 512 * 1024 * 1024,
      audio_count: 5,
      other_bytes: 1 * GB,
    });

    expect(screen.getByText('Actualiza la APK en el teléfono para ver documentos y APKs')).toBeInTheDocument();
    expect(screen.getByText(/un valor 0 B puede deberse a falta de permiso/)).toBeInTheDocument();
    expect(rowText('Fotos')).toContain('0 B');
    expect(rowText('Vídeos')).toContain(formatBytes(2 * GB));
    expect(rowText('Audio')).toContain(formatBytes(512 * 1024 * 1024));
    expect(rowText('Otros')).toContain(formatBytes(1 * GB));
    expect(screen.queryByText('Documentos')).not.toBeInTheDocument();
    expect(screen.queryByText('APKs')).not.toBeInTheDocument();
  });

  it('en legacy con media_available=false usa Sin permiso y no pinta other_bytes:-1 como 0 B', () => {
    renderPanel({
      command: 'storage.stats',
      available: true,
      total: 10 * GB,
      free: 4 * GB,
      used: 6 * GB,
      percent: 60,
      media_available: false,
      images_bytes: 0,
      images_count: 0,
      videos_bytes: 0,
      videos_count: 0,
      audio_bytes: 0,
      audio_count: 0,
      other_bytes: -1,
    });

    expect(screen.getByText('Actualiza la APK en el teléfono para ver documentos y APKs')).toBeInTheDocument();
    expect(rowText('Fotos')).toContain('Sin permiso');
    expect(rowText('Vídeos')).toContain('Sin permiso');
    expect(rowText('Audio')).toContain('Sin permiso');
    expect(rowText('Otros')).toContain('—');
    expect(screen.queryByText(/un valor 0 B/)).not.toBeInTheDocument();
    expect(screen.queryByText(/0 B/)).not.toBeInTheDocument();
  });

  it('muestra indicadores stale/refreshing y deshabilita Actualizar sin conexión o mientras refresca', () => {
    renderPanel(makeV2({ stale: true, refreshing: true }), { refreshing: true, canSend: true });
    expect(screen.getByText('Desactualizado')).toBeInTheDocument();
    expect(screen.getByText('Actualizando…')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Actualizar almacenamiento' })).toBeDisabled();
    cleanup();

    renderPanel(makeV2(), { canSend: false });
    expect(screen.getByRole('button', { name: 'Actualizar almacenamiento' })).toBeDisabled();
    expect(screen.getByText(/El dispositivo está desconectado; se muestran los últimos datos recibidos/)).toBeInTheDocument();
  });

  it('muestra empty state sin dispositivo y cuando el dispositivo está offline', () => {
    renderPanel(null, { canSend: false }, null);
    expect(screen.getByText('Selecciona un dispositivo para consultar su almacenamiento.')).toBeInTheDocument();
    cleanup();

    renderPanel(null, { canSend: false }, { ...device, online: false });
    expect(screen.getByText('El dispositivo está desconectado.')).toBeInTheDocument();
  });
});
