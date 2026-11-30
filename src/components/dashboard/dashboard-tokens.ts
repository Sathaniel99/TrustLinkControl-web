export type { Tone } from '@/types/dashboard';
import type { Tone } from '@/types/dashboard';

export const toneStyles: Record<Tone, string> = {
  mint: 'bg-[color-mix(in_srgb,var(--primary)_17%,var(--background))] text-[color:var(--primary)]',
  blue: 'bg-[color-mix(in_srgb,var(--chart-2)_17%,var(--background))] text-[color:var(--chart-2)]',
  violet: 'bg-[color-mix(in_srgb,var(--chart-3)_17%,var(--background))] text-[color:var(--chart-3)]',
  amber: 'bg-[color-mix(in_srgb,var(--chart-4)_17%,var(--background))] text-[color:var(--chart-4)]',
};
