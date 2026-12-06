import { useCallback, useEffect, useRef, useState } from 'react';

type AudioContextCtor = typeof AudioContext;

function audioContextClass(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  return window.AudioContext
    || (window as typeof window & { webkitAudioContext?: AudioContextCtor }).webkitAudioContext
    || null;
}

/**
 * Devuelve un MediaStream con el audio amplificado en el navegador.
 *
 * Por debajo de 101 % se entrega el stream original: el `<video>`/`<audio>`
 * reproduce el track remoto directamente, sin depender de Web Audio ni de la
 * política de autoplay. Solo al amplificar se construye el grafo
 * `MediaStreamSource → GainNode → MediaStreamDestination`.
 *
 * `unlockAudio()` debe llamarse dentro de un clic: crea/resume el
 * `AudioContext` con activación de usuario. Aun así, si el contexto sigue
 * suspendido se prefiere el stream original (que sí suena) antes que un
 * destino silencioso.
 */
export function useGainedStream(source: MediaStream | null, gainPercent: number) {
  const [output, setOutput] = useState<MediaStream | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const gainPercentRef = useRef(gainPercent);
  const [trackVersion, setTrackVersion] = useState(0);
  const boosted = gainPercent > 100;

  gainPercentRef.current = gainPercent;

  /**
   * Crea o reanuda el AudioContext dentro de un gesto de usuario. Sin esto
   * Chrome puede mantenerlo suspendido y el MediaStreamDestination emite
   * silencio aunque el track remoto llegue.
   */
  const unlockAudio = useCallback(() => {
    const AudioContextClass = audioContextClass();
    if (!AudioContextClass) return;
    const context = contextRef.current ?? new AudioContextClass();
    contextRef.current = context;
    if (context.state === 'suspended') {
      void context.resume()
        .then(() => setTrackVersion((value) => value + 1))
        .catch(() => undefined);
    }
  }, []);

  // El track de audio puede llegar después que el de vídeo y el MediaStream es
  // el mismo objeto; escuchar addtrack/removetrack fuerza la reconstrucción.
  useEffect(() => {
    if (!source) return;
    const bump = () => setTrackVersion((value) => value + 1);
    source.addEventListener('addtrack', bump);
    source.addEventListener('removetrack', bump);
    return () => {
      source.removeEventListener('addtrack', bump);
      source.removeEventListener('removetrack', bump);
    };
  }, [source]);

  useEffect(() => {
    if (!source) {
      setOutput(null);
      return;
    }

    const hasAudio = source.getAudioTracks().length > 0;
    // Sin audio o sin amplificación no hace falta Web Audio: el elemento
    // multimedia reproduce el stream remoto tal cual.
    if (!hasAudio || !boosted) {
      setOutput(source);
      return;
    }

    const AudioContextClass = audioContextClass();
    if (!AudioContextClass) {
      setOutput(source);
      return;
    }

    const context = contextRef.current ?? new AudioContextClass();
    contextRef.current = context;
    const input = context.createMediaStreamSource(source);
    const gainNode = context.createGain();
    gainNode.gain.value = Math.max(1, gainPercentRef.current / 100);
    const destination = context.createMediaStreamDestination();
    input.connect(gainNode);
    gainNode.connect(destination);
    source.getVideoTracks().forEach((track) => destination.stream.addTrack(track));
    gainRef.current = gainNode;
    if (context.state === 'suspended') void context.resume().catch(() => undefined);

    // Si el contexto no está activo, el destino sonaría en silencio: mejor el
    // stream original. Al desbloquear se reconstruye el grafo.
    setOutput(context.state === 'running' ? destination.stream : source);

    return () => {
      input.disconnect();
      gainNode.disconnect();
      if (gainRef.current === gainNode) gainRef.current = null;
    };
  }, [source, trackVersion, boosted]);

  useEffect(() => {
    const context = contextRef.current;
    const gainNode = gainRef.current;
    if (context && gainNode) {
      gainNode.gain.setTargetAtTime(Math.max(1, gainPercent / 100), context.currentTime, 0.02);
    }
  }, [gainPercent]);

  // El contexto se reutiliza entre intentos para conservar el desbloqueo; se
  // cierra solo al desmontar el panel.
  useEffect(() => () => {
    const context = contextRef.current;
    contextRef.current = null;
    gainRef.current = null;
    if (context) void context.close().catch(() => undefined);
  }, []);

  return { stream: output, unlockAudio };
}
