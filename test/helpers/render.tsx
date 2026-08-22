import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { AppearanceProvider } from '../../src/theme/AppearanceProvider';
import type { AppearanceStorage } from '../../src/theme/types';

/**
 * @description Renders a component inside the appearance provider with a neutral storage.
 * @param {ReactElement} ui - Component tree under test.
 * @returns {ReturnType<typeof render>} Rendering utilities from the testing library.
 */
export function renderWithAppearance(ui: ReactElement): ReturnType<typeof render> {
  const storage: AppearanceStorage = {
    get: async () => null,
    set: async () => undefined,
  };
  return render(<AppearanceProvider storage={storage}>{ui}</AppearanceProvider>);
}