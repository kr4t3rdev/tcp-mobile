import type { Appearance, ResolvedScheme } from './types';

/**
 * @description Resolves the effective color scheme from the user appearance preference and the device scheme.
 * @param {Appearance} appearance - User preference: light, dark, or system.
 * @param {ResolvedScheme} systemScheme - Appearance reported by the device.
 * @returns {ResolvedScheme} Effective scheme used to render the interface.
 */
export function resolveScheme(appearance: Appearance, systemScheme: ResolvedScheme): ResolvedScheme {
  if (appearance === 'system') return systemScheme;
  return appearance;
}