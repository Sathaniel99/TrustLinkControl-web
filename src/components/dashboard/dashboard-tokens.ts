import type { Tone } from '@/types/dashboard';

export type { Tone };

/**
 * Iconos del panel: un único tono neutro. El color identifica al producto,
 * no a una categoría; el fondo teñido es suave y el texto cumple AA sobre él.
 */
export const iconTileToneStyles: Record<Tone, string> = {
  mint: 'bg-[color-mix(in_srgb,var(--primary)_14%,var(--background))] text-[color:var(--primary-ink)]',
  blue: 'bg-[color-mix(in_srgb,var(--primary)_14%,var(--background))] text-[color:var(--primary-ink)]',
  violet: 'bg-[color-mix(in_srgb,var(--primary)_14%,var(--background))] text-[color:var(--primary-ink)]',
  amber: 'bg-[color-mix(in_srgb,var(--primary)_14%,var(--background))] text-[color:var(--primary-ink)]',
};
