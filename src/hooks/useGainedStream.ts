import { useEffect, useRef, useState } from 'react';

/**
 * Devuelve un MediaStream con el audio amplificado en el navegador.
 * El vídeo se conserva tal cual; el audio pasa por un GainNode antes de
 * entregarse al elemento <audio>/<video>. Cambiar `gainPercent` no reconstruye
 * el stream, así que no se corta la reproducción.
 */
export function useGainedStream(source: MediaStream | null, gainPercent: number) {
  const [output, setOutput] = useState<MediaStream | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  useEffect(() => {
    if (!source || source.getAudioTracks().length === 0) {
      setOutput(source);
      return;
    }

    const AudioContextClass = window.AudioContext
      || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) {
      setOutput(source);
      return;
    }

    const context = new AudioContextClass();
    const input = context.createMediaStreamSource(source);
    const gainNode = context.createGain();
    gainNode.gain.value = gainPercent / 100;
    const destination = context.createMediaStreamDestination();
    input.connect(gainNode);
    gainNode.connect(destination);
    source.getVideoTracks().forEach((track) => destination.stream.addTrack(track));

    contextRef.current = context;
    gainRef.current = gainNode;
    void context.resume().catch(() => undefined);
    setOutput(destination.stream);

    return () => {
      input.disconnect();
      gainNode.disconnect();
      contextRef.current = null;
      gainRef.current = null;
      setOutput(null);
      void context.close().catch(() => undefined);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source]);

  useEffect(() => {
    const context = contextRef.current;
    const gainNode = gainRef.current;
    if (context && gainNode) {
      gainNode.gain.setTargetAtTime(gainPercent / 100, context.currentTime, 0.02);
    }
  }, [gainPercent]);

  return output;
}
