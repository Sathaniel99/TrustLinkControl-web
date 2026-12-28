import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { User } from '@/types/auth';

const mocks = vi.hoisted(() => ({
  ensureFreshToken: vi.fn<(...args: unknown[]) => Promise<string | null>>(),
  me: vi.fn<(...args: unknown[]) => Promise<User>>(),
  notifySuccess: vi.fn(),
  notifyWarning: vi.fn(),
}));

vi.mock('@/services/http/client', () => ({
  ensureFreshToken: mocks.ensureFreshToken,
  refreshAccessToken: mocks.ensureFreshToken,
}));
vi.mock('@/services/auth/authService', () => ({ me: mocks.me }));
vi.mock('@/lib/notifications', () => ({
  notify: { success: mocks.notifySuccess, warning: mocks.notifyWarning },
}));

import ProtectedRoute from '@/app/guards/ProtectedRoute';
import { sessionKeepAlive } from '@/services/auth/keepAlive';
import { getSessionStatus, resetSessionStatus } from '@/services/auth/sessionStatus';
import { useAuthStore } from '@/store/auth';

const demoUser: User = {
  id: 'u-1',
  email: 'tutor@example.com',
  parent_id: 'PRNT-1',
  display_name: 'Tutor',
  role: 'usuario',
  is_pro: false,
  is_active: true,
  created_at: '2026-01-01T00:00:00.000Z',
};

function renderProtectedRoute() {
  return render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<div>Panel familiar</div>} />
        </Route>
        <Route path="/login" element={<div>Login</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('resiliencia de sesión', () => {
  beforeEach(async () => {
    vi.useRealTimers();
    localStorage.clear();
    useAuthStore.getState().logout();
    await useAuthStore.persist.rehydrate();
    resetSessionStatus();
    mocks.ensureFreshToken.mockReset();
    mocks.me.mockReset();
    mocks.notifySuccess.mockClear();
    mocks.notifyWarning.mockClear();
  });

  it('no redirige a /login si el access caducó pero hay refresh token', async () => {
    useAuthStore.getState().setSession(demoUser, 'access-1', 'refresh-1', 600);
    useAuthStore.setState({ expiresAt: Date.now() - 1_000 });
    await useAuthStore.persist.rehydrate();

    renderProtectedRoute();
    expect(screen.getByRole('status', { name: 'Comprobando sesión' })).toBeInTheDocument();
    expect(screen.queryByText('Login')).not.toBeInTheDocument();
  });

  it('redirige a /login si no hay ni access vigente ni refresh token', async () => {
    useAuthStore.getState().setSession(demoUser, 'access-1', '', 600);
    useAuthStore.setState({ expiresAt: Date.now() - 1_000 });
    await useAuthStore.persist.rehydrate();

    renderProtectedRoute();
    expect(await screen.findByText('Login')).toBeInTheDocument();
  });

  it('renueva y verifica la sesión con la acción manual', async () => {
    useAuthStore.getState().setSession(demoUser, 'access-1', 'refresh-1', 600);
    mocks.ensureFreshToken.mockResolvedValue('access-1');
    mocks.me.mockResolvedValue({ ...demoUser, display_name: 'Tutor actualizado' });

    expect(await sessionKeepAlive()).toBe(true);
    expect(mocks.me).toHaveBeenCalledTimes(1);
    expect(getSessionStatus().connectivity).toBe('online');
    expect(useAuthStore.getState().user?.display_name).toBe('Tutor actualizado');
    expect(mocks.notifySuccess).toHaveBeenCalledTimes(1);
  });

  it('mantiene la sesión y avisa si la verificación manual no alcanza al servidor', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(Date.now() + 10_000));
    useAuthStore.getState().setSession(demoUser, 'access-1', 'refresh-1', 600);
    mocks.ensureFreshToken.mockResolvedValue(null);

    expect(await sessionKeepAlive()).toBe(false);
    expect(getSessionStatus().connectivity).toBe('degraded');
    expect(useAuthStore.getState().refreshToken).toBe('refresh-1');
    expect(mocks.notifyWarning).toHaveBeenCalledTimes(1);
  });
});
