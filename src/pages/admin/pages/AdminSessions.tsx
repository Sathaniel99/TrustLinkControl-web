import { useState } from 'react';
import { PhoneOff } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AdminError, AdminLoading, AdminPanel, EmptyAdmin, Pagination } from '@/pages/admin/components/AdminUI';
import { useAdminResource, adminError } from '@/hooks/useAdminResource';
import api from '@/services/http/client';
import { formatDate, formatDuration } from '@/lib/format';
import { API_ENDPOINTS } from '@/lib/endpoints';
import type { AdminSession } from '@/types/admin';
import { isValidSessionsResponse } from '@/pages/admin/lib/adminResponse';

type SessionsResponse = { sessions: AdminSession[]; total: number; limit: number; offset: number };
const LIMIT = 25;

export default function AdminSessions() {
  const [activeOnly, setActiveOnly] = useState(true);
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState('');
  const [actionError, setActionError] = useState('');

  const query = new URLSearchParams({ limit: String(LIMIT), offset: String(offset) });
  if (activeOnly) query.set('active', 'true');
  const { data, setData, error, loading, reload } = useAdminResource<SessionsResponse>(`${API_ENDPOINTS.admin.sessions}?${query}`, isValidSessionsResponse);

  const end = async (session: AdminSession) => {
    if (!window.confirm(`¿Finalizar la sesión de ${session.user_email} en ${session.device_name || session.device_id}?`)) return;
    setBusy(session.id);
    setActionError('');
    try {
      const res = await api.post<{ duration_sec: number }>(API_ENDPOINTS.admin.endSession(session.id));
      if (activeOnly) {
        setData((current) => current ? { ...current, sessions: current.sessions.filter((s) => s.id !== session.id), total: Math.max(0, current.total - 1) } : current);
      } else {
        setData((current) => current ? {
          ...current,
          sessions: current.sessions.map((s) => (s.id === session.id ? { ...s, ended_at: new Date().toISOString(), duration_sec: res.data.duration_sec } : s)),
        } : current);
      }
    } catch (err) {
      setActionError(adminError(err));
      reload();
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {actionError && <AdminError message={actionError} />}
      <AdminPanel
        title="Sesiones remotas"
        description="Conexiones registradas con los dispositivos"
        action={
          <Button variant={activeOnly ? 'default' : 'outline'} size="sm" onClick={() => { setActiveOnly(!activeOnly); setOffset(0); }}>
            {activeOnly ? 'Mostrando activas' : 'Mostrar solo activas'}
          </Button>
        }
      >
        {loading && !data ? <AdminLoading /> : error && !data ? <AdminError message={error} /> : !data || data.sessions.length === 0 ? <EmptyAdmin>No hay sesiones para mostrar.</EmptyAdmin> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                <tr><th className="py-2 pr-3">Usuario</th><th className="py-2 pr-3">Dispositivo</th><th className="py-2 pr-3">Cliente</th><th className="py-2 pr-3">Inicio</th><th className="py-2 pr-3">Duración</th><th className="py-2 pr-3">Estado</th><th className="py-2">Acción</th></tr>
              </thead>
              <tbody>
                {data.sessions.map((session) => (
                  <tr key={session.id} className="border-b border-border/70 last:border-b-0">
                    <td className="py-[10px] pr-3">{session.user_email}</td>
                    <td className="py-[10px] pr-3"><div className="flex flex-col"><span className="text-foreground">{session.device_name || 'Sin nombre'}</span><span className="font-mono text-xs text-muted-foreground">{session.hardware_id}</span></div></td>
                    <td className="py-[10px] pr-3 text-muted-foreground">{session.client_type || '—'}</td>
                    <td className="py-[10px] pr-3 text-muted-foreground">{formatDate(session.started_at)}</td>
                    <td className="py-[10px] pr-3 text-muted-foreground">{session.duration_sec != null ? formatDuration(session.duration_sec) : '—'}</td>
                    <td className="py-[10px] pr-3"><Badge variant={session.ended_at ? 'secondary' : 'success'}>{session.ended_at ? 'Finalizada' : 'Activa'}</Badge></td>
                    <td className="py-[10px]"><Button variant="outline" size="sm" disabled={!!session.ended_at || busy === session.id} onClick={() => end(session)}><PhoneOff size={14} /> Finalizar</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pagination offset={data.offset} limit={data.limit} total={data.total} onPrev={() => setOffset(Math.max(0, offset - LIMIT))} onNext={() => setOffset(offset + LIMIT)} />}
      </AdminPanel>
    </div>
  );
}
