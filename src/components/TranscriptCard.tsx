import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { formatDuration } from '../services/mockAssistant';
import type { AppStrings } from '../i18n/strings';
import { colors, radii, shadows, spacing, touchTarget, typography } from '../theme/tokens';
import type { ActivityCardData, PendingAction } from '../types/assistant';

interface TranscriptCardProps {
  card: ActivityCardData | null;
  strings: AppStrings['transcript'];
  isPlaying?: boolean;
  isPlayingReply?: boolean;
  onTogglePlayback?: () => void;
  onToggleReplyPlayback?: () => void;
  onRetrySend?: () => void;
  onChangePhoto?: () => void;
  onDismiss?: () => void;
  onReviewAction?: (action: PendingAction) => void;
}

export function TranscriptCard({
  card,
  strings,
  isPlaying = false,
  isPlayingReply = false,
  onTogglePlayback,
  onToggleReplyPlayback,
  onRetrySend,
  onChangePhoto,
  onDismiss,
  onReviewAction,
}: TranscriptCardProps) {
  if (!card) {
    return null;
  }

  const formatBytes = (bytes?: number) => {
    if (!bytes || bytes <= 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <Animated.View
      key={card.id}
      entering={FadeInDown.springify().damping(18).stiffness(220)}
      exiting={FadeOut.duration(180)}
      style={styles.card}
    >
      {card.kind === 'response' ? (
        <>
          <View style={styles.headerRow}>
            <View style={styles.dot} />
            <Text style={styles.label}>
              {strings.saathiReply} · {formatDuration(card.durationMillis)}
            </Text>
            {card.usedSms ? (
              <View style={styles.smsChip}>
                <Feather name="message-square" size={12} color={colors.accentDeep} />
                <Text style={styles.smsChipText}>{strings.smsCheckedBadge}</Text>
              </View>
            ) : null}
            {card.usedDocument ? (
              <View style={styles.smsChip}>
                <Feather name="file-text" size={12} color={colors.accentDeep} />
                <Text style={styles.smsChipText}>{strings.docFromBadge}</Text>
              </View>
            ) : null}
            {onDismiss ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Dismiss reply"
                onPress={onDismiss}
                hitSlop={12}
                style={styles.closeBtn}
              >
                <Feather name="x" size={18} color={colors.textMuted} />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.youSaidBubble}>
            <Text style={styles.miniLabel}>{strings.youSaid}</Text>
            <Text style={styles.youSaidText}>
              {card.transcript ? `“${card.transcript}”` : strings.noWordsHeard}
            </Text>
          </View>

          <View style={styles.answerSection}>
            <Text style={styles.answerText}>{card.answer}</Text>
          </View>

          <View style={styles.replyControlsRow}>
            {card.audioUrl && onToggleReplyPlayback ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isPlayingReply ? strings.stopPlayback : strings.playReply}
                onPress={onToggleReplyPlayback}
                style={({ pressed }) => [
                  styles.replyPlayButton,
                  pressed && styles.actionButtonPressed,
                ]}
              >
                <Feather
                  name={isPlayingReply ? 'square' : 'volume-2'}
                  size={18}
                  color={colors.accentDeep}
                />
                <Text style={styles.replyPlayText}>
                  {isPlayingReply ? strings.stopPlayback : strings.playReply}
                </Text>
              </Pressable>
            ) : null}

            {onTogglePlayback ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isPlaying ? strings.stopPlayback : strings.playBack}
                onPress={onTogglePlayback}
                style={({ pressed }) => [
                  styles.subtleActionButton,
                  pressed && styles.actionButtonPressed,
                ]}
              >
                <Feather
                  name={isPlaying ? 'square' : 'play'}
                  size={16}
                  color={colors.textSecondary}
                />
                <Text style={styles.subtleActionText}>
                  {isPlaying ? strings.stopPlayback : strings.playBack}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </>
      ) : card.kind === 'recording' ? (
        <>
          <View style={styles.headerRow}>
            <View style={[styles.dot, card.errorMessage ? styles.dotError : null]} />
            <Text style={styles.label}>
              {card.errorMessage
                ? strings.serverFailedTitle
                : strings.voiceCaptured(formatDuration(card.durationMillis))}
            </Text>
            {onDismiss ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Dismiss card"
                onPress={onDismiss}
                hitSlop={12}
                style={styles.closeBtn}
              >
                <Feather name="x" size={18} color={colors.textMuted} />
              </Pressable>
            ) : null}
          </View>

          <Text style={styles.bodyText}>{strings.voiceBody}</Text>
          {card.errorMessage ? (
            <Text style={styles.errorDetail}>{card.errorMessage}</Text>
          ) : null}

          <View style={styles.dualRow}>
            {onTogglePlayback ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isPlaying ? strings.stopPlayback : strings.playBack}
                onPress={onTogglePlayback}
                style={({ pressed }) => [
                  styles.dualButton,
                  styles.dualSecondary,
                  pressed && styles.actionButtonPressed,
                ]}
              >
                <Feather
                  name={isPlaying ? 'square' : 'play'}
                  size={18}
                  color={colors.textPrimary}
                />
                <Text style={styles.dualSecondaryText} numberOfLines={1}>
                  {isPlaying ? strings.stopPlayback : strings.playBack}
                </Text>
              </Pressable>
            ) : null}

            {onRetrySend ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={strings.retrySend}
                onPress={onRetrySend}
                style={({ pressed }) => [
                  styles.dualButton,
                  styles.dualPrimary,
                  pressed && styles.actionButtonPressed,
                ]}
              >
                <Feather name="rotate-cw" size={18} color={colors.white} />
                <Text style={styles.dualPrimaryText} numberOfLines={1}>
                  {strings.retrySend}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </>
      ) : card.kind === 'photo' ? (
        <>
          <View style={styles.headerRow}>
            <View style={styles.dot} />
            <Text style={styles.label}>
              {card.source === 'camera' ? strings.photoTaken : strings.photoSelected}
            </Text>
            {onDismiss ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear photo"
                onPress={onDismiss}
                hitSlop={12}
                style={styles.closeBtn}
              >
                <Feather name="x" size={18} color={colors.textMuted} />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.photoPreviewWrap}>
            <Image
              source={{ uri: card.uri }}
              style={styles.photoPreview}
              resizeMode="cover"
            />
          </View>

          <Text style={styles.metaText}>
            {card.fileName ? `${card.fileName} · ` : ''}
            {card.width} × {card.height}
          </Text>

          <Text style={styles.bodyText}>
            {card.source === 'camera'
              ? strings.photoBodyCamera
              : strings.photoBodyGallery}
          </Text>

          {onChangePhoto ? (
            <Pressable
              accessibilityRole="button"
              onPress={onChangePhoto}
              style={({ pressed }) => [
                styles.actionButton,
                pressed && styles.actionButtonPressed,
              ]}
            >
              <Feather name="camera" size={20} color={colors.accentDeep} />
              <Text style={styles.actionButtonText}>{strings.pickAnotherPhoto}</Text>
            </Pressable>
          ) : null}
        </>
      ) : card.kind === 'shared' ? (
        <>
          <View style={styles.headerRow}>
            <View style={styles.dot} />
            <Text style={styles.label}>
              {card.itemKind === 'text' ? strings.sharedTextBadge : strings.sharedFileBadge}
            </Text>
            {onDismiss ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Dismiss shared file"
                onPress={onDismiss}
                hitSlop={12}
                style={styles.closeBtn}
              >
                <Feather name="x" size={18} color={colors.textMuted} />
              </Pressable>
            ) : null}
          </View>

          {card.itemKind === 'image' && card.uri ? (
            <View style={styles.photoPreviewWrap}>
              <Image
                source={{ uri: card.uri }}
                style={styles.photoPreview}
                resizeMode="cover"
              />
            </View>
          ) : card.itemKind === 'text' && card.text ? (
            <View style={styles.sharedTextBox}>
              <Text style={styles.sharedQuote}>{card.text}</Text>
            </View>
          ) : (
            <View style={styles.fileBadgeRow}>
              <View style={styles.fileIconCircle}>
                <Feather
                  name={card.itemKind === 'pdf' ? 'file-text' : 'paperclip'}
                  size={26}
                  color={colors.accent}
                />
              </View>
              <View style={styles.fileTextWrap}>
                <Text style={styles.fileName} numberOfLines={2}>
                  {card.fileName}
                </Text>
                <Text style={styles.metaText}>
                  {card.mimeType}
                  {card.sizeBytes ? ` · ${formatBytes(card.sizeBytes)}` : ''}
                </Text>
              </View>
            </View>
          )}

          {card.itemKind === 'image' ? (
            <Text style={styles.metaText}>
              {card.fileName}
              {card.sizeBytes ? ` · ${formatBytes(card.sizeBytes)}` : ''}
            </Text>
          ) : null}

          {card.extraCount && card.extraCount > 0 ? (
            <Text style={styles.extraFilesText}>
              {strings.sharedMoreFiles(card.extraCount)}
            </Text>
          ) : null}

          <Text style={styles.bodyText}>{strings.sharedReadyBody}</Text>
        </>
      ) : card.kind === 'document' ? (
        <>
          <View style={styles.headerRow}>
            <View style={styles.dot} />
            <Text style={styles.label}>{strings.docExplainedTitle}</Text>
            {onDismiss ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Dismiss document card"
                onPress={onDismiss}
                hitSlop={12}
                style={styles.closeBtn}
              >
                <Feather name="x" size={18} color={colors.textMuted} />
              </Pressable>
            ) : null}
          </View>

          {card.mimeType.startsWith('image/') && card.uri ? (
            <View style={styles.docThumbRow}>
              <Image
                source={{ uri: card.uri }}
                style={styles.docThumb}
                resizeMode="cover"
              />
              <View style={styles.fileTextWrap}>
                <Text style={styles.fileName} numberOfLines={2}>
                  {card.fileName}
                </Text>
                <Text style={styles.metaText}>{strings.askDocHintShort}</Text>
              </View>
            </View>
          ) : (
            <View style={styles.fileBadgeRow}>
              <View style={styles.fileIconCircle}>
                <Feather name="file-text" size={24} color={colors.accent} />
              </View>
              <View style={styles.fileTextWrap}>
                <Text style={styles.fileName} numberOfLines={2}>
                  {card.fileName}
                </Text>
                <Text style={styles.metaText}>{strings.askDocHintShort}</Text>
              </View>
            </View>
          )}

          <View style={styles.answerSection}>
            <Text style={styles.answerText}>{card.answer}</Text>
          </View>

          {card.audioUrl && onToggleReplyPlayback ? (
            <View style={styles.replyControlsRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isPlayingReply ? strings.stopPlayback : strings.playReply}
                onPress={onToggleReplyPlayback}
                style={({ pressed }) => [
                  styles.replyPlayButton,
                  pressed && styles.actionButtonPressed,
                ]}
              >
                <Feather
                  name={isPlayingReply ? 'square' : 'volume-2'}
                  size={18}
                  color={colors.accentDeep}
                />
                <Text style={styles.replyPlayText}>
                  {isPlayingReply ? strings.stopPlayback : strings.playReply}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </>
      ) : (
        <>
          <View style={styles.headerRow}>
            <View style={styles.dot} />
            <Text style={styles.label}>{card.title}</Text>
            {onDismiss ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Dismiss card"
                onPress={onDismiss}
                hitSlop={12}
                style={styles.closeBtn}
              >
                <Feather name="x" size={18} color={colors.textMuted} />
              </Pressable>
            ) : null}
          </View>
          <Text style={styles.bodyText}>{card.message}</Text>

          {card.pendingAction && onReviewAction ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Preview ${card.pendingAction.kind} confirmation`}
              onPress={() => onReviewAction(card.pendingAction!)}
              style={({ pressed }) => [
                styles.actionButton,
                pressed && styles.actionButtonPressed,
              ]}
            >
              <Feather
                name={card.pendingAction.kind === 'call' ? 'phone' : 'message-circle'}
                size={20}
                color={colors.accentDeep}
              />
              <Text style={styles.actionButtonText}>
                {card.pendingAction.kind === 'call'
                  ? strings.openCallConfirm
                  : strings.openWhatsappConfirm}
              </Text>
              <Feather name="chevron-right" size={20} color={colors.accentDeep} />
            </Pressable>
          ) : null}
        </>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
    ...shadows.card,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.sm,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.accent,
  },
  dotError: {
    backgroundColor: colors.danger,
  },
  smsChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.accentSoft,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  smsChipText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
    color: colors.accentDeep,
    includeFontPadding: true,
  },
  youSaidBubble: {
    backgroundColor: colors.background,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
    gap: 4,
  },
  miniLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  youSaidText: {
    fontSize: 17,
    lineHeight: 24,
    color: colors.textSecondary,
    fontWeight: '400',
  },
  answerSection: {
    paddingHorizontal: 2,
  },
  answerText: {
    fontSize: 21,
    lineHeight: 34,
    fontWeight: '500',
    color: colors.textPrimary,
    letterSpacing: -0.2,
    includeFontPadding: true,
    paddingTop: 2,
  },
  replyControlsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  replyPlayButton: {
    minHeight: 46,
    borderRadius: radii.pill,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  replyPlayText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.accentDeep,
  },
  subtleActionButton: {
    minHeight: 46,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSubtle,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subtleActionText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  errorDetail: {
    marginTop: spacing.sm,
    fontSize: 14,
    lineHeight: 20,
    color: colors.danger,
    backgroundColor: colors.dangerSoft,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  dualRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  dualButton: {
    flex: 1,
    minHeight: touchTarget.minSize,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dualSecondary: {
    backgroundColor: colors.surfaceSubtle,
  },
  dualSecondaryText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    flexShrink: 1,
  },
  dualPrimary: {
    backgroundColor: colors.accent,
  },
  dualPrimaryText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.white,
    flexShrink: 1,
  },
  label: {
    ...typography.label,
    flex: 1,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    paddingTop: 2,
    includeFontPadding: true,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoPreviewWrap: {
    width: '100%',
    height: 190,
    borderRadius: radii.md,
    overflow: 'hidden',
    backgroundColor: colors.surfaceSubtle,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  photoPreview: {
    width: '100%',
    height: '100%',
  },
  docThumbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.background,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  docThumb: {
    width: 58,
    height: 58,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceSubtle,
  },
  metaText: {
    ...typography.label,
    fontSize: 15,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  sharedTextBox: {
    backgroundColor: colors.background,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  sharedQuote: {
    ...typography.body,
    color: colors.textPrimary,
  },
  fileBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.background,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  fileIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileTextWrap: {
    flex: 1,
  },
  fileName: {
    ...typography.bodyMedium,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  extraFilesText: {
    ...typography.label,
    fontWeight: '600',
    color: colors.accentDeep,
    marginBottom: spacing.xs,
  },
  bodyText: {
    ...typography.body,
    lineHeight: 30,
    color: colors.textPrimary,
    includeFontPadding: true,
    paddingTop: 2,
  },
  actionButton: {
    marginTop: spacing.lg,
    minHeight: touchTarget.minSize + 4,
    borderRadius: radii.pill,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  actionButtonPressed: {
    opacity: 0.85,
  },
  actionButtonText: {
    ...typography.button,
    fontSize: 17,
    color: colors.accentDeep,
  },
});
