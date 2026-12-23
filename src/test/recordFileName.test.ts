import { describe, expect, it } from 'vitest';
import { formatRecordDuration, recordFileName, recordFileExtension } from '@/pages/dashboard/lib/device-utils';

describe('recordFileName', () => {
  it('usa el patrón exacto con fecha/hora de inicio y duración real', () => {
    const started = new Date(2026, 11, 22, 8, 0).getTime();
    expect(recordFileName(started, 5 * 3600 + 30 * 60, 'audio/mp4')).toBe(
      'record-22_12_2026_-_08_00_-_5h30m.m4a',
    );
    expect(formatRecordDuration(12 * 3600)).toBe('12h00m');
    expect(formatRecordDuration(180)).toBe('0h03m');
  });

  it('deriva la extensión del MIME de MediaRecorder', () => {
    expect(recordFileExtension('audio/webm;codecs=opus')).toBe('webm');
    expect(recordFileExtension('audio/mp4')).toBe('m4a');
    expect(recordFileExtension('audio/ogg;codecs=opus')).toBe('ogg');
    expect(recordFileExtension(undefined)).toBe('m4a');
  });

  it('resuelve colisiones antes de la extensión', () => {
    const started = new Date(2026, 11, 22, 8, 0).getTime();
    const duration = 150 * 60;
    const base = recordFileName(started, duration, 'audio/webm');
    expect(base).toBe('record-22_12_2026_-_08_00_-_2h30m.webm');
    expect(recordFileName(started, duration, 'audio/webm', [base])).toBe(
      'record-22_12_2026_-_08_00_-_2h30m_2.webm',
    );
  });
});
