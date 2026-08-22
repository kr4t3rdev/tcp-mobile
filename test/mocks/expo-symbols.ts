import { createElement, type JSX } from 'react';

interface SymbolViewProps {
  name?: string;
  tintColor?: string;
}

/**
 * @description Test double for the expo-symbols native SymbolView component.
 * @param {SymbolViewProps} props - Symbol name and tint rendered for assertions.
 * @returns {JSX.Element} A queryable host view carrying the symbol name.
 */
export function SymbolView({ name, ...rest }: SymbolViewProps): JSX.Element {
  return createElement('View', { ...rest, accessibilityLabel: name });
}

export const SFSymbol = SymbolView;
export const Symbols = SymbolView;
export const __MOCK__ = true;