import { useCallback, useEffect, useState } from 'react';
import api from '@/services/http/client';

/** Extrae el mensaje de error de Axios o de una respuesta del servidor. */
export function adminError(error: unknown): string {
  const err = error as { response?: { data?: { error?: unknown } }; message?: unknown } | null;
  const fromServer = err?.response?.data?.error;
  if (typeof fromServer === 'string' && fromServer) return fromServer;
  if (typeof err?.message === 'string' && err.message) return err.message;
  return 'No se pudo completar la operación';
}

/** Carga un recurso de /api/admin y expone recarga manual y errores legibles. */
export function useAdminResource<T>(
  url: string | null,
  validate?: (data: unknown) => data is T,
  normalize?: (data: T) => T
) {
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
        if (!alive) return;
        if (validate && !validate(res.data)) {
          setError('El servidor devolvió datos con un formato inesperado.');
          return;
        }
        setData(normalize ? normalize(res.data) : res.data);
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
  }, [url, tick, validate, normalize]);

  return { data, setData, error, loading, reload };
}
