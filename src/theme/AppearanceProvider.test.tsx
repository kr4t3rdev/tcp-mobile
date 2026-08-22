import { describe, expect, it } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';
import type { JSX } from 'react';
import { setColorScheme } from '../../test/helpers/color-scheme';
import { AppearanceProvider, useAppearance } from './AppearanceProvider';
import type { Appearance, AppearanceStorage } from './types';

function createMemoryStorage(initial: string | null = null): AppearanceStorage & { writes: string[] } {
  let value: Appearance | null = initial as Appearance | null;
  return {
    get: async () => value,
    set: async (appearance) => {
      value = appearance;
    },
    get writes() {
      return value ? [value] : [];
    },
  };
}

function Probe(): JSX.Element {
  const { appearance, scheme, theme, setAppearance } = useAppearance();
  return (
    <>
      <Text>Apariencia: {appearance}</Text>
      <Text>Esquema: {scheme}</Text>
      <Text>Fondo: {theme.colors.background}</Text>
      <Pressable accessibilityRole="button" onPress={() => setAppearance('dark')}>
        <Text>Forzar oscuro</Text>
      </Pressable>
    </>
  );
}

function renderWithAppearance(storage: AppearanceStorage) {
  return render(
    <AppearanceProvider storage={storage}>
      <Probe />
    </AppearanceProvider>,
  );
}

describe('AppearanceProvider', () => {
  it('defaults to the system appearance and resolves the device scheme', async () => {
    setColorScheme('light');
    const { findByText } = renderWithAppearance(createMemoryStorage());

    expect(await findByText('Apariencia: system')).toBeOnTheScreen();
    expect(await findByText('Esquema: light')).toBeOnTheScreen();
  });

  it('resolves dark when the device is dark and appearance is system', async () => {
    setColorScheme('dark');
    const { findByText } = renderWithAppearance(createMemoryStorage());

    expect(await findByText('Esquema: dark')).toBeOnTheScreen();
  });

  it('forces dark even when the device is light', async () => {
    setColorScheme('light');
    const { findByText } = renderWithAppearance(createMemoryStorage('dark'));

    expect(await findByText('Apariencia: dark')).toBeOnTheScreen();
    expect(await findByText('Esquema: dark')).toBeOnTheScreen();
  });

  it('persists an appearance change and re-resolves the scheme', async () => {
    setColorScheme('light');
    const storage = createMemoryStorage();
    const { findByText, getByText } = renderWithAppearance(storage);

    await findByText('Esquema: light');
    fireEvent.press(getByText('Forzar oscuro'));

    await waitFor(async () => {
      expect(await findByText('Esquema: dark')).toBeOnTheScreen();
      expect(await storage.get()).toBe('dark');
    });
  });

  it('exposes theme tokens matching the resolved scheme', async () => {
    setColorScheme('light');
    const { findByText } = renderWithAppearance(createMemoryStorage());

    expect(await findByText('Fondo: #ffffff')).toBeOnTheScreen();
  });
});
