import { describe, expect, it } from 'vitest';
import { formatBytes } from '@/lib/format';
import { fileRangeUrl } from '@/lib/endpoints';

describe('utilidades basicas', () => {
  it('formatea bytes', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1024)).toBe('1.0 KB');
  });

  it('construye la URL de range con token', () => {
    const url = fileRangeUrl('', 'abc', 'tok', { path: '/DCIM/foto.jpg' });
    expect(url).toContain('/api/devices/abc/files/range');
    expect(url).toContain('token=tok');
  });
});
