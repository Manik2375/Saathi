import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Feather } from '@expo/vector-icons';
import { PillButton } from '../components/PillButton';
import { getStrings } from '../i18n/strings';
import { SUPPORTED_LANGUAGES } from '../services/mockAssistant';
import {
  colors,
  radii,
  shadows,
  spacing,
  touchTarget,
  typography,
} from '../theme/tokens';
import type { LanguageCode } from '../types/assistant';

interface LanguageScreenProps {
  selectedLanguage: LanguageCode | null;
  onSelectLanguage: (code: LanguageCode) => void;
  onContinue: () => void;
  onBack?: () => void;
  isSwitching?: boolean;
}

export function LanguageScreen({
  selectedLanguage,
  onSelectLanguage,
  onContinue,
  onBack,
  isSwitching = false,
}: LanguageScreenProps) {
  const insets = useSafeAreaInsets();
  const strings = getStrings(selectedLanguage);

  const handleSelect = (code: LanguageCode) => {
    void Haptics.selectionAsync();
    onSelectLanguage(code);
  };

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + spacing.lg,
          paddingBottom: Math.max(insets.bottom, spacing.xl) + spacing.md,
        },
      ]}
    >
      <View style={styles.header}>
        {onBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.language.back}
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onBack();
            }}
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.backButtonPressed,
            ]}
          >
            <Feather name="arrow-left" size={24} color={colors.textPrimary} />
          </Pressable>
        ) : (
          <View style={styles.stepPill}>
            <Text style={styles.stepText}>{strings.language.stepBadge}</Text>
          </View>
        )}

        <Text style={styles.title}>{strings.language.title}</Text>
        <Text style={styles.subtitle}>{strings.language.subtitle}</Text>
      </View>

      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {SUPPORTED_LANGUAGES.map((lang) => {
          const isSelected = selectedLanguage === lang.code;
          return (
            <Pressable
              key={lang.code}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${lang.englishName}, ${lang.nativeName}`}
              onPress={() => handleSelect(lang.code)}
              style={({ pressed }) => [
                styles.optionCard,
                isSelected && styles.optionCardSelected,
                pressed && styles.optionCardPressed,
              ]}
            >
              <View style={styles.optionLabels}>
                <Text
                  style={[
                    styles.nativeName,
                    isSelected && styles.nativeNameSelected,
                  ]}
                >
                  {lang.nativeName}
                </Text>
                <Text style={styles.englishName}>{lang.englishName}</Text>
              </View>

              <View
                style={[
                  styles.checkCircle,
                  isSelected && styles.checkCircleSelected,
                ]}
              >
                {isSelected ? (
                  <Feather name="check" size={20} color={colors.white} />
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.footer}>
        <PillButton
          label={isSwitching ? strings.language.save : strings.language.continue}
          disabled={!selectedLanguage}
          onPress={onContinue}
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
  },
  header: {
    marginBottom: spacing.lg,
  },
  backButton: {
    width: touchTarget.minSize,
    height: touchTarget.minSize,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    marginLeft: -2,
  },
  backButtonPressed: {
    backgroundColor: colors.surfaceSubtle,
  },
  stepPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    marginBottom: spacing.lg,
  },
  stepText: {
    ...typography.label,
    fontSize: 15,
    lineHeight: 25,
    color: colors.textSecondary,
    paddingTop: 2,
    includeFontPadding: true,
  },
  title: {
    ...typography.title,
    color: colors.textPrimary,
    paddingTop: 6,
    includeFontPadding: true,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    paddingTop: 2,
    includeFontPadding: true,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  optionCard: {
    minHeight: 78,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...shadows.card,
  },
  optionCardSelected: {
    borderColor: colors.accent,
    borderWidth: 2,
    backgroundColor: colors.accentSoft,
  },
  optionCardPressed: {
    opacity: 0.92,
  },
  optionLabels: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.md,
    flex: 1,
  },
  nativeName: {
    fontSize: 22,
    lineHeight: 36,
    fontWeight: '600',
    color: colors.textPrimary,
    paddingTop: 4,
    paddingBottom: 2,
    includeFontPadding: true,
  },
  nativeNameSelected: {
    color: colors.accentDeep,
  },
  englishName: {
    ...typography.body,
    color: colors.textSecondary,
    includeFontPadding: true,
  },
  checkCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  checkCircleSelected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  footer: {
    paddingTop: spacing.lg,
  },
  cta: {
    width: '100%',
    minHeight: 68,
  },
});
