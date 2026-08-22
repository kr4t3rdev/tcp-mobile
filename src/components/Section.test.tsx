import { describe, expect, it } from 'vitest';
import { StyleSheet, Text } from 'react-native';
import { setColorScheme } from '../../test/helpers/color-scheme';
import { renderWithAppearance } from '../../test/helpers/render';
import { Section } from './Section';

describe('Section', () => {
  it('renders the grouped header and its content', () => {
    const { getByText } = renderWithAppearance(
      <Section title="Indicadores">
        <Text>Total</Text>
      </Section>,
    );

    expect(getByText('Indicadores')).toBeOnTheScreen();
    expect(getByText('Total')).toBeOnTheScreen();
  });

  it('uses the light grouped surface background', () => {
    const { getByLabelText } = renderWithAppearance(
      <Section title="Indicadores">
        <Text>Total</Text>
      </Section>,
    );

    const card = getByLabelText('Indicadores');
    expect(StyleSheet.flatten(card.props.style).backgroundColor).toBe('#f2f2f7');
  });

  it('uses the dark grouped surface background', () => {
    setColorScheme('dark');
    const { getByLabelText } = renderWithAppearance(
      <Section title="Indicadores">
        <Text>Total</Text>
      </Section>,
    );

    expect(StyleSheet.flatten(getByLabelText('Indicadores').props.style).backgroundColor).toBe('#1c1c1e');
  });
});