import { describe, expect, it, vi } from 'vitest';
import { fireEvent } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { renderWithAppearance } from '../../test/helpers/render';
import { AppButton } from './AppButton';

describe('AppButton', () => {
  it('renders the label with a primary tint background', () => {
    const { getByText, getByRole } = renderWithAppearance(
      <AppButton label="Crear venta" onPress={vi.fn()} />,
    );

    expect(getByText('Crear venta')).toBeOnTheScreen();
    const button = getByRole('button');
    const style = typeof button.props.style === 'function'
      ? button.props.style({ pressed: false })
      : button.props.style;
    expect(StyleSheet.flatten(style).backgroundColor).toBe('#007aff');
  });

  it('fires onPress when pressed', () => {
    const onPress = vi.fn();
    const { getByText } = renderWithAppearance(<AppButton label="Reintentar" onPress={onPress} />);

    fireEvent.press(getByText('Reintentar'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('marks the disabled state without firing onPress', () => {
    const onPress = vi.fn();
    const { getByRole, getByText } = renderWithAppearance(
      <AppButton label="Crear venta" onPress={onPress} disabled />,
    );

    expect(getByRole('button').props.accessibilityState.disabled).toBe(true);

    fireEvent.press(getByText('Crear venta'));

    expect(onPress).not.toHaveBeenCalled();
  });
});