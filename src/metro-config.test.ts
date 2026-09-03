import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const configPath = resolve(dirname(import.meta.filename), '../metro.config.js');
const appPath = resolve(dirname(import.meta.filename), '../App.tsx');
const dashboardPath = resolve(dirname(import.meta.filename), './DashboardSurface.tsx');

describe('Expo Metro boundary', () => {
  it('watches the generated SDK while resolving dependencies from the standalone repo root', () => {
    const config = readFileSync(configPath, 'utf8');

    expect(config).toContain("require('expo/metro-config')");
    expect(config).toContain("path.join(projectRoot, 'sdks/mobile-v1/typescript')");
    expect(config).toContain('config.watchFolders');
    expect(config).toContain("path.resolve(projectRoot, 'node_modules')");
    expect(config).toContain('config.resolver.nodeModulesPaths');
  });

  it('hosts the appearance provider and consumes the theme', () => {
    const app = readFileSync(appPath, 'utf8');

    expect(app).toContain('AppearanceProvider');
    expect(app).toContain('createSecureAppearanceStorage');
    expect(app).toContain('useAppearance');
    expect(app).not.toContain("useColorScheme } from 'react-native'");
  });

  it('wires unauthorized data responses to local session expiry', () => {
    const app = readFileSync(appPath, 'utf8');
    expect(app).toContain('createGeneratedBusinessApi');
    expect(app).toContain('clearLocalSession');
    expect(app).toContain("setStatus('signed-out')");
    expect(app).toContain('BusinessShell');
  });

  it('keeps the business dashboard themed through the appearance provider', () => {
    const dashboard = readFileSync(dashboardPath, 'utf8');
    expect(dashboard).toContain("from './theme'");
    expect(dashboard).toContain('Section');
    expect(dashboard).not.toContain('useColorScheme');
    expect(dashboard).not.toContain('darkTheme');
    expect(dashboard).not.toContain('SafeAreaView');
    expect(dashboard).not.toContain('Todas las ubicaciones');
    expect(dashboard).not.toContain('Costo');
  });
});
