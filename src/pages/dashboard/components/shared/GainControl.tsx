import { Volume2 } from 'lucide-react';
import { Slider } from '@/components/ui/slider';

/** Ganancia del audio capturado en el dispositivo (100% = normal, 400% = +12 dB). */
export function GainControl({
  label, value, onChange, disabled,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex h-10 items-center gap-2 rounded-lg border border-border bg-background/60 px-3 text-sm text-muted-foreground">
      <Volume2 size={15} className="shrink-0 text-[color:var(--primary)]" />
      <span className="whitespace-nowrap">{label}</span>
      <div className="w-28">
        <Slider
          aria-label={`Volumen de ${label.toLowerCase()}`}
          min={100}
          max={400}
          step={25}
          value={[value]}
          onValueChange={(next) => onChange(typeof next === 'number' ? next : Number(next[0]))}
          disabled={disabled}
          className="w-full"
        />
      </div>
      <span className="w-11 text-right text-xs tabular-nums text-foreground">{value}%</span>
    </div>
  );
}
