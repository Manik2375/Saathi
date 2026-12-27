import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { getRecordingPermissionsAsync, requestRecordingPermissionsAsync } from 'expo-audio';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import { AssetField, MediaType, Query, type AssetInfo } from 'expo-media-library';
import { Feather } from '@expo/vector-icons';
import {
  getSmsPermissionAsync,
  readSmsInboxAsync,
  requestSmsPermissionAsync,
  type SmsMessage,
} from '../../modules/saathi-sms';
import {
  getCallPermissionAsync,
  getContactsPermissionAsync,
  getSendSmsPermissionAsync,
  requestCallPermissionAsync,
  requestContactsPermissionAsync,
  requestSendSmsPermissionAsync,
  searchContactsAsync,
  type ContactMatch,
} from '../../modules/saathi-actions';
import { PillButton } from '../components/PillButton';
import {
  colors,
  radii,
  shadows,
  spacing,
  touchTarget,
  typography,
} from '../theme/tokens';

type InspectorTab = 'gallery' | 'sms' | 'contacts' | 'status';

interface DevInspectorScreenProps {
  onBack: () => void;
}

interface RealPermSnapshot {
  microphone: boolean;
  sms: boolean;
  gallery: boolean;
  camera: boolean;
  contacts: boolean;
  call: boolean;
  sendSms: boolean;
}

function formatTimestamp(ms: number | null): string {
  if (!ms) return 'Unknown date';
  // MediaLibrary creationTime may be in seconds or milliseconds
  const normalized = ms < 1_000_000_000_000 ? ms * 1000 : ms;
  try {
    return new Date(normalized).toLocaleString();
  } catch {
    return String(ms);
  }
}

