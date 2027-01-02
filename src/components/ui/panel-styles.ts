/**
 * Escala compartida de tarjetas entre el panel y la administración.
 * Un solo lugar para radio, espaciado y superficie; sin sombras decorativas.
 */
export const panelCardClass = 'min-w-0 rounded-xl border border-border bg-card shadow-sm dark:shadow-none';
export const panelCardHeaderClass = 'flex min-h-14 flex-row items-center justify-between gap-3 px-4 pb-2! pt-0';
export const panelCardContentClass = 'px-4 pb-4 pt-3';

/** Gradiente azul muy sutil para las tarjetas de administración. */
export const adminCardGradientClass = 'bg-linear-to-br from-[color-mix(in_srgb,var(--primary)_8%,var(--card))] to-card dark:from-[color-mix(in_srgb,var(--primary)_10%,var(--card))]';
