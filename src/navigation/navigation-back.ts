import type { BusinessTab } from './types';

/**
 * @description Handles native back navigation for the authenticated business surfaces.
 * @param {BusinessTab} screen - Currently visible surface.
 * @param {(tab: BusinessTab) => void} navigate - Tab state setter.
 * @returns {boolean} Whether the event was consumed by the app.
 */
export function handleMobileBack(screen: BusinessTab, navigate: (tab: BusinessTab) => void): boolean {
  if (screen === 'dashboard') return false;
  navigate('dashboard');
  return true;
}

/**
 * @description Handles back navigation within the management tab.
 * @param {'menu' | string} screen - Current management sub-screen.
 * @param {(screen: 'menu' | string) => void} navigate - Sub-screen setter.
 * @returns {boolean} Whether the event was consumed by the app.
 */
export function handleGestionBack(
  screen: string,
  navigate: (screen: string) => void,
): boolean {
  if (screen === 'menu') return false;
  navigate('menu');
  return true;
}

/**
 * @description Handles back navigation within the acciones tab.
 * @param {'menu' | string} screen - Current acciones sub-screen.
 * @param {(screen: 'menu' | string) => void} navigate - Sub-screen setter.
 * @returns {boolean} Whether the event was consumed by the app.
 */
export function handleAccionesBack(
  screen: string,
  navigate: (screen: string) => void,
): boolean {
  if (screen === 'menu') return false;
  navigate('menu');
  return true;
}
