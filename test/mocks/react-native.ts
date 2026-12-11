import type { ComponentType, JSX, ReactNode } from 'react';
import { createElement } from 'react';

type Scheme = 'light' | 'dark';

interface AlertsRecord {
  title: string;
  message: string;
  buttons: Array<{ text: string; style?: string; onPress?: () => void }>;
}

const controls = {
  scheme: 'light' as Scheme,
  reduceMotion: false,
  reduceMotionListeners: [] as Array<(value: boolean) => void>,
  alerts: [] as AlertsRecord[],
  backHandlers: [] as Array<() => boolean>,
  dimensions: { width: 390, height: 844, scale: 2 },
  fontScale: 1,
};

function View(props: Record<string, unknown> & { children?: ReactNode }): JSX.Element {
  return createElement('View', props);
}

function Text(props: Record<string, unknown> & { children?: ReactNode }): JSX.Element {
  return createElement('Text', props);
}

function Pressable(props: Record<string, unknown> & { children?: ReactNode }): JSX.Element {
  return createElement('View', props);
}

function TouchableOpacity(props: Record<string, unknown> & { children?: ReactNode }): JSX.Element {
  return createElement('View', props);
}

function TouchableHighlight(props: Record<string, unknown> & { children?: ReactNode }): JSX.Element {
  return createElement('View', props);
}

function TextInput(props: Record<string, unknown>): JSX.Element {
  return createElement('TextInput', props);
}

function ScrollView(props: Record<string, unknown> & { children?: ReactNode }): JSX.Element {
  return createElement('View', props);
}

function SafeAreaView(props: Record<string, unknown> & { children?: ReactNode }): JSX.Element {
  return createElement('View', props);
}

function KeyboardAvoidingView(props: Record<string, unknown> & { children?: ReactNode }): JSX.Element {
  return createElement('View', props);
}

function ActivityIndicator(props: Record<string, unknown>): JSX.Element {
  return createElement('View', props);
}

function StatusBar(): null {
  return null;
}

StatusBar.currentHeight = undefined;

function Modal(props: Record<string, unknown> & { children?: ReactNode }): JSX.Element | null {
  if (props.visible === false) return null;
  return createElement('View', props);
}

function Image(props: Record<string, unknown>): JSX.Element {
  return createElement('View', props);
}

type FlatListProps<T> = {
  data: T[];
  renderItem: (info: { item: T; index: number }) => ReactNode;
  ListHeaderComponent?: ReactNode;
} & Record<string, unknown>;

function FlatList<T>(props: FlatListProps<T>): JSX.Element {
  const rows = props.data.map((item, index) => createElement('View', { key: String(index) }, props.renderItem({ item, index })));
  const header = props.ListHeaderComponent;
  const children = header === undefined ? rows : [header, ...rows];
  return createElement('View', props, ...children);
}

function SectionList(props: Record<string, unknown> & { sections?: Array<{ data: unknown[]; [key: string]: unknown }>; renderItem: (info: { item: unknown; index: number }) => ReactNode }): JSX.Element {
  const children = (props.sections ?? []).flatMap((section, sectionIndex) =>
    section.data.map((item, index) => createElement('View', { key: `${sectionIndex}-${index}` }, props.renderItem({ item, index }))),
  );
  return createElement('View', props, ...children);
}

const StyleSheet = {
  create: <T extends Record<string, unknown>>(styles: T): T => styles,
  flatten: (style: unknown): Record<string, unknown> => {
    const array = Array.isArray(style) ? style : [style];
    return array.reduce((acc: Record<string, unknown>, current) => {
      if (current && typeof current === 'object') Object.assign(acc, current);
      return acc;
    }, {});
  },
  compose: (a: unknown, b: unknown): Record<string, unknown> => StyleSheet.flatten([a, b]),
  hairlineWidth: 1,
  absoluteFill: {},
  absoluteFillObject: {},
};

const Platform = {
  OS: 'ios',
  Version: 18,
  select: <T>(specifics: Record<string, T>): T => specifics.ios ?? specifics.default,
  constants: { interfaceIdiom: 'phone' },
};

const PixelRatio = {
  get: () => controls.dimensions.scale,
  getFontScale: () => controls.fontScale,
  roundToNearestPixel: (value: number) => value,
};

const Dimensions = {
  get: () => controls.dimensions,
  addEventListener: () => ({ remove: () => undefined }),
  removeEventListener: () => undefined,
};

function useColorScheme(): Scheme | null {
  return controls.scheme;
}

const AccessibilityInfo = {
  isReduceMotionEnabled: async () => controls.reduceMotion,
  isBoldTextEnabled: async () => false,
  isScreenReaderEnabled: async () => false,
  addEventListener: (event: string, callback: (value: boolean) => void) => {
    if (event === 'reduceMotionChanged') {
      const previous = controls.reduceMotion;
      const wrapper = (value: boolean) => {
        if (value !== previous) callback(value);
      };
      controls.reduceMotionListeners.push(wrapper);
      return { remove: () => undefined };
    }
    return { remove: () => undefined };
  },
  removeEventListener: () => undefined,
};

const Alert = {
  alert: (title: string, message: string, buttons: Array<{ text: string; style?: string; onPress?: () => void }> = []) => {
    controls.alerts.push({ title, message, buttons });
  },
};

