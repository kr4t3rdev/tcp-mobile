import { describe, expect, it } from 'vitest';
import { StyleSheet, Text } from 'react-native';
import { setColorScheme } from '../../test/helpers/color-scheme';
import { renderWithAppearance } from '../../test/helpers/render';
import { Screen } from './Screen';

describe('Screen', () => {
  it('renders the large title and the children', () => {
    const { getByText } = renderWithAppearance(
      <Screen title="Resumen">
        <Text>contenido</Text>
      </Screen>,
    );

    expect(getByText('Resumen')).toBeOnTheScreen();
    expect(getByText('contenido')).toBeOnTheScreen();
  });

  it('applies the resolved light background', () => {
    const { getByLabelText } = renderWithAppearance(
      <Screen title="Resumen">
        <Text>contenido</Text>
      </Screen>,
    );

    const screen = getByLabelText('Resumen');
    expect(StyleSheet.flatten(screen.props.style).backgroundColor).toBe('#ffffff');
  });

  it('applies the resolved dark background', () => {
    setColorScheme('dark');
    const { getByLabelText } = renderWithAppearance(
      <Screen title="Resumen">
        <Text>contenido</Text>
      </Screen>,
    );

    expect(StyleSheet.flatten(getByLabelText('Resumen').props.style).backgroundColor).toBe('#000000');
  });

  it('exposes an explicit accessibility label when provided', () => {
    const { getByLabelText } = renderWithAppearance(
      <Screen accessibilityLabel="Panel principal" title="Resumen">
        <Text>contenido</Text>
      </Screen>,
    );

    expect(getByLabelText('Panel principal')).toBeOnTheScreen();
  });
});