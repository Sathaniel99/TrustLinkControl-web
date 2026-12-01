import { Smartphone } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Select, type SelectOption } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { useDeviceStore } from '@/store/devices';
import { DASHBOARD_SECTION_PATHS } from '@/app/route-paths';

type Props = {
  className?: string;
  compact?: boolean;
  /** En la barra superior, al elegir otro dispositivo se abre su ficha. */
  navigateOnChange?: boolean;
};

export function DeviceSelector({ className, compact = false, navigateOnChange = false }: Props) {
  const devices = useDeviceStore((state) => state.devices);
  const selectedId = useDeviceStore((state) => state.selectedId);
  const selectDevice = useDeviceStore((state) => state.selectDevice);
  const navigate = useNavigate();

  const options: SelectOption<string>[] = devices.map((device) => ({
    value: device.id,
    label: device.name || device.model || 'Dispositivo',
  }));

  return (
    <div className={cn('inline-flex min-w-0 items-center gap-2', className)}>
      <Smartphone size={compact ? 14 : 15} className="shrink-0 text-[color:var(--primary)]" />
      <span className="sr-only">Dispositivo seleccionado</span>
      <Select
        value={selectedId ?? ''}
        onValueChange={(id) => {
          selectDevice(id);
          if (navigateOnChange && id) navigate(DASHBOARD_SECTION_PATHS.device(id));
        }}
        options={options}
        placeholder={devices.length ? 'Seleccionar dispositivo' : 'Sin dispositivos'}
        disabled={!devices.length}
        className={cn('max-w-[175px]', compact && 'min-h-[29px]')}
      />
    </div>
  );
}
