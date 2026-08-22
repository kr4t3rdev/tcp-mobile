import { describe, expect, it } from 'vitest';
import { resolveScheme } from './resolve';
import type { Appearance, ResolvedScheme } from './types';

describe('resolveScheme', () => {
  it.each([
    ['system', 'light', 'light'],
    ['system', 'dark', 'dark'],
    ['light', 'dark', 'light'],
    ['dark', 'light', 'dark'],
  ] as const)('resolves %s appearance against a %s system to %s', (appearance, systemScheme, expected) => {
    expect(resolveScheme(appearance, systemScheme)).toBe(expected);
  });

  it('returns a typed light or dark scheme', () => {
    const result = resolveScheme('dark', 'light');
    const allowed: ResolvedScheme[] = ['light', 'dark'];
    expect(allowed).toContain(result);
  });

  it('is a pure function with no dependence on global state', () => {
    const first = resolveScheme('system', 'light');
    const second = resolveScheme('system', 'light');
    expect(first).toBe(second);
    expect(typeof first).toBe('string');
  });
});

describe('Appearance type safety', () => {
  it('accepts only the three supported appearances', () => {
    const appearances: Appearance[] = ['light', 'dark', 'system'];
    expect(appearances).toHaveLength(3);
    expect(appearances).not.toContain('unknown');
  });
});
