import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideOutDown,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors, radii, shadows, spacing, touchTarget, typography } from '../theme/tokens';
import type { AppStrings } from '../i18n/strings';
import type { PendingAction } from '../types/assistant';
import { PillButton } from './PillButton';

interface ConfirmActionSheetProps {
  action: PendingAction | null;
  strings: AppStrings['confirmSheet'];
  onCancel: () => void;
  onConfirm: (action: PendingAction) => void;
}

export function ConfirmActionSheet({
  action,
  strings,
  onCancel,
  onConfirm,
}: ConfirmActionSheetProps) {
  const insets = useSafeAreaInsets();

  if (!action) {
    return null;
  }

  const isCall = action.kind === 'call';
  const isSms = action.kind === 'sms';
  const isSaveContact = action.kind === 'save_contact';
  const isCalendarAdd = action.kind === 'calendar_add';
  const isSetReminder = action.kind === 'set_reminder';
  const isLocationShare = action.kind === 'location_share';
  const contactName =
    action.id === 'preview-call' || action.id === 'preview-whatsapp'
      ? strings.familyContact
      : action.contactName;
  const title = isCall
    ? strings.callTitle(contactName)
    : isSms
      ? strings.smsTitle(contactName)
      : isSaveContact
        ? strings.saveContactTitle(contactName)
        : isCalendarAdd
          ? strings.calendarAddTitle(contactName)
          : isSetReminder
            ? strings.alarmTitle(action.detail)
            : isLocationShare
              ? strings.locationShareTitle(contactName)
              : strings.whatsappTitle(contactName);
  const relation =
    action.id === 'preview-call' || action.id === 'preview-whatsapp'
      ? strings.previewRelation
      : isCall
        ? strings.relationCall
        : isSms
          ? strings.relationSms
          : isSaveContact
            ? strings.relationNewContact
            : isCalendarAdd
              ? strings.relationCalendarEvent
              : isSetReminder
                ? strings.relationAlarm
                : isLocationShare
                  ? action.relation
                  : strings.relationWhatsapp;
  const detail =
    action.id === 'preview-call'
      ? strings.noCallDetail
      : action.id === 'preview-whatsapp'
        ? strings.noMessageDetail
        : action.detail;
  const messagePreview =
    action.id === 'preview-whatsapp'
      ? strings.sampleMessage
      : action.messagePreview;
  const confirmLabel = isCall
    ? strings.yesCall
    : isSaveContact
      ? strings.yesSave
      : isCalendarAdd
        ? strings.yesAddEvent
        : isSetReminder
          ? strings.yesSetAlarm
          : isLocationShare
            ? strings.yesShare
            : strings.yesSend;
  const cancelLabel = strings.cancel;

  const iconName: React.ComponentProps<typeof Feather>['name'] = isCall
    ? 'phone-call'
    : isSms
      ? 'message-square'
      : isSaveContact
        ? 'user-plus'
        : isCalendarAdd
          ? 'calendar'
          : isSetReminder
            ? 'clock'
            : isLocationShare
              ? 'map-pin'
              : 'message-circle';

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <Animated.View
          entering={FadeIn.duration(220)}
          exiting={FadeOut.duration(180)}
          style={styles.backdrop}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onCancel}
            accessibilityRole="button"
            accessibilityLabel="Close confirmation dialog"
          />
        </Animated.View>

        <Animated.View
          entering={SlideInDown.duration(320).easing(Easing.out(Easing.cubic))}
          exiting={SlideOutDown.duration(220)}
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, spacing.xl) + spacing.sm },
          ]}
        >
          <View style={styles.handle} />

          <View style={styles.iconCircle}>
            <Feather
              name={iconName}
              size={30}
              color={colors.accent}
            />
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>
            {relation} · {detail}
          </Text>

          {messagePreview ? (
            <View style={styles.previewBox}>
              <Text style={styles.previewText}>{messagePreview}</Text>
            </View>
          ) : null}

          <View style={styles.buttonRow}>
            <PillButton
              label={cancelLabel}
              variant="subtle"
              onPress={onCancel}
              style={styles.hugeButton}
            />
            <PillButton
              label={confirmLabel}
              variant="primary"
              onPress={() => onConfirm(action)}
              style={styles.hugeButton}
              leftIcon={
                <Feather
                  name={
                    isCall
                      ? 'phone'
                      : isSaveContact
                        ? 'user-plus'
                        : isCalendarAdd
                          ? 'calendar'
                          : isSetReminder
                            ? 'clock'
                            : isLocationShare
                              ? 'map-pin'
                              : 'send'
                  }
                  size={20}
                  color={colors.white}
                />
              }
            />
          </View>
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
    alignItems: 'center',
    ...shadows.sheet,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.borderStrong,
    marginBottom: spacing.xxl,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.title,
    fontSize: 26,
    lineHeight: 42,
    color: colors.textPrimary,
    textAlign: 'center',
    paddingTop: 6,
    paddingBottom: 2,
    includeFontPadding: true,
  },
  subtitle: {
    ...typography.body,
    fontSize: 19,
    lineHeight: 32,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
    paddingTop: 2,
    includeFontPadding: true,
  },
  previewBox: {
    width: '100%',
    backgroundColor: colors.background,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginTop: spacing.lg,
  },
  previewText: {
    ...typography.body,
    lineHeight: 32,
    color: colors.textPrimary,
    textAlign: 'center',
    paddingTop: 2,
    paddingBottom: 2,
    includeFontPadding: true,
  },
  buttonRow: {
    width: '100%',
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xxl,
  },
  hugeButton: {
    flex: 1,
    minHeight: Math.max(touchTarget.pillHeight + 8, 74),
    paddingHorizontal: spacing.md,
  },
});
