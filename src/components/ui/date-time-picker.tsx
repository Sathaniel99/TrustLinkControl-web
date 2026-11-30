import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

const DATE_FORMAT = new Intl.DateTimeFormat('es', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const MONTH_FORMAT = new Intl.DateTimeFormat('es', {
  month: 'long',
  year: 'numeric',
});

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function parseValue(value: string): Date | null {
  if (!value || value === 'NULL') return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Selector de fecha y hora con el estilo de shadcn.
 * Se abre en un popover sobre el diálogo de edición.
 * Guarda el valor como ISO 8601 en UTC, igual que el servidor.
 */
export function DateTimePicker({
  value,
  onChange,
  disabled,
  nullable = true,
  placeholder = 'Seleccionar fecha y hora',
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  nullable?: boolean;
  placeholder?: string;
  className?: string;
}) {
  const selected = parseValue(value);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => startOfMonth(selected ?? new Date()));

  const handleOpenChange = (next: boolean) => {
    if (next) setView(startOfMonth(selected ?? new Date()));
    setOpen(next);
  };

  const cells = useMemo(() => {
    const year = view.getFullYear();
    const month = view.getMonth();
    const offset = (new Date(year, month, 1).getDay() + 6) % 7;
    const total = new Date(year, month + 1, 0).getDate();
    const list: Array<Date | null> = Array.from({ length: offset }, () => null);
    for (let day = 1; day <= total; day += 1) list.push(new Date(year, month, day));
    while (list.length % 7 !== 0) list.push(null);
    return list;
  }, [view]);

  const chooseDay = (day: Date) => {
    const base = selected ?? new Date();
    const next = new Date(day);
    next.setHours(base.getHours(), base.getMinutes(), base.getSeconds(), 0);
    onChange(next.toISOString());
  };

  const chooseTime = (raw: string) => {
    const [hours, minutes] = raw.split(':').map(Number);
    const base = selected ?? new Date();
    const next = new Date(base);
    next.setHours(Number.isFinite(hours) ? hours : 0, Number.isFinite(minutes) ? minutes : 0, 0, 0);
    onChange(next.toISOString());
  };

  const timeValue = selected
    ? `${pad(selected.getHours())}:${pad(selected.getMinutes())}`
    : '';
  const display = value === 'NULL' ? null : selected ? DATE_FORMAT.format(selected) : value || null;
  const today = new Date();

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        disabled={disabled}
        className={cn(
          'flex h-9 w-full min-w-0 items-center gap-2 rounded-3xl border border-transparent bg-input/50 px-3 text-left text-sm transition-[color,box-shadow,background-color] outline-none hover:bg-input/70 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
          'data-[popup-open]:border-ring data-[popup-open]:ring-3 data-[popup-open]:ring-ring/30',
          className
        )}
      >
        <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
        <span
          className={cn(
            'truncate',
            !display && 'text-muted-foreground',
            value === 'NULL' && 'font-mono text-xs uppercase'
          )}
        >
          {display ?? (value === 'NULL' ? 'NULL' : placeholder)}
        </span>
      </PopoverTrigger>

      <PopoverContent className="w-[17.5rem]">
        <div className="flex items-center justify-between gap-2 pb-2">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Mes anterior"
            onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))}
          >
            <ChevronLeft size={16} />
          </Button>
          <span className="text-sm font-medium">{capitalize(MONTH_FORMAT.format(view))}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Mes siguiente"
            onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))}
          >
            <ChevronRight size={16} />
          </Button>
        </div>

        <div className="grid grid-cols-7 gap-0.5 pb-1 text-center text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          {WEEKDAYS.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-0.5">
          {cells.map((day, index) => {
            if (!day) return <span key={`empty-${index}`} />;
            const isSelected = selected ? sameDay(day, selected) : false;
            const isToday = sameDay(day, today);
            return (
              <button
                key={day.toISOString()}
                type="button"
                onClick={() => chooseDay(day)}
                className={cn(
                  'flex h-8 items-center justify-center rounded-lg text-sm tabular-nums transition-colors hover:bg-muted',
                  isToday && !isSelected && 'ring-1 ring-inset ring-primary/40',
                  isSelected && 'bg-primary text-primary-foreground hover:bg-primary'
                )}
              >
                {day.getDate()}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex items-center gap-2">
          <Clock className="size-4 shrink-0 text-muted-foreground" />
          <Input
            type="time"
            value={timeValue}
            disabled={disabled}
            aria-label="Hora"
            onChange={(event) => chooseTime(event.target.value)}
            className="h-8"
          />
        </div>

        <div className="mt-3 flex items-center justify-end gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="xs"
            disabled={disabled}
            onClick={() => onChange(new Date().toISOString())}
          >
            Ahora
          </Button>
          {nullable && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              disabled={disabled}
              onClick={() => {
                onChange('NULL');
                setOpen(false);
              }}
            >
              NULL
            </Button>
          )}
          <Button type="button" size="xs" onClick={() => setOpen(false)}>
            Listo
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
