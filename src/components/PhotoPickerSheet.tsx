import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideOutDown,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Feather } from '@expo/vector-icons';
import { colors, radii, shadows, spacing, touchTarget, typography } from '../theme/tokens';
import type { AppStrings } from '../i18n/strings';
import { PillButton } from './PillButton';

interface PhotoPickerSheetProps {
  visible: boolean;
  strings: AppStrings['photoSheet'];
  onClose: () => void;
  onTakePhoto: () => void;
  onChooseGallery: () => void;
}

export function PhotoPickerSheet({
  visible,
  strings,
  onClose,
  onTakePhoto,
  onChooseGallery,
}: PhotoPickerSheetProps) {
  const insets = useSafeAreaInsets();

  if (!visible) {
    return null;
  }

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Animated.View
          entering={FadeIn.duration(220)}
          exiting={FadeOut.duration(160)}
          style={styles.backdrop}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close photo options"
          />
        </Animated.View>

        <Animated.View
          entering={SlideInDown.duration(340).easing(Easing.out(Easing.cubic))}
          exiting={SlideOutDown.duration(220)}
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, spacing.xl) + spacing.md },
          ]}
        >
          <View style={styles.handle} />
          <Text style={styles.title}>{strings.title}</Text>
          <Text style={styles.subtitle}>{strings.subtitle}</Text>

          <View style={styles.optionsGroup}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.takePhotoTitle}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                onTakePhoto();
              }}
              style={({ pressed }) => [
                styles.optionRow,
                pressed && styles.optionRowPressed,
              ]}
            >
              <View style={styles.iconCircle}>
                <Feather name="camera" size={26} color={colors.accent} />
              </View>
              <View style={styles.optionText}>
                <Text style={styles.optionTitle}>{strings.takePhotoTitle}</Text>
                <Text style={styles.optionSubtitle}>{strings.takePhotoSubtitle}</Text>
              </View>
              <Feather name="chevron-right" size={22} color={colors.textMuted} />
            </Pressable>

            <View style={styles.divider} />

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.galleryTitle}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                onChooseGallery();
              }}
              style={({ pressed }) => [
                styles.optionRow,
                pressed && styles.optionRowPressed,
              ]}
            >
              <View style={styles.iconCircle}>
                <Feather name="image" size={26} color={colors.accent} />
              </View>
              <View style={styles.optionText}>
                <Text style={styles.optionTitle}>{strings.galleryTitle}</Text>
                <Text style={styles.optionSubtitle}>{strings.gallerySubtitle}</Text>
              </View>
              <Feather name="chevron-right" size={22} color={colors.textMuted} />
            </Pressable>
          </View>

          <PillButton
            label={strings.cancel}
            variant="subtle"
            onPress={onClose}
            style={styles.cancelBtn}
          />
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.scrim,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.md,
    ...shadows.sheet,
  },
  handle: {
    alignSelf: 'center',
    width: 48,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.borderStrong,
    marginBottom: spacing.xl,
  },
  title: {
    ...typography.title,
    fontSize: 28,
    lineHeight: 42,
    paddingTop: 4,
    includeFontPadding: true,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.body,
    lineHeight: 30,
    paddingTop: 2,
    includeFontPadding: true,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    marginBottom: spacing.xl,
  },
  optionsGroup: {
    backgroundColor: colors.background,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  optionRow: {
    minHeight: 104,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  optionRowPressed: {
    backgroundColor: colors.surfaceSubtle,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: {
    flex: 1,
    gap: 2,
  },
  optionTitle: {
    ...typography.cardTitle,
    fontSize: 21,
    lineHeight: 34,
    paddingTop: 3,
    includeFontPadding: true,
    color: colors.textPrimary,
  },
  optionSubtitle: {
    ...typography.label,
    fontSize: 16,
    lineHeight: 26,
    paddingTop: 2,
    includeFontPadding: true,
    color: colors.textMuted,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 92,
  },
  cancelBtn: {
    marginTop: spacing.xl,
    width: '100%',
    minHeight: Math.max(touchTarget.pillHeight + 4, 70),
    paddingVertical: 12,
  },
});
