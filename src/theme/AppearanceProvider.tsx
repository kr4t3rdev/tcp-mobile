import { createContext, useCallback, useContext, useEffect, useMemo, useState, type JSX, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { createAppearancePreferences } from './preferences';
import { resolveScheme } from './resolve';
import { getTheme } from './tokens';
import type { Appearance, AppearanceStorage, ResolvedScheme, ThemeTokens } from './types';

export interface AppearanceContextValue {
  appearance: Appearance;
  setAppearance: (appearance: Appearance) => void;
  scheme: ResolvedScheme;
  theme: ThemeTokens;
}

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

interface AppearanceProviderProps {
  storage: AppearanceStorage;
  children: ReactNode;
}

/**
 * @description Provides the resolved color scheme and semantic theme to the application.
 * @param {AppearanceProviderProps} props - Injectable appearance storage and children.
 * @returns {JSX.Element} Context provider for the resolved appearance.
 */
export function AppearanceProvider({ storage, children }: AppearanceProviderProps): JSX.Element {
  const preferences = useMemo(() => createAppearancePreferences(storage), [storage]);
  const [appearance, setAppearanceState] = useState<Appearance>('system');
  const systemScheme = useColorScheme() ?? 'light';

  useEffect(() => {
    let active = true;
    void preferences.load().then((stored) => {
      if (active) setAppearanceState(stored);
    });
    return () => {
      active = false;
    };
  }, [preferences]);

  const setAppearance = useCallback(
    (next: Appearance) => {
      setAppearanceState(next);
      void preferences.save(next);
    },
    [preferences],
  );

  const scheme = resolveScheme(appearance, systemScheme);
  const theme = useMemo(() => getTheme(scheme), [scheme]);

  const value = useMemo(
    () => ({ appearance, setAppearance, scheme, theme }),
    [appearance, scheme, setAppearance, theme],
  );

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

/**
 * @description Consumes the resolved appearance context.
 * @returns {AppearanceContextValue} Appearance preference, scheme, and theme tokens.
 */
export function useAppearance(): AppearanceContextValue {
  const context = useContext(AppearanceContext);
  if (!context) throw new Error('useAppearance debe usarse dentro de AppearanceProvider');
  return context;
}