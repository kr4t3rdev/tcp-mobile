import { describe, expect, it, vi } from 'vitest';
import { normalizeBasePath, safelyCall } from './sdk-client-factory';

describe('sdk-client-factory', () => {
  describe('normalizeBasePath', () => {
    it('appends mobile v1 path if missing', () => {
      expect(normalizeBasePath('http://localhost:3000')).toBe('http://localhost:3000/api/mobile/v1');
    });

    it('does not double-append if already present', () => {
      expect(normalizeBasePath('http://localhost:3000/api/mobile/v1')).toBe('http://localhost:3000/api/mobile/v1');
    });

    it('removes trailing slashes before appending', () => {
      expect(normalizeBasePath('http://localhost:3000/')).toBe('http://localhost:3000/api/mobile/v1');
    });

    it('handles base path with trailing slash already present', () => {
      expect(normalizeBasePath('http://localhost:3000/api/mobile/v1/')).toBe('http://localhost:3000/api/mobile/v1');
    });
  });

  describe('safelyCall', () => {
    it('returns result on success', async () => {
      const result = await safelyCall(Promise.resolve('ok'));
      expect(result).toBe('ok');
    });

    it('propagates errors', async () => {
      await expect(safelyCall(Promise.reject(new Error('fail')))).rejects.toThrow('fail');
    });

    it('calls onUnauthorized for 401 errors', async () => {
      const onUnauthorized = vi.fn();
      const error = { response: { status: 401 } };

      await expect(safelyCall(Promise.reject(error), onUnauthorized)).rejects.toEqual(error);
      expect(onUnauthorized).toHaveBeenCalledOnce();
    });

    it('does not call onUnauthorized for other errors', async () => {
      const onUnauthorized = vi.fn();
      const error = { response: { status: 500 } };

      await expect(safelyCall(Promise.reject(error), onUnauthorized)).rejects.toEqual(error);
      expect(onUnauthorized).not.toHaveBeenCalled();
    });
  });
});
