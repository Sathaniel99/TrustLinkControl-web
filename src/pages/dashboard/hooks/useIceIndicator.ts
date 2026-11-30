import { useEffect, useState } from 'react';
import type { IceIndicatorState } from '@/hooks/useRemoteStream';

export function useIceIndicator() {
  const [state, setState] = useState<IceIndicatorState>('idle');
  useEffect(() => {
    const onIce = (event: Event) => setState((event as CustomEvent<IceIndicatorState>).detail);
    window.addEventListener('trustlink-ice-state', onIce);
    return () => window.removeEventListener('trustlink-ice-state', onIce);
  }, []);
  return state;
}
