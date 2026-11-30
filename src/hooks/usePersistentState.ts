import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';

/** Clave anterior durante la migración `airdroid-*` → `trustlink-*`. */
const legacyKey = (key: string) => key.replace(/^trustlink\./, 'airdroid.');

/**
 * useState que sobrevive a desmontajes (ventanas exclusivas, cambio de pestaña)
 * y a recargas. Los selects de los paneles dejan de "volver" a su valor inicial.
 */
export function usePersistentState<T>(
  key: string,
  initial: T
): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key) ?? window.localStorage.getItem(legacyKey(key));
      return raw === null ? initial : (JSON.parse(raw) as T);
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Almacenamiento bloqueado (modo privado): el estado sigue funcionando en memoria.
    }
  }, [key, value]);

  return [value, setValue];
}