export function DevInspectorScreen({ onBack }: DevInspectorScreenProps) {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<InspectorTab>('gallery');
  const [loading, setLoading] = useState(false);

  const [permStatus, setPermStatus] = useState<RealPermSnapshot>({
    microphone: false,
    sms: false,
    gallery: false,
    camera: false,
    contacts: false,
    call: false,
    sendSms: false,
  });

  const [photos, setPhotos] = useState<AssetInfo[]>([]);
  const [messages, setMessages] = useState<SmsMessage[]>([]);
  const [contacts, setContacts] = useState<ContactMatch[]>([]);
  const [selectedPhoto, setSelectedPhoto] = useState<AssetInfo | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorText(null);
    try {
      const [mic, sms, gallery, camera, readContacts, callPhone, sendSms] = await Promise.all([
        getRecordingPermissionsAsync(),
        getSmsPermissionAsync(),
        MediaLibrary.getPermissionsAsync(false, ['photo']),
        ImagePicker.getCameraPermissionsAsync(),
        getContactsPermissionAsync(),
        getCallPermissionAsync(),
        getSendSmsPermissionAsync(),
      ]);

      setPermStatus({
        microphone: mic.granted,
        sms,
        gallery: gallery.granted,
        camera: camera.granted,
        contacts: readContacts,
        call: callPhone,
        sendSms,
      });

      if (gallery.granted) {
        try {
          const assets = await new Query()
            .eq(AssetField.MEDIA_TYPE, MediaType.IMAGE)
            .orderBy({ key: AssetField.CREATION_TIME, ascending: false })
            .limit(30)
            .exe();
          const infos = await Promise.all(assets.map((asset) => asset.getInfo()));
          setPhotos(infos);
        } catch {
          setErrorText('Could not read gallery items on this device.');
          setPhotos([]);
        }
      } else {
        setPhotos([]);
      }

      if (sms) {
        try {
          const inbox = await readSmsInboxAsync(40);
          setMessages(inbox);
        } catch {
          setErrorText('Could not read SMS inbox on this device.');
          setMessages([]);
        }
      } else {
        setMessages([]);
      }

      if (readContacts) {
        try {
          const list = await searchContactsAsync([]);
          setContacts(list);
        } catch {
          setErrorText('Could not read contacts on this device.');
          setContacts([]);
        }
      } else {
        setContacts([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleRequest = async (kind: keyof RealPermSnapshot) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (kind === 'microphone') {
      await requestRecordingPermissionsAsync();
    } else if (kind === 'sms') {
      await requestSmsPermissionAsync();
    } else if (kind === 'gallery') {
      await MediaLibrary.requestPermissionsAsync(false, ['photo']);
    } else if (kind === 'camera') {
      await ImagePicker.requestCameraPermissionsAsync();
    } else if (kind === 'contacts') {
      await requestContactsPermissionAsync();
    } else if (kind === 'call') {
      await requestCallPermissionAsync();
    } else if (kind === 'sendSms') {
      await requestSendSmsPermissionAsync();
    }
    await loadAll();
  };

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + spacing.md,
          paddingBottom: Math.max(insets.bottom, spacing.lg),
        },
      ]}
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to home"
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onBack();
          }}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
        >
          <Feather name="arrow-left" size={24} color={colors.textPrimary} />
        </Pressable>

        <View style={styles.titleWrap}>
          <View style={styles.devDotRow}>
            <View style={styles.greenDot} />
            <Text style={styles.eyebrow}>DEV MODE</Text>
          </View>
          <Text style={styles.title}>Data Inspector</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Refresh data"
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            void loadAll();
          }}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
        >
          <Feather name="refresh-cw" size={21} color={colors.textPrimary} />
        </Pressable>
      </View>

      {/* Apple-style segmented control */}
      <View style={styles.segmentWrap}>
        {(
          [
            { id: 'gallery', label: `Gallery (${photos.length})` },
            { id: 'sms', label: `SMS (${messages.length})` },
            { id: 'contacts', label: `Contacts (${contacts.length})` },
            { id: 'status', label: 'Status' },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => {
                void Haptics.selectionAsync();
                setTab(item.id);
              }}
              style={[styles.segmentBtn, active && styles.segmentBtnActive]}
            >
              <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {errorText ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{errorText}</Text>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.stateText}>Reading device data...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {tab === 'gallery' ? (
            !permStatus.gallery ? (
              <Animated.View entering={FadeInDown.duration(260)} style={styles.emptyCard}>
                <Feather name="image" size={38} color={colors.accent} />
                <Text style={styles.emptyTitle}>Gallery permission needed</Text>
                <Text style={styles.emptyBody}>
                  Allow Gallery access to inspect real photos coming from this phone.
                </Text>
                <PillButton
                  label="Allow Gallery Access"
                  onPress={() => {
                    void handleRequest('gallery');
                  }}
                  style={styles.emptyBtn}
                />
              </Animated.View>
            ) : photos.length === 0 ? (
              <View style={styles.emptyCard}>
                <Feather name="image" size={36} color={colors.textMuted} />
                <Text style={styles.emptyTitle}>No photos found</Text>
                <Text style={styles.emptyBody}>
                  Gallery access is granted, but no images were returned.
                </Text>
              </View>
            ) : (
              <Animated.View entering={FadeIn.duration(240)} style={styles.grid}>
                {photos.map((photo) => (
                  <Pressable
                    key={photo.id}
                    accessibilityRole="button"
                    accessibilityLabel={photo.filename || 'Inspect photo'}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setSelectedPhoto(photo);
                    }}
                    style={({ pressed }) => [
                      styles.thumbWrap,
                      pressed && styles.thumbPressed,
                    ]}
                  >
                    <Image
                      source={{ uri: photo.uri }}
                      style={styles.thumbImage}
                      resizeMode="cover"
                    />
                  </Pressable>
                ))}
              </Animated.View>
            )
          ) : null}

          {tab === 'sms' ? (
            !permStatus.sms ? (
              <Animated.View entering={FadeInDown.duration(260)} style={styles.emptyCard}>
                <Feather name="message-square" size={38} color={colors.accent} />
                <Text style={styles.emptyTitle}>SMS permission needed</Text>
                <Text style={styles.emptyBody}>
                  Allow SMS access to inspect real inbox messages read from Android.
                </Text>
                <PillButton
                  label="Allow SMS Access"
                  onPress={() => {
                    void handleRequest('sms');
                  }}
                  style={styles.emptyBtn}
                />
              </Animated.View>
            ) : messages.length === 0 ? (
              <View style={styles.emptyCard}>
                <Feather name="inbox" size={36} color={colors.textMuted} />
                <Text style={styles.emptyTitle}>No SMS messages</Text>
                <Text style={styles.emptyBody}>
                  SMS permission is granted, and the inbox query returned 0 messages.
                </Text>
              </View>
            ) : (
              <Animated.View entering={FadeIn.duration(240)} style={styles.smsList}>
                {messages.map((msg) => (
                  <View key={msg.id} style={styles.smsCard}>
                    <View style={styles.smsTopRow}>
                      <View style={styles.senderRow}>
                        {!msg.read ? <View style={styles.unreadDot} /> : null}
                        <Text style={styles.smsSender}>{msg.address}</Text>
                      </View>
                      <Text style={styles.smsDate}>{formatTimestamp(msg.date)}</Text>
                    </View>
                    <Text style={styles.smsBody}>{msg.body}</Text>
                  </View>
                ))}
              </Animated.View>
            )
          ) : null}

          {tab === 'contacts' ? (
            !permStatus.contacts ? (
              <Animated.View entering={FadeInDown.duration(260)} style={styles.emptyCard}>
                <Feather name="users" size={38} color={colors.accent} />
                <Text style={styles.emptyTitle}>Contacts permission needed</Text>
                <Text style={styles.emptyBody}>
                  Allow Contacts access to inspect real contacts available for voice calling and messaging.
                </Text>
                <PillButton
                  label="Allow Contacts Access"
                  onPress={() => {
                    void handleRequest('contacts');
                  }}
                  style={styles.emptyBtn}
                />
              </Animated.View>
            ) : contacts.length === 0 ? (
              <View style={styles.emptyCard}>
                <Feather name="users" size={36} color={colors.textMuted} />
                <Text style={styles.emptyTitle}>No contacts found</Text>
                <Text style={styles.emptyBody}>
                  Contacts permission is granted, and 0 phone contacts were returned.
                </Text>
              </View>
            ) : (
              <Animated.View entering={FadeIn.duration(240)} style={styles.smsList}>
                {contacts.map((contact) => (
                  <View key={`${contact.id}-${contact.number}`} style={styles.contactCard}>
                    <View style={styles.contactAvatar}>
                      <Text style={styles.contactInitial}>
                        {(contact.name[0] || '?').toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.statusLabelWrap}>
                      <Text style={styles.smsSender}>{contact.name}</Text>
                      <Text style={styles.smsDate}>{contact.number}</Text>
                    </View>
                  </View>
                ))}
              </Animated.View>
            )
          ) : null}

          {tab === 'status' ? (
            <Animated.View entering={FadeInDown.duration(260)} style={styles.statusCard}>
              {(
                [
                  { key: 'microphone', label: 'Microphone', icon: 'mic' },
                  { key: 'sms', label: 'SMS Inbox', icon: 'message-square' },
                  { key: 'gallery', label: 'Gallery Photos', icon: 'image' },
                  { key: 'camera', label: 'Camera', icon: 'camera' },
                  { key: 'contacts', label: 'Contacts', icon: 'users' },
                  { key: 'call', label: 'Direct Phone Calls', icon: 'phone-call' },
                  { key: 'sendSms', label: 'Send SMS', icon: 'send' },
                ] as const
              ).map((row, idx, arr) => {
                const granted = permStatus[row.key];
                return (
                  <View key={row.key}>
                    <View style={styles.statusRow}>
                      <View
                        style={[
                          styles.statusIconWrap,
                          granted && styles.statusIconGranted,
                        ]}
                      >
                        <Feather
                          name={row.icon}
                          size={22}
                          color={granted ? colors.success : colors.accent}
                        />
                      </View>
                      <View style={styles.statusLabelWrap}>
                        <Text style={styles.statusLabel}>{row.label}</Text>
                        <Text style={styles.statusSub}>
                          {granted ? 'Granted on Android' : 'Not granted yet'}
                        </Text>
                      </View>
                      {granted ? (
                        <View style={styles.okChip}>
                          <Feather name="check" size={16} color={colors.success} />
                          <Text style={styles.okChipText}>OK</Text>
                        </View>
                      ) : (
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => {
                            void handleRequest(row.key);
                          }}
                          style={styles.requestChip}
                        >
                          <Text style={styles.requestChipText}>Grant</Text>
                        </Pressable>
                      )}
                    </View>
                    {idx < arr.length - 1 ? <View style={styles.divider} /> : null}
                  </View>
                );
              })}
            </Animated.View>
          ) : null}
        </ScrollView>
      )}

      {/* Photo detail modal */}
      <Modal
        visible={selectedPhoto !== null}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={() => setSelectedPhoto(null)}
      >
        {selectedPhoto ? (
          <View style={styles.modalOverlay}>
            <Animated.View
              entering={FadeIn.duration(180)}
              exiting={FadeOut.duration(140)}
              style={styles.backdrop}
            >
              <Pressable
                style={StyleSheet.absoluteFill}
                onPress={() => setSelectedPhoto(null)}
              />
            </Animated.View>

            <Animated.View
              entering={FadeInDown.springify().damping(18).stiffness(240)}
              style={[
                styles.detailSheet,
                { paddingBottom: Math.max(insets.bottom, spacing.xl) + spacing.md },
              ]}
            >
              <Image
                source={{ uri: selectedPhoto.uri }}
                style={styles.detailImage}
                resizeMode="contain"
              />
              <Text style={styles.detailTitle}>
                {selectedPhoto.filename || 'Unnamed image'}
              </Text>
              <Text style={styles.detailMeta}>
                {selectedPhoto.width} × {selectedPhoto.height} ·{' '}
                {formatTimestamp(selectedPhoto.creationTime)}
              </Text>
              <Text style={styles.detailUri} numberOfLines={3}>
                {selectedPhoto.uri}
              </Text>
              <PillButton
                label="Close"
                variant="subtle"
                onPress={() => setSelectedPhoto(null)}
                style={styles.detailCloseBtn}
              />
            </Animated.View>
          </View>
        ) : null}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.xl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  iconBtn: {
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
  pressed: {
    backgroundColor: colors.surfaceSubtle,
  },
  titleWrap: {
    alignItems: 'center',
  },
  devDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  greenDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.devAccent,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.1,
    color: colors.textMuted,
  },
  title: {
    ...typography.cardTitle,
    fontSize: 22,
    color: colors.textPrimary,
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radii.pill,
    padding: 5,
    marginBottom: spacing.lg,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  segmentBtnActive: {
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  segmentText: {
    ...typography.label,
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  segmentTextActive: {
    color: colors.textPrimary,
  },
  contactCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    ...shadows.card,
  },
  contactAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactInitial: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.accentDeep,
  },
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: {
    ...typography.label,
    color: colors.danger,
    textAlign: 'center',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  stateText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xxl,
    alignItems: 'center',
    gap: spacing.md,
    ...shadows.card,
  },
  emptyTitle: {
    ...typography.cardTitle,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  emptyBody: {
    ...typography.body,
    fontSize: 17,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  emptyBtn: {
    width: '100%',
    marginTop: spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  thumbWrap: {
    width: '31.5%',
    aspectRatio: 1,
    borderRadius: radii.sm,
    overflow: 'hidden',
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
  },
  thumbPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.96 }],
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  smsList: {
    gap: spacing.md,
  },
  smsCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.xs,
    ...shadows.card,
  },
  smsTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  senderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexShrink: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
  smsSender: {
    ...typography.bodyMedium,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  smsDate: {
    fontSize: 13,
    color: colors.textMuted,
  },
  smsBody: {
    ...typography.body,
    fontSize: 16,
    lineHeight: 23,
    color: colors.textSecondary,
  },
  statusCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadows.card,
  },
  statusRow: {
    minHeight: 78,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  statusIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusIconGranted: {
    backgroundColor: colors.successSoft,
  },
  statusLabelWrap: {
    flex: 1,
  },
  statusLabel: {
    ...typography.bodyMedium,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  statusSub: {
    fontSize: 14,
    color: colors.textMuted,
  },
  okChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.successSoft,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
  },
  okChipText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.success,
  },
  requestChip: {
    backgroundColor: colors.accent,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: radii.pill,
    minHeight: 40,
    justifyContent: 'center',
  },
  requestChipText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.white,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 76,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.scrim,
  },
  detailSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    padding: spacing.xl,
    gap: spacing.sm,
    ...shadows.sheet,
  },
  detailImage: {
    width: '100%',
    height: 280,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    marginBottom: spacing.sm,
  },
  detailTitle: {
    ...typography.cardTitle,
    color: colors.textPrimary,
  },
  detailMeta: {
    ...typography.label,
    color: colors.textSecondary,
  },
  detailUri: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.textMuted,
    backgroundColor: colors.background,
    padding: spacing.md,
    borderRadius: radii.sm,
    marginTop: spacing.xs,
  },
  detailCloseBtn: {
    marginTop: spacing.md,
    width: '100%',
  },
});
