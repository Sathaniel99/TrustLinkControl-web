import { cn } from '@/lib/utils';
import { useThemeStore } from '@/store/theme';

type Props = {
  /** Muestra solo el icono, para la sidebar colapsada. */
  iconOnly?: boolean;
  className?: string;
};

/** Marca de TrustLink Control: wordmark completo o icono suelto según el tema activo. */
export function BrandLogo({ iconOnly = false, className }: Props) {
  const theme = useThemeStore((state) => state.theme);
  const base = import.meta.env.BASE_URL || '/';
  const src = iconOnly
    ? `${base}brand/${theme === 'light' ? 'lighticon' : 'darkicon'}.webp`
    : `${base}brand/trustlink-wordmark-${theme}.svg`;

  return (
    <img
      src={src}
      alt="TrustLink Control"
      width={iconOnly ? 64 : 571}
      height={iconOnly ? 64 : 88}
      decoding="async"
      className={cn('block max-w-full object-contain', iconOnly ? 'h-8' : 'h-7 w-auto', className)}
    />
  );
}
