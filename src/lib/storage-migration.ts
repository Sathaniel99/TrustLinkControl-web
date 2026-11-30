/**
 * Migración única de claves `airdroid-*` a `trustlink-*` en localStorage.
 *
 * Se ejecuta como efecto de módulo antes de que los stores se creen (main.tsx
 * lo importa en primer lugar), de modo que la sesión, el tema y las
 * preferencias de los paneles sobrevivan al renombrado. La clave nueva gana
 * siempre si ya existía; la antigua se elimina después de copiarla.
 */

const LEGACY_PREFIX = 'airdroid';
const CURRENT_PREFIX = 'trustlink';

export function migrateLegacyStorage(): number {
  let migrated = 0;
  try {
    for (const legacyKey of Object.keys(window.localStorage)) {
      if (!legacyKey.startsWith(LEGACY_PREFIX)) continue;

      const currentKey = `${CURRENT_PREFIX}${legacyKey.slice(LEGACY_PREFIX.length)}`;
      if (currentKey === legacyKey || window.localStorage.getItem(currentKey) !== null) continue;

      const value = window.localStorage.getItem(legacyKey);
      if (value === null) continue;

      window.localStorage.setItem(currentKey, value);
      window.localStorage.removeItem(legacyKey);
      migrated += 1;
    }
  } catch {
    // Almacenamiento bloqueado: la app sigue funcionando en memoria.
  }
  return migrated;
}

migrateLegacyStorage();
