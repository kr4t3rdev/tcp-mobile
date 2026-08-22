import type { ResolvedScheme, ThemeTokens } from './types';

const sharedSpacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
const sharedRadius = { sm: 6, md: 10, lg: 12, pill: 999 };
const sharedTabBar = { height: 49, iconSize: 24, labelSize: 12 };

const light: ThemeTokens = {
  scheme: 'light',
  colors: {
    background: '#ffffff',
    surface: '#f2f2f7',
    card: '#ffffff',
    groupedBackground: '#f2f2f7',
    label: '#000000',
    secondaryLabel: '#3c3c43',
    separator: '#e5e5ea',
    tint: '#007aff',
    onTint: '#ffffff',
    destructive: '#ff3b30',
    success: '#34c759',
    warning: '#ff9500',
    neutral: '#8e8e93',
    placeholder: '#6c6c70',
  },
  spacing: sharedSpacing,
  radius: sharedRadius,
  tabBar: sharedTabBar,
};

const dark: ThemeTokens = {
  scheme: 'dark',
  colors: {
    background: '#000000',
    surface: '#1c1c1e',
    card: '#1c1c1e',
    groupedBackground: '#000000',
    label: '#ffffff',
    secondaryLabel: '#c7c7cc',
    separator: '#38383a',
    tint: '#0a84ff',
    onTint: '#ffffff',
    destructive: '#ff453a',
    success: '#30d158',
    warning: '#ff9f0a',
    neutral: '#8e8e93',
    placeholder: '#98989e',
  },
  spacing: sharedSpacing,
  radius: sharedRadius,
  tabBar: sharedTabBar,
};

/**
 * @description Returns the semantic token set for a resolved color scheme.
 * @param {ResolvedScheme} scheme - Effective scheme (light or dark).
 * @returns {ThemeTokens} Semantic tokens for the requested scheme.
 */
export function getTheme(scheme: ResolvedScheme): ThemeTokens {
  return scheme === 'dark' ? dark : light;
}