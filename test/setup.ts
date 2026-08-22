import { beforeEach } from 'vitest';
import { __testControls } from './mocks/react-native';
import { __secureStoreControl } from './mocks/expo-secure-store';

declare global {
  // eslint-disable-next-line no-var
  var IS_REACT_ACT_ENVIRONMENT: boolean;
  // eslint-disable-next-line no-var
  var IS_REACT_NATIVE_TEST_ENVIRONMENT: boolean;
}

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.IS_REACT_NATIVE_TEST_ENVIRONMENT = true;
(globalThis as unknown as { __DEV__: boolean }).__DEV__ = true;

beforeEach(() => {
  __testControls.reset();
  __secureStoreControl.reset();
});
