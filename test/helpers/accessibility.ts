import { __testControls } from '../mocks/react-native';

/**
 * @description Sets the Reduce Motion preference returned by the mocked AccessibilityInfo.
 * @param {boolean} enabled - Whether the test user has Reduce Motion enabled.
 */
export function setReduceMotion(enabled: boolean): void {
  __testControls.setReduceMotion(enabled);
}

/**
 * @description Restores the mocked Reduce Motion preference to disabled.
 */
export function resetReduceMotion(): void {
  __testControls.resetReduceMotion();
}
