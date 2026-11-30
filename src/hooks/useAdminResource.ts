import { useCallback, useEffect, useState } from 'react';
import api from '@/services/http/client';

/** Carga un recurso de /api/admin y expone recarga manual y errores legibles. */
export function useAdminResource<T>(url: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  const reload = useCallback(() => setTick((value) => value + 1), []);

  useEffect(() => {
    if (!url) {
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    setError('');
    api
      .get<T>(url)
      .then((res) => {
        if (alive) setData(res.data);
      })
      .catch((err) => {
        if (alive) setError(err.response?.data?.error || err.message || 'No se pudo cargar la información');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [url, tick]);

  return { data, setData, error, loading, reload };
}

export function adminError(error: unknown): string {
  const err = error as { response?: { data?: { error?: string } }; message?: string };
  return err.response?.data?.error || err.message || 'No se pudo completar la acción';
}
