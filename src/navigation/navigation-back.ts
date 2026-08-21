import type { BusinessTab } from './types';

/**
 * @description Handles native back navigation for the authenticated business surfaces.
 * @param {BusinessTab} screen - Currently visible surface.
 * @param {(tab: BusinessTab) => void} navigate - Tab state setter.
 * @returns {boolean} Whether the event was consumed by the app.
 */
export function handleMobileBack(screen: BusinessTab, navigate: (tab: BusinessTab) => void): boolean {
  if (screen === 'products') return false;
  navigate('products');
  return true;
}