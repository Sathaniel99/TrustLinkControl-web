import { Select as BaseSelect } from '@base-ui/react/select';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  disabled?: boolean;
}

/**
 * Select con estilo shadcn sobre la primitiva Base UI que ya trae el proyecto.
 * API controlada y simple para los paneles del dispositivo.
 */
export function Select<T extends string = string>({
  value,
  onValueChange,
  options,
  placeholder = 'Seleccionar...',
  className,
  id,
  disabled,
  label,
}: {
  value: T;
  onValueChange: (value: T) => void;
  options: readonly SelectOption<T>[];
  placeholder?: string;
  className?: string;
  id?: string;
  disabled?: boolean;
  label?: string;
}) {
  const current = options.find((option) => option.value === value);
  return (
    <BaseSelect.Root value={value} onValueChange={(next) => onValueChange(next as T)} disabled={disabled}>
      {label && <BaseSelect.Label className="text-sm text-muted-foreground">{label}</BaseSelect.Label>}
      <BaseSelect.Trigger
        id={id}
        aria-label={label || placeholder}
        className={cn(
          'inline-flex h-9 min-w-[132px] items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 text-sm text-foreground shadow-sm transition-colors hover:bg-muted/60 focus:outline-none focus:ring-2 focus:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50 data-[popup-open]:border-[color:var(--primary)]',
          className
        )}
      >
        <BaseSelect.Value>
          {(selected: string | null) => (
            <span className="truncate">{current?.label || (selected ? options.find((o) => o.value === selected)?.label : null) || placeholder}</span>
          )}
        </BaseSelect.Value>
        <BaseSelect.Icon className="shrink-0 text-muted-foreground"><ChevronDown size={15} /></BaseSelect.Icon>
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner className="z-[10000] outline-none" sideOffset={6}>
          <BaseSelect.Popup className="z-[10000] min-w-[var(--anchor-width)] overflow-hidden rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-xl">
            <BaseSelect.List>
              {options.map((option) => (
                <BaseSelect.Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                  className="flex cursor-pointer select-none items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none data-[highlighted]:bg-muted data-[selected]:font-medium data-[disabled]:opacity-50"
                >
                  <BaseSelect.ItemText>{option.label}</BaseSelect.ItemText>
                  <BaseSelect.ItemIndicator className="ml-auto"><Check size={14} className="text-[color:var(--primary)]" /></BaseSelect.ItemIndicator>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
            <BaseSelect.ScrollUpArrow className="flex justify-center"><ChevronUp size={14} /></BaseSelect.ScrollUpArrow>
            <BaseSelect.ScrollDownArrow className="flex justify-center"><ChevronDown size={14} /></BaseSelect.ScrollDownArrow>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}
