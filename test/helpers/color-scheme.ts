import { __testControls } from '../mocks/react-native';

/**
 * @description Sets the appearance returned by the mocked useColorScheme hook.
 * @param {'light' | 'dark'} scheme - Desired device appearance for the test.
 */
export function setColorScheme(scheme: 'light' | 'dark'): void {
  __testControls.setScheme(scheme);
}

/**
 * @description Restores the mocked device appearance to light.
 */
export function resetColorScheme(): void {
  __testControls.resetScheme();
}
