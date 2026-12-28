import React, { useEffect } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { PillButton } from '../components/PillButton';
import { getStrings } from '../i18n/strings';
import { colors, radii, shadows, spacing, typography } from '../theme/tokens';
import type { LanguageCode } from '../types/assistant';

const saathiIcon = require('../../assets/android-icon-foreground.png');

interface WelcomeScreenProps {
  languageCode: LanguageCode | null;
  onGetStarted: () => void;
}

export function WelcomeScreen({ languageCode, onGetStarted }: WelcomeScreenProps) {
  const strings = getStrings(languageCode);
  const insets = useSafeAreaInsets();
  const haloScale = useSharedValue(1);
  const haloOpacity = useSharedValue(0.28);

  useEffect(() => {
    haloScale.value = withRepeat(
      withSequence(
        withTiming(1.2, { duration: 2600, easing: Easing.inOut(Easing.ease) }),
        withTiming(1.0, { duration: 2600, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
    haloOpacity.value = withRepeat(
      withSequence(
        withTiming(0.45, { duration: 2600, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.18, { duration: 2600, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    return () => {
      cancelAnimation(haloScale);
      cancelAnimation(haloOpacity);
    };
  }, [haloScale, haloOpacity]);

  const haloStyle = useAnimatedStyle(() => ({
    opacity: haloOpacity.value,
    transform: [{ scale: haloScale.value }],
  }));

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + spacing.xxl,
          paddingBottom: Math.max(insets.bottom, spacing.xl) + spacing.lg,
        },
      ]}
    >
      <View style={styles.brandBanner}>
        <Image source={saathiIcon} style={styles.bannerIcon} resizeMode="contain" />
        <Text style={styles.brandLabel}>{strings.brandName}</Text>
      </View>

      <View style={styles.centerContent}>
        <View style={styles.emblemWrap}>
          <Animated.View style={[styles.emblemHalo, haloStyle]} />
          <View style={styles.emblemCircle}>
            <Image source={saathiIcon} style={styles.heroIcon} resizeMode="contain" />
          </View>
        </View>

        <Text style={styles.greeting}>{strings.welcome.greeting}</Text>
        <Text style={styles.subtitle}>{strings.welcome.subtitle}</Text>
      </View>

      <View style={styles.footer}>
        <PillButton
          label={strings.welcome.getStarted}
          onPress={onGetStarted}
          rightIcon={<Feather name="arrow-right" size={22} color={colors.white} />}
          style={styles.cta}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.xxl,
    justifyContent: 'space-between',
  },
  brandBanner: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingVertical: 6,
    paddingLeft: 6,
    paddingRight: spacing.lg,
    ...shadows.card,
  },
  bannerIcon: {
    width: 36,
    height: 36,
    transform: [{ scale: 1.38 }],
  },
  brandLabel: {
    ...typography.label,
    fontSize: 17,
    lineHeight: 28,
    fontWeight: '600',
    letterSpacing: 0.4,
    color: colors.textPrimary,
    paddingTop: 2,
    includeFontPadding: true,
  },
  centerContent: {
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
  },
  emblemWrap: {
    width: 164,
    height: 164,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xxl,
  },
  emblemHalo: {
    position: 'absolute',
    width: 122,
    height: 122,
    borderRadius: 61,
    backgroundColor: colors.accentHalo,
    borderWidth: 1.5,
    borderColor: colors.accent,
  },
  emblemCircle: {
    width: 108,
    height: 108,
    borderRadius: 54,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  heroIcon: {
    width: 168,
    height: 168,
  },
  greeting: {
    ...typography.hero,
    color: colors.textPrimary,
    textAlign: 'center',
    paddingTop: 8,
    paddingBottom: 4,
    includeFontPadding: true,
  },
  subtitle: {
    ...typography.subtitle,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.md,
    paddingTop: 2,
    maxWidth: 320,
    includeFontPadding: true,
  },
  footer: {
    width: '100%',
  },
  cta: {
    width: '100%',
    minHeight: 68,
  },
});
