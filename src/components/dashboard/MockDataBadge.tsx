import { Gift } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip';

type Props = {
  className?: string;
  compact?: boolean;
  label?: string;
};

/** Marca visible para datos ficticios/locales de vista previa (no reales). */
export function MockDataBadge({ className, compact = false, label = 'Datos de prueba' }: Props) {
  return (
    <Tooltip>
      <TooltipTrigger>
        <span
          className={cn(
            'flex items-center justify-center h-7 w-7 shrink-0 gap-1.5 rounded-full border border-amber-300/70 bg-amber-50 font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200',
            compact ? 'px-1.5 py-0.5 text-[10px] leading-none' : 'px-2 py-0.5 text-[11px] leading-none',
            className,
          )}
          title="Dato local de prueba/vista previa: no proviene del servidor ni se aplica al dispositivo"
        >
          <span className="relative inline-flex shrink-0" aria-hidden="true">
            <Gift className={cn(compact ? 'size-3' : 'size-3.5')} />
            <span className="absolute -right-0.5 -top-0.5 size-1.5 rounded-full bg-rose-500 ring-1 ring-amber-50 dark:ring-amber-950" />
          </span>
        </span>
      </TooltipTrigger>
      <TooltipContent>
        {label}
      </TooltipContent>
    </Tooltip>
  );
}
