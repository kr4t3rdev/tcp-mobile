import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      'react-native': fileURLToPath(new URL('./test/mocks/react-native.ts', import.meta.url)),
      'expo-symbols': fileURLToPath(new URL('./test/mocks/expo-symbols.ts', import.meta.url)),
      'expo-secure-store': fileURLToPath(new URL('./test/mocks/expo-secure-store.ts', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    globals: true,
    setupFiles: ['./test/setup.ts'],
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    deps: {
      optimizer: {
        ssr: {
          enabled: true,
          include: ['@testing-library/react-native'],
        },
      },
    },
  },
});
