import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { renameDevice as renameDeviceRequest, setDeviceMinor as setDeviceMinorRequest } from '@/services/devices/devicesService';
import type { Device } from '@/types/devices';

export type { Device } from '@/types/devices';

interface DeviceState {
  devices: Device[];
  selectedId: string | null;
  setDevices: (devices: Device[]) => void;
  upsert: (device: Device) => void;
  removeDevice: (id: string) => void;
  selectDevice: (id: string | null) => void;
  /** Persiste el nombre en el servidor y actualiza el store solo si tiene éxito. */
  renameDevice: (id: string, name: string) => Promise<Device>;
  /** Marca el dispositivo como de menor para habilitar el acceso auditado del admin. */
  setMinor: (id: string, isMinor: boolean) => Promise<Device>;
}

const keepValidSelection = (devices: Device[], selectedId: string | null) =>
  selectedId && devices.some((device) => device.id === selectedId) ? selectedId : (devices[0]?.id ?? null);

export const useDeviceStore = create<DeviceState>()(
  persist(
    (set, get) => ({
      devices: [],
      selectedId: null,
      setDevices: (devices) => set({ devices, selectedId: keepValidSelection(devices, get().selectedId) }),
      upsert: (device) =>
        set((state) => {
          const exists = state.devices.some((item) => item.id === device.id);
          const devices = exists ? state.devices.map((item) => (item.id === device.id ? device : item)) : [device, ...state.devices];
          return { devices, selectedId: keepValidSelection(devices, state.selectedId) };
        }),
      removeDevice: (id) =>
        set((state) => {
          const devices = state.devices.filter((device) => device.id !== id);
          return { devices, selectedId: state.selectedId === id ? (devices[0]?.id ?? null) : state.selectedId };
        }),
      selectDevice: (id) => set((state) => ({ selectedId: id && state.devices.some((device) => device.id === id) ? id : null })),
      renameDevice: async (id, name) => {
        const updated = await renameDeviceRequest(id, name.trim());
        get().upsert(updated);
        return updated;
      },
      setMinor: async (id, isMinor) => {
        const updated = await setDeviceMinorRequest(id, isMinor);
        get().upsert(updated);
        return updated;
      },
    }),
    {
      name: 'trustlink-devices-v1',
      partialize: (state) => ({ devices: state.devices, selectedId: state.selectedId }),
    }
  )
);

export const useSelectedDevice = () => {
  const selectedId = useDeviceStore((state) => state.selectedId);
  const devices = useDeviceStore((state) => state.devices);
  return devices.find((device) => device.id === selectedId);
};
