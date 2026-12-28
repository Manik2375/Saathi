import React, { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import {
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
} from 'expo-audio';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import { Feather } from '@expo/vector-icons';
import {
  getSmsPermissionAsync,
  requestSmsPermissionAsync,
} from '../../modules/saathi-sms';
import {
  getContactsPermissionAsync,
  requestCallPermissionAsync,
  requestContactsPermissionAsync,
} from '../../modules/saathi-actions';
import { PillButton } from '../components/PillButton';
import { getStrings } from '../i18n/strings';
import { PERMISSION_ITEMS } from '../services/mockAssistant';
import {
  colors,
  radii,
  shadows,
  spacing,
  touchTarget,
  typography,
} from '../theme/tokens';
import type { LanguageCode, PermissionKey, PermissionsMap } from '../types/assistant';

interface PermissionsScreenProps {
  languageCode: LanguageCode | null;
  permissions: PermissionsMap;
  onSetPermission: (key: PermissionKey, granted: boolean) => void;
  onTogglePermission: (key: PermissionKey) => void;
  onAllowAndContinue: () => void;
  onSkip: () => void;
  onBack?: () => void;
}

export function PermissionsScreen({
  languageCode,
  permissions,
  onSetPermission,
  onTogglePermission,
  onAllowAndContinue,
  onSkip,
  onBack,
}: PermissionsScreenProps) {
  const strings = getStrings(languageCode);
  const insets = useSafeAreaInsets();
  const grantedCount = Object.values(permissions).filter(Boolean).length;

  useEffect(() => {
    let active = true;

    async function syncRealPermissions() {
      const [mic, sms, gallery, camera, contacts] = await Promise.all([
        getRecordingPermissionsAsync(),
        getSmsPermissionAsync(),
        MediaLibrary.getPermissionsAsync(false, ['photo']),
        ImagePicker.getCameraPermissionsAsync(),
        getContactsPermissionAsync(),
      ]);

      if (!active) return;
      onSetPermission('microphone', mic.granted);
      onSetPermission('sms', sms);
      onSetPermission('gallery', gallery.granted);
      onSetPermission('camera', camera.granted);
      onSetPermission('contactsAndCalls', contacts);
    }

    void syncRealPermissions();

    return () => {
      active = false;
    };
  }, [onSetPermission]);

  const requestOne = async (key: PermissionKey) => {
    if (key === 'microphone') {
      const res = await requestRecordingPermissionsAsync();
      onSetPermission('microphone', res.granted);
      return;
    }
    if (key === 'sms') {
      const granted = await requestSmsPermissionAsync({
        title: strings.permissions.smsDialog.title,
        message: strings.permissions.smsDialog.message,
        buttonPositive: strings.permissions.smsDialog.allow,
        buttonNegative: strings.permissions.smsDialog.cancel,
      });
      onSetPermission('sms', granted);
      return;
    }
    if (key === 'gallery') {
      const res = await MediaLibrary.requestPermissionsAsync(false, ['photo']);
      onSetPermission('gallery', res.granted);
      return;
    }
    if (key === 'camera') {
      const res = await ImagePicker.requestCameraPermissionsAsync();
      onSetPermission('camera', res.granted);
      return;
    }
    if (key === 'contactsAndCalls') {
      const contactsGranted = await requestContactsPermissionAsync();
      if (contactsGranted) {
        await requestCallPermissionAsync();
      }
      onSetPermission('contactsAndCalls', contactsGranted);
      return;
    }
    onTogglePermission(key);
  };

  const handleRowPress = async (key: PermissionKey) => {
    void Haptics.selectionAsync();
    await requestOne(key);
  };

  const handleAllowPress = async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const mic = await requestRecordingPermissionsAsync();
    onSetPermission('microphone', mic.granted);

    const sms = await requestSmsPermissionAsync({
      title: strings.permissions.smsDialog.title,
      message: strings.permissions.smsDialog.message,
      buttonPositive: strings.permissions.smsDialog.allow,
      buttonNegative: strings.permissions.smsDialog.cancel,
    });
    onSetPermission('sms', sms);

    const gallery = await MediaLibrary.requestPermissionsAsync(false, ['photo']);
    onSetPermission('gallery', gallery.granted);

    const camera = await ImagePicker.requestCameraPermissionsAsync();
    onSetPermission('camera', camera.granted);

    const contacts = await requestContactsPermissionAsync();
    if (contacts) {
      await requestCallPermissionAsync();
    }
    onSetPermission('contactsAndCalls', contacts);

    onAllowAndContinue();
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
        <View style={styles.topRow}>
          {onBack ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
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
          ) : null}

          <View style={styles.stepPill}>
            <Text style={styles.stepText}>{strings.permissions.stepBadge}</Text>
          </View>
        </View>

        <Text style={styles.title}>{strings.permissions.title}</Text>
        <Text style={styles.subtitle}>{strings.permissions.subtitle}</Text>
      </View>

      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {PERMISSION_ITEMS.map((item) => {
          const isGranted = permissions[item.key];
          const copy = strings.permissions.items[item.key];
          return (
            <Pressable
              key={item.key}
              accessibilityRole="switch"
              accessibilityState={{ checked: isGranted }}
              accessibilityLabel={`${copy.title}. ${copy.description}. ${isGranted ? strings.permissions.allowed : strings.permissions.allow}`}
              onPress={() => {
                void handleRowPress(item.key);
              }}
              style={({ pressed }) => [
                styles.rowCard,
                isGranted && styles.rowCardGranted,
                pressed && styles.rowCardPressed,
              ]}
            >
              <View
                style={[
                  styles.iconBadge,
                  isGranted && styles.iconBadgeGranted,
                ]}
              >
                <Feather
                  name={item.icon}
                  size={25}
                  color={isGranted ? colors.success : colors.accent}
                />
              </View>

              <View style={styles.rowTextWrap}>
                <Text style={styles.rowTitle}>{copy.title}</Text>
                <Text style={styles.rowDescription}>{copy.description}</Text>
              </View>

              <View
                style={[
                  styles.statusPill,
                  isGranted ? styles.statusAllowed : styles.statusGrant,
                ]}
              >
                {isGranted ? (
                  <>
                    <Feather name="check" size={16} color={colors.success} />
                    <Text style={styles.statusAllowedText}>
                      {strings.permissions.allowed}
                    </Text>
                  </>
                ) : (
                  <Text style={styles.statusGrantText}>
                    {strings.permissions.allow}
                  </Text>
                )}
              </View>
            </Pressable>
          );
        })}

        <Text style={styles.noteText}>
          {strings.permissions.enabledCount(grantedCount, PERMISSION_ITEMS.length)}
        </Text>
      </ScrollView>

      <View style={styles.footer}>
        <PillButton
          label={strings.permissions.allowAndContinue}
          onPress={() => {
            void handleAllowPress();
          }}
          style={styles.cta}
        />
        <PillButton
          label={strings.permissions.skip}
          variant="ghost"
          onPress={onSkip}
          style={styles.skipButton}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.xl,
  },
  header: {
    marginBottom: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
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
    ...shadows.card,
  },
  backButtonPressed: {
    backgroundColor: colors.surfaceSubtle,
  },
  stepPill: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: 8,
  },
  stepText: {
    ...typography.label,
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
    marginTop: spacing.xs,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  rowCard: {
    minHeight: 92,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    ...shadows.card,
  },
  rowCardGranted: {
    borderColor: 'rgba(36, 122, 83, 0.25)',
  },
  rowCardPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.985 }],
  },
  iconBadge: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadgeGranted: {
    backgroundColor: colors.successSoft,
  },
  rowTextWrap: {
    flex: 1,
  },
  rowTitle: {
    ...typography.cardTitle,
    color: colors.textPrimary,
    paddingTop: 2,
    includeFontPadding: true,
  },
  rowDescription: {
    ...typography.label,
    color: colors.textSecondary,
    marginTop: 2,
    includeFontPadding: true,
  },
  statusPill: {
    minWidth: 86,
    minHeight: 46,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  statusGrant: {
    backgroundColor: colors.surfaceSubtle,
  },
  statusGrantText: {
    ...typography.label,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  statusAllowed: {
    backgroundColor: colors.successSoft,
  },
  statusAllowedText: {
    ...typography.label,
    fontWeight: '600',
    color: colors.success,
  },
  noteText: {
    ...typography.label,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  footer: {
    paddingTop: spacing.md,
    gap: spacing.xs,
  },
  cta: {
    width: '100%',
    minHeight: touchTarget.pillHeight,
  },
  skipButton: {
    alignSelf: 'center',
  },
});
