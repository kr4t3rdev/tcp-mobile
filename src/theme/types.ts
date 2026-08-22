export type Appearance = 'light' | 'dark' | 'system';
export type ResolvedScheme = 'light' | 'dark';

export interface AppearanceStorage {
  get(): Promise<Appearance | null>;
  set(appearance: Appearance): Promise<void>;
}

export interface ThemeColors {
  background: string;
  surface: string;
  card: string;
  groupedBackground: string;
  label: string;
  secondaryLabel: string;
  separator: string;
  tint: string;
  onTint: string;
  destructive: string;
  success: string;
  warning: string;
  neutral: string;
  placeholder: string;
}

export interface ThemeTokens {
  scheme: ResolvedScheme;
  colors: ThemeColors;
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
  radius: {
    sm: number;
    md: number;
    lg: number;
    pill: number;
  };
  tabBar: {
    height: number;
    iconSize: number;
    labelSize: number;
  };
}