const BackHandler = {
  addEventListener: (name: string, handler: () => boolean) => {
    if (name === 'hardwareBackPress') controls.backHandlers.push(handler);
    return {
      remove: () => {
        if (name === 'hardwareBackPress') {
          const index = controls.backHandlers.indexOf(handler);
          if (index >= 0) controls.backHandlers.splice(index, 1);
        }
      },
    };
  },
  removeEventListener: (name: string, handler: () => boolean) => {
    if (name === 'hardwareBackPress') {
      const index = controls.backHandlers.indexOf(handler);
      if (index >= 0) controls.backHandlers.splice(index, 1);
    }
  },
  exitApp: () => undefined,
};

class AnimatedValue {
  private value: number;
  private readonly listeners: Array<{ id: string; callback: (value: { value: number }) => void }> = [];

  constructor(value: number) {
    this.value = value;
  }

  setValue(value: number): void {
    this.value = value;
  }

  getValue(): number {
    return this.value;
  }

  addListener(callback: (value: { value: number }) => void): string {
    const id = `listener-${this.listeners.length}`;
    this.listeners.push({ id, callback });
    return id;
  }

  removeListener(id: string): void {
    const index = this.listeners.findIndex((listener) => listener.id === id);
    if (index >= 0) this.listeners.splice(index, 1);
  }

  removeAllListeners(): void {
    this.listeners.length = 0;
  }

  stopAnimation(): void {
    this.listeners.forEach(({ callback }) => callback({ value: this.value }));
  }
}

const Animated = {
  Value: AnimatedValue,
  timing: (_value: AnimatedValue, _config: Record<string, unknown>) => ({ start: (callback?: () => void) => callback?.(), stop: () => undefined }),
  spring: (_value: AnimatedValue, _config: Record<string, unknown>) => ({ start: (callback?: () => void) => callback?.(), stop: () => undefined }),
  parallel: (animations: Array<{ start: (callback?: () => void) => void }>) => ({
    start: (callback?: () => void) => animations.forEach((animation) => animation.start(callback)),
    stop: () => undefined,
  }),
  sequence: (animations: Array<{ start: (callback?: () => void) => void }>) => ({
    start: (callback?: () => void) => animations.forEach((animation) => animation.start(callback)),
    stop: () => undefined,
  }),
  createAnimatedComponent: <P extends Record<string, unknown>>(component: ComponentType<P>): ComponentType<P> => component,
  View,
  Text,
};

const Easing = {
  in: (value: number) => value,
  out: (value: number) => value,
  inOut: (value: number) => value,
};

const Keyboard = {
  dismiss: () => undefined,
  addListener: () => ({ remove: () => undefined }),
  removeListener: () => undefined,
};

const AppState = {
  currentState: 'active',
  addEventListener: () => ({ remove: () => undefined }),
};

const InteractionManager = {
  runAfterInteractions: (callback: () => void) => {
    callback();
    return { cancel: () => undefined, then: <T,>(promise: Promise<T> | ((value: T) => T)) => promise as unknown as Promise<T> };
  },
  createInteractionHandle: () => 1,
  clearInteractionHandle: () => undefined,
};

const LayoutAnimation = {
  configureNext: () => undefined,
  easeInEaseOut: () => undefined,
  linear: () => undefined,
};

const NativeModules = {};
const UIManager = {};

function processColor(color: unknown): unknown {
  return color;
}

const __testControls = {
  get scheme(): Scheme {
    return controls.scheme;
  },
  setScheme: (scheme: Scheme) => {
    controls.scheme = scheme;
  },
  resetScheme: () => {
    controls.scheme = 'light';
  },
  get reduceMotion(): boolean {
    return controls.reduceMotion;
  },
  setReduceMotion: (enabled: boolean) => {
    controls.reduceMotion = enabled;
  },
  resetReduceMotion: () => {
    controls.reduceMotion = false;
  },
  get alerts(): AlertsRecord[] {
    return controls.alerts;
  },
  resetAlerts: () => {
    controls.alerts = [];
  },
  get backHandlers(): Array<() => boolean> {
    return controls.backHandlers;
  },
  resetBackHandlers: () => {
    controls.backHandlers = [];
  },
  setDimensions: (dimensions: Partial<{ width: number; height: number; scale: number }>) => {
    Object.assign(controls.dimensions, dimensions);
  },
  resetDimensions: () => {
    controls.dimensions = { width: 390, height: 844, scale: 2 };
  },
  reset: () => {
    controls.scheme = 'light';
    controls.reduceMotion = false;
    controls.alerts = [];
    controls.backHandlers = [];
    controls.dimensions = { width: 390, height: 844, scale: 2 };
    controls.fontScale = 1;
  },
};

export {
  AccessibilityInfo,
  ActivityIndicator,
  Alert,
  Animated,
  AppState,
  BackHandler,
  Dimensions,
  Easing,
  FlatList,
  Image,
  InteractionManager,
  Keyboard,
  KeyboardAvoidingView,
  LayoutAnimation,
  Modal,
  NativeModules,
  PixelRatio,
  Platform,
  Pressable,
  processColor,
  SafeAreaView,
  ScrollView,
  SectionList,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableHighlight,
  TouchableOpacity,
  UIManager,
  useColorScheme,
  View,
  __testControls,
};
