import { useEffect, useRef, useState, type JSX } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { useAppearance } from '../theme';
import { useReduceMotion } from './use-reduce-motion';
import type { TabBarProps } from './types';

const PILL_PADDING = 24;

/**
 * @description Renders the iOS-style bottom tab bar with an animated active lens.
 * @param {TabBarProps} props - Tab definitions, active tab, and selection callback.
 * @returns {JSX.Element} Accessible three-section tab bar.
 */
export function TabBar({ tabs, activeTab, onSelect }: TabBarProps): JSX.Element {
  const { theme } = useAppearance();
  const reduceMotion = useReduceMotion();
  const [barWidth, setBarWidth] = useState(0);
  const lensX = useRef(new Animated.Value(0)).current;
  const activeIndex = Math.max(0, tabs.findIndex((tab) => tab.id === activeTab));
  const itemWidth = tabs.length > 0 ? barWidth / tabs.length : 0;
  const pillWidth = Math.max(0, itemWidth - PILL_PADDING * 2);

  useEffect(() => {
    if (barWidth <= 0 || itemWidth <= 0) return;
    const targetX = activeIndex * itemWidth + PILL_PADDING;
    if (reduceMotion) {
      lensX.setValue(targetX);
      return;
    }
    Animated.spring(lensX, {
      toValue: targetX,
      useNativeDriver: true,
      damping: 20,
      stiffness: 220,
      mass: 0.9,
    }).start();
  }, [activeIndex, barWidth, itemWidth, lensX, reduceMotion]);

  return (
    <View
      accessibilityRole="tablist"
      onLayout={(event) => setBarWidth(event.nativeEvent.layout.width)}
      style={[styles.container, { backgroundColor: theme.colors.background, borderTopColor: theme.colors.separator }]}
    >
      {barWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.lens,
            {
              width: pillWidth,
              backgroundColor: theme.colors.tint,
              transform: [{ translateX: lensX }],
            },
          ]}
        />
      ) : null}
      {tabs.map((tab) => {
        const selected = tab.id === activeTab;
        const color = selected ? theme.colors.tint : theme.colors.secondaryLabel;
        return (
          <Pressable
            key={tab.id}
            accessible
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={tab.label}
            hitSlop={8}
            onPress={() => onSelect(tab.id)}
            style={styles.item}
          >
            <SymbolView name={tab.symbol} tintColor={color} />
            <Text numberOfLines={1} style={[styles.label, { color, fontSize: theme.tabBar.labelSize }]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    height: 49,
  },
  item: {
    alignItems: 'center',
    flex: 1,
    gap: 2,
    justifyContent: 'center',
    minHeight: 44,
  },
  label: {
    fontWeight: '500',
  },
  lens: {
    bottom: 4,
    borderRadius: 14,
    opacity: 0.14,
    position: 'absolute',
    top: 4,
  },
});