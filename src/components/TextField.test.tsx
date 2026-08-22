import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { renderWithAppearance } from '../../test/helpers/render';
import { TextField } from './TextField';

describe('TextField', () => {
  it('renders the label and the input value', () => {
    const { getByLabelText, getByText } = renderWithAppearance(
      <TextField label="Cantidad" value="2" onChangeText={vi.fn()} />,
    );

    expect(getByText('Cantidad')).toBeOnTheScreen();
    expect(getByLabelText('Cantidad').props.value).toBe('2');
  });

  it('forwards text changes', () => {
    const onChangeText = vi.fn();
    const { getByLabelText } = renderWithAppearance(
      <TextField label="Cantidad" value="2" onChangeText={onChangeText} />,
    );

    fireEvent.changeText(getByLabelText('Cantidad'), '3');

    expect(onChangeText).toHaveBeenCalledWith('3');
  });

  it('applies the themed input colors', () => {
    const { getByLabelText } = renderWithAppearance(
      <TextField label="Cantidad" value="2" onChangeText={vi.fn()} />,
    );

    const input = getByLabelText('Cantidad');
    const style = StyleSheet.flatten(input.props.style);
    expect(style.color).toBe('#000000');
    expect(style.borderColor).toBe('#e5e5ea');
  });
});