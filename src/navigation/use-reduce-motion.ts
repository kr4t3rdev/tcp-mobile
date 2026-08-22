import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * @description Tracks the device Reduce Motion preference and reacts to live changes.
 * @returns {boolean} True when the user prefers reduced motion.
 */
export function useReduceMotion(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (active) setEnabled(value);
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
      if (active) setEnabled(value);
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return enabled;
}