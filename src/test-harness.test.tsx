import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react-native';
import { AccessibilityInfo, FlatList, Pressable, StyleSheet, Text, useColorScheme } from 'react-native';
import { setReduceMotion } from '../test/helpers/accessibility';
import { resetColorScheme, setColorScheme } from '../test/helpers/color-scheme';

describe('React Native component test harness', () => {
  it('renders a FlatList header even when the list has no items', () => {
    const { getByText } = render(
      <FlatList
        data={[] as string[]}
        renderItem={({ item }) => <Text>{item}</Text>}
        ListHeaderComponent={<Text>Encabezado</Text>}
      />,
    );

    expect(getByText('Encabezado')).toBeOnTheScreen();
  });

  it('renders a FlatList header exactly once and before the first row', () => {
    const { getAllByText } = render(
      <FlatList
        data={['Fila']}
        renderItem={({ item }) => <Text>{item}</Text>}
        ListHeaderComponent={<Text>Encabezado</Text>}
      />,
    );

    expect(getAllByText('Encabezado')).toHaveLength(1);

    const visibleTexts = getAllByText(/Encabezado|Fila/);
    expect(visibleTexts).toHaveLength(2);
    expect(visibleTexts[0]).toHaveTextContent('Encabezado');
    expect(visibleTexts[1]).toHaveTextContent('Fila');
  });

  it('keeps rendering FlatList rows when no header is provided', () => {
    const { getByText, queryByText } = render(
      <FlatList data={['Fila']} renderItem={({ item }) => <Text>{item}</Text>} />,
    );

    expect(getByText('Fila')).toBeOnTheScreen();
    expect(queryByText('Encabezado')).toBeNull();
  });

  it('renders React Native components and finds text content', () => {
    const { getByText } = render(<Text>Resumen</Text>);

    expect(getByText('Resumen')).toBeOnTheScreen();
  });

  it('presses a Pressable and invokes its handler', () => {
    const onPress = vi.fn();
    const { getByText } = render(
      <Pressable accessibilityRole="button" onPress={onPress}>
        <Text>Ventas</Text>
      </Pressable>,
    );

    fireEvent.press(getByText('Ventas'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('exposes a controllable useColorScheme for appearance tests', () => {
    let scheme = 'light';
    function Probe() {
      scheme = useColorScheme() ?? 'light';
      return null;
    }

    setColorScheme('dark');
    render(<Probe />);
    expect(scheme).toBe('dark');

    setColorScheme('light');
    render(<Probe />);
    expect(scheme).toBe('light');

    resetColorScheme();
  });

  it('supports StyleSheet.create without touching native modules', () => {
    const styles = StyleSheet.create({ root: { flex: 1, padding: 8 } });

    expect(StyleSheet.flatten(styles.root)).toEqual({ flex: 1, padding: 8 });
  });

  it('reports a controllable Reduce Motion preference', async () => {
    setReduceMotion(true);
    expect(await AccessibilityInfo.isReduceMotionEnabled()).toBe(true);

    setReduceMotion(false);
    expect(await AccessibilityInfo.isReduceMotionEnabled()).toBe(false);
  });
});
