import { useEffect, useRef, type JSX } from 'react';
import { Animated, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useAppearance } from '../theme';
import { AppButton } from '../components';
import { useReduceMotion } from '../navigation/use-reduce-motion';

interface WelcomeScreenProps {
  onLogin: () => void;
  onRegister: () => void;
}

/**
 * @description Full-screen onboarding welcome with brand identity and primary actions.
 * @param {WelcomeScreenProps} props - Navigation callbacks for login and register.
 * @returns {JSX.Element} Themed welcome surface.
 */
export function WelcomeScreen({ onLogin, onRegister }: WelcomeScreenProps): JSX.Element {
  const { theme } = useAppearance();
  const reduceMotion = useReduceMotion();
  const entrance = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      entrance.setValue(1);
      return;
    }
    const animation = Animated.timing(entrance, {
      toValue: 1,
      duration: 450,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [entrance, reduceMotion]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[
            styles.hero,
            {
              opacity: entrance,
              transform: [
                {
                  translateY: entrance.interpolate({
                    inputRange: [0, 1],
                    outputRange: [16, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={[styles.iconRing, { backgroundColor: theme.colors.tint + '14' }]}>
            <View style={[styles.iconInner, { backgroundColor: theme.colors.tint + '28' }]}>
              <Text style={[styles.iconLetter, { color: theme.colors.tint }]}>T</Text>
            </View>
          </View>

          <Text
            accessibilityRole="header"
            style={[styles.title, { color: theme.colors.label }]}
          >
            TCP Mobile
          </Text>
          <Text style={[styles.subtitle, { color: theme.colors.secondaryLabel }]}>
            Inventario, ventas y gestión{'\n'}desde tu dispositivo.
          </Text>
        </Animated.View>

        <View style={styles.features}>
          <FeatureRow
            symbol="chart.line.uptrend.xyaxis"
            label="Dashboard en tiempo real"
          />
          <FeatureRow
            symbol="shippingbox.fill"
            label="Control de inventario"
          />
          <FeatureRow
            symbol="dollarsign.circle.fill"
            label="Ventas y cobranzas"
          />
        </View>

        <View style={styles.actions}>
          <AppButton label="Iniciar sesión" onPress={onLogin} />
          <AppButton label="Crear cuenta" onPress={onRegister} variant="secondary" />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

interface FeatureRowProps {
  symbol: SymbolViewProps['name'];
  label: string;
}

function FeatureRow({ symbol, label }: FeatureRowProps): JSX.Element {
  const { theme } = useAppearance();
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={label} style={styles.featureRow}>
      <View style={[styles.featureBadge, { backgroundColor: theme.colors.tint + '14' }]}>
        <SymbolView name={symbol} tintColor={theme.colors.tint} style={styles.featureSymbol} />
      </View>
      <Text style={[styles.featureLabel, { color: theme.colors.label }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingBottom: 24,
    paddingHorizontal: 32,
    paddingTop: 40,
  },
  hero: {
    alignItems: 'center',
    gap: 20,
    marginTop: 24,
  },
  iconRing: {
    alignItems: 'center',
    borderRadius: 999,
    height: 120,
    justifyContent: 'center',
    width: 120,
  },
  iconInner: {
    alignItems: 'center',
    borderRadius: 999,
    height: 88,
    justifyContent: 'center',
    width: 88,
  },
  iconLetter: {
    fontSize: 40,
    fontWeight: '800',
    letterSpacing: -1,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 17,
    lineHeight: 24,
    textAlign: 'center',
  },
  features: {
    gap: 16,
    marginVertical: 24,
  },
  featureRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
    minHeight: 44,
  },
  featureBadge: {
    alignItems: 'center',
    borderRadius: 12,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  featureSymbol: {
    height: 24,
    width: 24,
  },
  featureLabel: {
    flex: 1,
    flexWrap: 'wrap',
    fontSize: 16,
    fontWeight: '500',
  },
  actions: {
    gap: 12,
  },
});
