import React, { useCallback, useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  SlideInDown,
  SlideOutDown,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
  type RecordingOptions,
} from 'expo-audio';
import * as ImagePicker from 'expo-image-picker';
import { Feather } from '@expo/vector-icons';
import {
  getSmsPermissionAsync,
  readSmsInboxAsync,
  requestSmsPermissionAsync,
} from '../../modules/saathi-sms';
import {
  addSmsReceivedListener,
  createCalendarEventAsync,
  getCalendarPermissionAsync,
  getCallLogPermissionAsync,
  getCallPermissionAsync,
  getContactsPermissionAsync,
  getLocationPermissionAsync,
  getReceiveSmsPermissionAsync,
  getSendSmsPermissionAsync,
  getWriteCalendarPermissionAsync,
  getWriteContactsPermissionAsync,
  makeDirectCallAsync,
  openWhatsAppMessageAsync,
  readCalendarEventsAsync,
  readCallLogAsync,
  requestCalendarPermissionAsync,
  requestCallLogPermissionAsync,
  requestCallPermissionAsync,
  requestContactsPermissionAsync,
  requestLocationPermissionAsync,
  requestReceiveSmsPermissionAsync,
  requestSendSmsPermissionAsync,
  requestWriteCalendarPermissionAsync,
  requestWriteContactsPermissionAsync,
  saveContactAsync,
  searchContactsAsync,
  sendDirectSmsAsync,
  setAlarmAsync,
  getLocationAsync,
} from '../../modules/saathi-actions';
import {
  addSharedItemsListener,
  clearPendingSharedItemsAsync,
  getPendingSharedItemsAsync,
  type SharedItem,
} from '../../modules/saathi-share';
import { ConfirmActionSheet } from '../components/ConfirmActionSheet';
import { PhotoPickerSheet } from '../components/PhotoPickerSheet';
import { PillButton } from '../components/PillButton';
import { TranscriptCard } from '../components/TranscriptCard';
import { VoiceMicButton } from '../components/VoiceMicButton';
import { getStrings } from '../i18n/strings';
import {
  answerVoiceWithCallLog,
  answerVoiceWithCalendar,
  answerVoiceWithLocation,
  answerVoiceWithSms,
  checkServerHealth,
  DEFAULT_SERVER_URL,
  getTtsAudio,
  loadServerUrl,
  saveServerUrl,
  sendDocumentToBackend,
  sendSmsToBackend,
  uploadVoiceAudio,
  type ChatHistoryItem,
} from '../services/api';
import {
  formatDuration,
  getLanguageByCode,
  normalizeMeteringLevel,
  PREVIEW_CALL_ACTION,
  PREVIEW_WHATSAPP_ACTION,
} from '../services/mockAssistant';
import {
  colors,
  radii,
  shadows,
  spacing,
  touchTarget,
  typography,
} from '../theme/tokens';
import { Image } from 'react-native';
import type {
  ActiveDocument,
  ActivityCardData,
  AssistantState,
  LanguageCode,
  PendingAction,
} from '../types/assistant';

const OTP_READER_KEY = '@saathi/otp_reader_enabled';

function formatIstNumeric(ms: number): string {
  // Always use Western digits (0-9) and avoid English month/weekday names
  const ist = new Date(ms + 330 * 60_000);
  const dd = String(ist.getUTCDate()).padStart(2, '0');
  const mm = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = ist.getUTCFullYear();
  const hh = String(ist.getUTCHours()).padStart(2, '0');
  const min = String(ist.getUTCMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} · ${hh}:${min}`;
}

const RECORDING_OPTIONS: RecordingOptions = {
  ...RecordingPresets.HIGH_QUALITY,
  isMeteringEnabled: true,
};

interface HomeScreenProps {
  languageCode: LanguageCode | null;
  devMode: boolean;
  onToggleDevMode: () => void;
  onOpenDevInspector: () => void;
  onChangeLanguage: () => void;
  onOpenPermissions: () => void;
  onRestartOnboarding: () => void;
}

export function HomeScreen({
  languageCode,
  devMode,
  onToggleDevMode,
  onOpenDevInspector,
  onChangeLanguage,
  onOpenPermissions,
  onRestartOnboarding,
}: HomeScreenProps) {
  const insets = useSafeAreaInsets();
  const language = getLanguageByCode(languageCode);
  const strings = getStrings(languageCode);

  const recorder = useAudioRecorder(RECORDING_OPTIONS);
  const recorderState = useAudioRecorderState(recorder, 100);

  const [lastClipUri, setLastClipUri] = useState<string | null>(null);
  const [lastDurationMs, setLastDurationMs] = useState(0);
  const [replyAudioUrl, setReplyAudioUrl] = useState<string | null>(null);
  const player = useAudioPlayer(lastClipUri);
  const playerStatus = useAudioPlayerStatus(player);
  const replyPlayer = useAudioPlayer(null);
  const replyStatus = useAudioPlayerStatus(replyPlayer);

  const [serverUrl, setServerUrl] = useState(DEFAULT_SERVER_URL);
  const [serverUrlDraft, setServerUrlDraft] = useState(DEFAULT_SERVER_URL);
  const [serverStatus, setServerStatus] = useState<'idle' | 'checking' | 'online' | 'offline'>('idle');

  const [isSending, setIsSending] = useState(false);
  const [isCheckingSms, setIsCheckingSms] = useState(false);
  const [isReadingDoc, setIsReadingDoc] = useState(false);
  const [activeDocument, setActiveDocument] = useState<ActiveDocument | null>(null);
  const [lastContact, setLastContact] = useState<{ name: string; number?: string } | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatHistoryItem[]>([]);
  const [activityCard, setActivityCard] = useState<ActivityCardData | null>(null);

  const appendHistoryTurn = useCallback((userText?: string, assistantText?: string) => {
    const u = userText?.trim() ?? '';
    const a = assistantText?.trim() ?? '';
    if (!u && !a) return;
    setChatHistory((prev) => {
      const next = [...prev];
      if (u) next.push({ role: 'user', content: u.slice(0, 500) });
      if (a) next.push({ role: 'assistant', content: a.slice(0, 500) });
      return next.slice(-2); // Last 2 messages (1 user + 1 assistant)
    });
  }, []);
  const [photoSheetOpen, setPhotoSheetOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<PendingAction | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [otpReaderEnabled, setOtpReaderEnabled] = useState(false);
  const [featurePerms, setFeaturePerms] = useState({
    callLog: false,
    location: false,
    calendar: false,
    writeContacts: false,
    receiveSms: false,
  });
  const [featurePopup, setFeaturePopup] = useState<{
    title: string;
    message: string;
    tone: 'success' | 'info' | 'warning';
  } | null>(null);

  const syncFeaturePermissions = useCallback(async () => {
    const [callLog, location, readCal, writeCal, writeContacts, receiveSms] = await Promise.all([
      getCallLogPermissionAsync(),
      getLocationPermissionAsync(),
      getCalendarPermissionAsync(),
      getWriteCalendarPermissionAsync(),
      getWriteContactsPermissionAsync(),
      getReceiveSmsPermissionAsync(),
    ]);
    setFeaturePerms({
      callLog,
      location,
      calendar: readCal && writeCal,
      writeContacts,
      receiveSms,
    });
  }, []);

  useEffect(() => {
    let active = true;
    void loadServerUrl().then((url) => {
      if (active) {
        setServerUrl(url);
        setServerUrlDraft(url);
      }
    });
    void AsyncStorage.getItem(OTP_READER_KEY).then((val) => {
      if (active && val === 'true') {
        setOtpReaderEnabled(true);
      }
    });
    void syncFeaturePermissions();
    return () => {
      active = false;
    };
  }, [syncFeaturePermissions]);

  useEffect(() => {
    if (settingsOpen) {
      void syncFeaturePermissions();
    }
  }, [settingsOpen, syncFeaturePermissions]);

  useEffect(() => {
    return () => {
      if (recorder.isRecording) {
        void recorder.stop().catch(() => { });
      }
    };
  }, [recorder]);

  const handleSendDocumentRef = React.useRef<
    ((uri: string, mimeType: string, fileName: string, source: 'camera' | 'gallery' | 'share') => Promise<void>) | null
  >(null);

  const showSharedItems = useCallback((items: SharedItem[]) => {
    const first = items[0];
    if (!first) return;
    void clearPendingSharedItemsAsync();

    // Shared image or PDF → automatically run Document AI OCR + summary + voice Q&A context
    if ((first.kind === 'image' || first.kind === 'pdf') && first.uri) {
      if (handleSendDocumentRef.current) {
        void handleSendDocumentRef.current(
          first.uri,
          first.mimeType || (first.kind === 'pdf' ? 'application/pdf' : 'image/jpeg'),
          first.fileName || (first.kind === 'pdf' ? 'document.pdf' : 'document.jpg'),
          'share'
        );
        return;
      }
    }

    setActivityCard({
      id: `shared-${first.receivedAt}-${Date.now()}`,
      kind: 'shared',
      itemKind: first.kind,
      uri: first.uri,
      text: first.text,
      fileName: first.fileName,
      mimeType: first.mimeType,
      sizeBytes: first.sizeBytes,
      extraCount: items.length > 1 ? items.length - 1 : 0,
    });
  }, []);

  useEffect(() => {
    let active = true;

    void getPendingSharedItemsAsync().then((items) => {
      if (active && items.length > 0) {
        showSharedItems(items);
      }
    });

    const subscription = addSharedItemsListener((items) => {
      if (active) {
        showSharedItems(items);
      }
    });

    return () => {
      active = false;
      subscription?.remove();
    };
  }, [showSharedItems]);

  const isListening = recorderState.isRecording;
  const isPlayingUserVoice = playerStatus.playing;
  const isPlayingReply = replyStatus.playing;
  const isPlayingBack = isPlayingUserVoice || isPlayingReply;

  const assistantState: AssistantState = isListening
    ? 'listening'
    : isSending
      ? 'thinking'
      : isPlayingBack
        ? 'speaking'
        : 'idle';

  const playReplyAudio = useCallback(
    async (url: string) => {
      try {
        if (playerStatus.playing) {
          player.pause();
        }
        await setAudioModeAsync({
          allowsRecording: false,
          playsInSilentMode: true,
        });
        replyPlayer.replace(url);
        replyPlayer.play();
      } catch {
        // Ignore playback errors cleanly; text reply stays visible
      }
    },
    [player, playerStatus.playing, replyPlayer]
  );

  // Real-time SMS OTP listener — active only when user enables Auto-read OTP in Settings
  useEffect(() => {
    if (!otpReaderEnabled) return;
    const sub = addSmsReceivedListener(async (event) => {
      const isOtp = /\b\d{4,8}\b/.test(event.body) || /otp|verification|password|code/i.test(event.body);
      if (!isOtp) return;
      try {
        const ttsRes = await getTtsAudio({ serverUrl, text: `New message from ${event.address}: ${event.body}`, languageCode: languageCode ?? 'hi-IN' });
        if (ttsRes.audioUrl) void playReplyAudio(ttsRes.audioUrl);
      } catch { /* silent */ }
      setActivityCard({
        id: `otp-${Date.now()}`,
        kind: 'notice',
        title: `SMS from ${event.address}`,
        message: event.body,
      });
    });
    return () => sub?.remove();
  }, [otpReaderEnabled, languageCode, playReplyAudio, serverUrl]);

  const handleToggleOtpReader = useCallback(
    async (nextValue: boolean) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      if (!nextValue) {
        setOtpReaderEnabled(false);
        await AsyncStorage.setItem(OTP_READER_KEY, 'false').catch(() => {});
        setFeaturePopup({
          title: strings.home.settings.otpOffTitle,
          message: strings.home.settings.otpOffBody,
          tone: 'info',
        });
        return;
      }

      const granted =
        (await getReceiveSmsPermissionAsync()) || (await requestReceiveSmsPermissionAsync());
      await syncFeaturePermissions();
      if (!granted) {
        setOtpReaderEnabled(false);
        await AsyncStorage.setItem(OTP_READER_KEY, 'false').catch(() => {});
        setFeaturePopup({
          title: strings.home.settings.otpPermTitle,
          message: strings.home.settings.otpPermBody,
          tone: 'warning',
        });
        return;
      }

      setOtpReaderEnabled(true);
      await AsyncStorage.setItem(OTP_READER_KEY, 'true').catch(() => {});
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setFeaturePopup({
        title: strings.home.settings.otpOnTitle,
        message: strings.home.settings.otpOnBody,
        tone: 'success',
      });
    },
    [strings.home.settings, syncFeaturePermissions]
  );

  const handleToggleFeaturePermission = useCallback(
    async (feature: 'callLog' | 'location' | 'calendar' | 'writeContacts') => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      if (feature === 'callLog') {
        const granted =
          (await getCallLogPermissionAsync()) || (await requestCallLogPermissionAsync());
        await syncFeaturePermissions();
        if (!granted) {
          setFeaturePopup({
            title: strings.home.settings.callLogOffTitle,
            message: strings.home.settings.callLogOffBody,
            tone: 'warning',
          });
          return;
        }
        const logs = await readCallLogAsync(10);
        setFeaturePopup({
          title: strings.home.settings.callLogReadyTitle,
          message: strings.home.settings.callLogReadyBody(logs.length),
          tone: 'success',
        });
        return;
      }

      if (feature === 'location') {
        const granted =
          (await getLocationPermissionAsync()) || (await requestLocationPermissionAsync());
        await syncFeaturePermissions();
        if (!granted) {
          setFeaturePopup({
            title: strings.home.settings.locationOffTitle,
            message: strings.home.settings.locationOffBody,
            tone: 'warning',
          });
          return;
        }
        const loc = await getLocationAsync();
        setFeaturePopup({
          title: loc
            ? strings.home.settings.locationReadyTitle
            : strings.home.settings.locationEnabledTitle,
          message: loc
            ? strings.home.settings.locationReadyBody(
                loc.address || `${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`
              )
            : strings.home.settings.locationGpsHint,
          tone: loc ? 'success' : 'info',
        });
        return;
      }

      if (feature === 'calendar') {
        const readGranted =
          (await getCalendarPermissionAsync()) || (await requestCalendarPermissionAsync());
        const writeGranted =
          readGranted &&
          ((await getWriteCalendarPermissionAsync()) || (await requestWriteCalendarPermissionAsync()));
        await syncFeaturePermissions();
        setFeaturePopup({
          title: writeGranted
            ? strings.home.settings.calendarReadyTitle
            : strings.home.settings.calendarPermTitle,
          message: writeGranted
            ? strings.home.settings.calendarReadyBody
            : strings.home.settings.calendarPermBody,
          tone: writeGranted ? 'success' : 'warning',
        });
        return;
      }

      const writeContactsGranted =
        (await getWriteContactsPermissionAsync()) || (await requestWriteContactsPermissionAsync());
      await syncFeaturePermissions();
      setFeaturePopup({
        title: writeContactsGranted
          ? strings.home.settings.saveContactsReadyTitle
          : strings.home.settings.saveContactsOffTitle,
        message: writeContactsGranted
          ? strings.home.settings.saveContactsReadyBody
          : strings.home.settings.saveContactsOffBody,
        tone: writeContactsGranted ? 'success' : 'warning',
      });
    },
    [strings.home.settings, syncFeaturePermissions]
  );

  const sendClipToServer = useCallback(
    async (uri: string, durationMillis: number) => {
      setIsSending(true);
      setIsCheckingSms(false);
      try {
        const docContext = activeDocument
          ? { text: activeDocument.extractedText, name: activeDocument.fileName }
          : null;
        const result = await uploadVoiceAudio(
          uri,
          serverUrl,
          languageCode,
          docContext,
          lastContact,
          chatHistory
        );

        // Voice intent: call or send WhatsApp/SMS (with confirmation sheet before executing!)
        if ((result.action === 'call' || result.action === 'message') && result.contactQuery) {
          let best: { name: string; number: string } | null = null;

          if (result.contactNumber) {
            // Directly resolved from recent call log / last discussed contact (even if unsaved)
            best = { name: result.contactQuery, number: result.contactNumber };
          } else {
            const contactsGranted =
              (await getContactsPermissionAsync()) || (await requestContactsPermissionAsync());

            if (!contactsGranted) {
              setActivityCard({
                id: `contacts-perm-${Date.now()}`,
                kind: 'notice',
                title: 'Contacts permission needed',
                message: `Please allow Contacts access so Saathi can find ${result.contactQuery}.`,
              });
              return;
            }

            const queries = Array.from(
              new Set([
                result.contactQuery,
                ...(result.searchTerms ?? []),
              ].filter(Boolean))
            );
            const matches = await searchContactsAsync(queries);

            if (matches.length === 0) {
              setActivityCard({
                id: `no-contact-${Date.now()}`,
                kind: 'notice',
                title: 'Contact not found',
                message: `I could not find "${result.contactQuery}" in your contacts.`,
              });
              return;
            }

            best = { name: matches[0].name, number: matches[0].number };
          }

          setLastContact(best);
          const isCall = result.action === 'call';
          const channel = result.channel === 'whatsapp' ? 'whatsapp' : 'sms';

          const pending: PendingAction = {
            id: `real-${result.action}-${Date.now()}`,
            kind: isCall ? 'call' : channel,
            contactName: best.name,
            phoneNumber: best.number,
            relation: isCall
              ? strings.confirmSheet.relationCall
              : channel === 'sms'
                ? strings.confirmSheet.relationSms
                : strings.confirmSheet.relationWhatsapp,
            detail: best.number,
            confirmLabel: isCall ? strings.confirmSheet.yesCall : strings.confirmSheet.yesSend,
            cancelLabel: strings.confirmSheet.cancel,
            messagePreview: isCall ? undefined : result.messageText,
          };

          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setReplyAudioUrl(result.audioUrl);
          setActivityCard({
            id: `resp-${Date.now()}`,
            kind: 'response',
            transcript: result.transcript,
            answer: result.answer,
            audioUrl: result.audioUrl,
            usedDocument: result.usedDocument,
            durationMillis,
            uri,
          });
          setConfirmAction(pending);
          if (result.audioUrl) {
            void playReplyAudio(result.audioUrl);
          }
          return;
        }

        // LLM detected the user is asking for info that may be in SMS (e.g. application number, bill, PNR)
        if ((result.needsSms || result.action === 'readSms') && result.transcript) {
          setIsCheckingSms(true);
          const alreadyGranted = await getSmsPermissionAsync();
          const granted = alreadyGranted
            ? true
            : await requestSmsPermissionAsync({
                title: strings.permissions.smsDialog.title,
                message: strings.permissions.smsDialog.message,
                buttonPositive: strings.permissions.smsDialog.allow,
                buttonNegative: strings.permissions.smsDialog.cancel,
              });

          const inbox = granted ? await readSmsInboxAsync(100) : [];
          const ctxResult = await answerVoiceWithSms({
            serverUrl,
            transcript: result.transcript,
            languageCode: result.languageCode ?? languageCode,
            searchTerms: result.searchTerms ?? [],
            smsMessages: inbox.map((s) => ({
              address: s.address,
              body: s.body,
              date: s.date,
            })),
            smsPermissionGranted: granted,
            history: chatHistory,
          });
          appendHistoryTurn(result.transcript, ctxResult.answer);
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setReplyAudioUrl(ctxResult.audioUrl);
          setActivityCard({
            id: `resp-${Date.now()}`,
            kind: 'response',
            transcript: result.transcript,
            answer: ctxResult.answer,
            audioUrl: ctxResult.audioUrl,
            usedSms: true,
            matchedSmsCount: ctxResult.matchedSmsCount,
            durationMillis,
            uri,
          });
          if (ctxResult.audioUrl) void playReplyAudio(ctxResult.audioUrl);
          return;
        }

        // LLM detected the user wants call log info (who called, missed calls, last call)
        if (result.action === 'call_log' && result.transcript) {
          const alreadyGranted = await getCallLogPermissionAsync();
          const granted = alreadyGranted || (await requestCallLogPermissionAsync());
          const callLogs = granted ? await readCallLogAsync(30) : [];
          const ctxResult = await answerVoiceWithCallLog({
            serverUrl,
            transcript: result.transcript,
            languageCode: result.languageCode ?? languageCode,
            callLogPermissionGranted: granted,
            callLogs: callLogs.map((c) => ({
              id: c.id,
              number: c.number,
              name: c.name,
              type: c.type,
              date: c.date,
              duration: c.duration,
            })),
            history: chatHistory,
          });
          appendHistoryTurn(result.transcript, ctxResult.answer);
          if (ctxResult.mentionedContact?.name) {
            setLastContact(ctxResult.mentionedContact);
          } else if (callLogs[0]) {
            setLastContact({
              name: callLogs[0].name || callLogs[0].number,
              number: callLogs[0].number,
            });
          }
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setReplyAudioUrl(ctxResult.audioUrl);
          setActivityCard({
            id: `resp-${Date.now()}`,
            kind: 'response',
            transcript: result.transcript,
            answer: ctxResult.answer,
            audioUrl: ctxResult.audioUrl,
            durationMillis,
            uri,
          });
          if (ctxResult.audioUrl) void playReplyAudio(ctxResult.audioUrl);
          return;
        }

        // Location intent
        if (result.action === 'location_share' && result.transcript) {
          const granted = (await getLocationPermissionAsync()) || (await requestLocationPermissionAsync());
          if (!granted) {
            setActivityCard({
              id: `loc-perm-${Date.now()}`,
              kind: 'notice',
              title: 'Location permission needed',
              message: 'Please allow Location access so Saathi can tell you where you are.',
            });
            return;
          }
          const loc = await getLocationAsync();
          if (!loc) {
            setActivityCard({
              id: `loc-empty-${Date.now()}`,
              kind: 'notice',
              title: 'Location unavailable',
              message: 'Could not get your current location. Make sure GPS / Location is turned on.',
            });
            return;
          }
          const ctxResult = await answerVoiceWithLocation({
            serverUrl,
            transcript: result.transcript,
            languageCode: result.languageCode ?? languageCode,
            lat: loc.lat,
            lng: loc.lng,
            address: loc.address ?? '',
            history: chatHistory,
          });
          appendHistoryTurn(result.transcript, ctxResult.answer);
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setReplyAudioUrl(ctxResult.audioUrl);
          setActivityCard({ id: `resp-${Date.now()}`, kind: 'response', transcript: result.transcript, answer: ctxResult.answer, audioUrl: ctxResult.audioUrl, durationMillis, uri });
          if (ctxResult.audioUrl) void playReplyAudio(ctxResult.audioUrl);
          return;
        }

        // Calendar read intent
        if (result.action === 'calendar_read' && result.transcript) {
          const granted = (await getCalendarPermissionAsync()) || (await requestCalendarPermissionAsync());
          const events = granted ? await readCalendarEventsAsync(30) : [];
          const ctxResult = await answerVoiceWithCalendar({
            serverUrl,
            transcript: result.transcript,
            languageCode: result.languageCode ?? languageCode,
            events: events.map((e) => ({ title: e.title, startMs: e.startMs, endMs: e.endMs, allDay: e.allDay, location: e.location ?? '' })),
            history: chatHistory,
          });
          appendHistoryTurn(result.transcript, ctxResult.answer);
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setReplyAudioUrl(ctxResult.audioUrl);
          setActivityCard({ id: `resp-${Date.now()}`, kind: 'response', transcript: result.transcript, answer: ctxResult.answer, audioUrl: ctxResult.audioUrl, durationMillis, uri });
          if (ctxResult.audioUrl) void playReplyAudio(ctxResult.audioUrl);
          return;
        }

        // Calendar add intent — confirm before creating
        if (result.action === 'calendar_add' && result.calendarTitle && result.calendarStartMs) {
          const pending: PendingAction = {
            id: `cal-add-${Date.now()}`,
            kind: 'calendar_add',
            contactName: result.calendarTitle,
            relation: strings.confirmSheet.relationCalendarEvent,
            detail: formatIstNumeric(result.calendarStartMs),
            confirmLabel: strings.confirmSheet.yesAddEvent,
            cancelLabel: strings.confirmSheet.cancel,
            calendarTitle: result.calendarTitle,
            calendarStartMs: result.calendarStartMs,
            calendarDurationMinutes: result.calendarDurationMinutes,
          };
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setReplyAudioUrl(result.audioUrl);
          setActivityCard({ id: `resp-${Date.now()}`, kind: 'response', transcript: result.transcript, answer: result.answer, audioUrl: result.audioUrl, durationMillis, uri });
          setConfirmAction(pending);
          if (result.audioUrl) void playReplyAudio(result.audioUrl);
          return;
        }

        // Set reminder/alarm intent — confirm before setting
        if (result.action === 'set_reminder' && result.reminderHour !== undefined && result.reminderMinute !== undefined) {
          const pending: PendingAction = {
            id: `alarm-${Date.now()}`,
            kind: 'set_reminder',
            contactName: result.reminderLabel ?? strings.confirmSheet.relationAlarm,
            relation: strings.confirmSheet.relationAlarm,
            detail: `${String(result.reminderHour).padStart(2, '0')}:${String(result.reminderMinute).padStart(2, '0')}`,
            confirmLabel: strings.confirmSheet.yesSetAlarm,
            cancelLabel: strings.confirmSheet.cancel,
            reminderLabel: result.reminderLabel,
            reminderHour: result.reminderHour,
            reminderMinute: result.reminderMinute,
          };
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setReplyAudioUrl(result.audioUrl);
          setActivityCard({ id: `resp-${Date.now()}`, kind: 'response', transcript: result.transcript, answer: result.answer, audioUrl: result.audioUrl, durationMillis, uri });
          setConfirmAction(pending);
          if (result.audioUrl) void playReplyAudio(result.audioUrl);
          return;
        }

        // Save contact intent — confirm before saving
        if (result.action === 'save_contact' && result.saveContactName && result.saveContactPhone) {
          const pending: PendingAction = {
            id: `save-contact-${Date.now()}`,
            kind: 'save_contact',
            contactName: result.saveContactName,
            phoneNumber: result.saveContactPhone,
            relation: strings.confirmSheet.relationNewContact,
            detail: result.saveContactPhone,
            confirmLabel: strings.confirmSheet.yesSave,
            cancelLabel: strings.confirmSheet.cancel,
            saveContactName: result.saveContactName,
            saveContactPhone: result.saveContactPhone,
          };
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setReplyAudioUrl(result.audioUrl);
          setActivityCard({ id: `resp-${Date.now()}`, kind: 'response', transcript: result.transcript, answer: result.answer, audioUrl: result.audioUrl, durationMillis, uri });
          setConfirmAction(pending);
          if (result.audioUrl) void playReplyAudio(result.audioUrl);
          return;
        }

        // Normal flow — no SMS needed
        appendHistoryTurn(result.transcript, result.answer);
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setReplyAudioUrl(result.audioUrl);
        setActivityCard({
          id: `resp-${Date.now()}`,
          kind: 'response',
          transcript: result.transcript,
          answer: result.answer,
          audioUrl: result.audioUrl,
          usedSms: result.usedSms,
          usedDocument: result.usedDocument,
          matchedSmsCount: result.matchedSmsCount,
          durationMillis,
          uri,
        });
        if (result.audioUrl) {
          void playReplyAudio(result.audioUrl);
        }
      } catch (err: unknown) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        setReplyAudioUrl(null);
        setActivityCard({
          id: `rec-err-${Date.now()}`,
          kind: 'recording',
          durationMillis,
          uri,
          errorMessage: err instanceof Error ? err.message : 'Server unreachable.',
        });
      } finally {
        setIsCheckingSms(false);
        setIsSending(false);
      }
    },
    [activeDocument, appendHistoryTurn, chatHistory, languageCode, lastContact, playReplyAudio, serverUrl, strings.confirmSheet, strings.permissions.smsDialog]
  );

  const handleTestServer = useCallback(async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const saved = await saveServerUrl(serverUrlDraft);
    setServerUrl(saved);
    setServerUrlDraft(saved);
    setServerStatus('checking');
    const ok = await checkServerHealth(saved);
    setServerStatus(ok ? 'online' : 'offline');
  }, [serverUrlDraft]);

  const audioLevel = isListening
    ? normalizeMeteringLevel(recorderState.metering)
    : 0;

  const handleTogglePlayback = useCallback(() => {
    if (!lastClipUri) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (replyStatus.playing) {
      replyPlayer.pause();
    }

    if (playerStatus.playing) {
      player.pause();
      return;
    }

    void setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
    });
    if (playerStatus.duration > 0 && playerStatus.currentTime >= playerStatus.duration - 0.1) {
      void player.seekTo(0);
    }
    player.play();
  }, [
    lastClipUri,
    player,
    playerStatus.currentTime,
    playerStatus.duration,
    playerStatus.playing,
    replyPlayer,
    replyStatus.playing,
  ]);

  const handleToggleReplyPlayback = useCallback(() => {
    if (!replyAudioUrl) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (playerStatus.playing) {
      player.pause();
    }

    if (replyStatus.playing) {
      replyPlayer.pause();
      return;
    }

    void setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
    });
    if (replyStatus.duration > 0 && replyStatus.currentTime >= replyStatus.duration - 0.1) {
      void replyPlayer.seekTo(0);
      replyPlayer.play();
    } else if (!replyStatus.isLoaded) {
      void playReplyAudio(replyAudioUrl);
    } else {
      replyPlayer.play();
    }
  }, [
    playReplyAudio,
    player,
    playerStatus.playing,
    replyAudioUrl,
    replyPlayer,
    replyStatus.currentTime,
    replyStatus.duration,
    replyStatus.isLoaded,
    replyStatus.playing,
  ]);

  const handleMicPress = useCallback(async () => {
    if (isSending) return;

    if (isPlayingBack) {
      if (isPlayingUserVoice) player.pause();
      if (isPlayingReply) replyPlayer.pause();
      return;
    }

    if (isListening) {
      setIsSending(true);
      const capturedMillis = recorderState.durationMillis;
      try {
        await recorder.stop();
        await setAudioModeAsync({
          allowsRecording: false,
          playsInSilentMode: true,
        });
        const uri = recorder.uri ?? recorderState.url;
        if (uri) {
          setLastClipUri(uri);
          setLastDurationMs(capturedMillis);
          await sendClipToServer(uri, capturedMillis);
        } else {
          setIsSending(false);
          setActivityCard({
            id: `notice-${Date.now()}`,
            kind: 'notice',
            title: strings.home.notices.recordingStoppedTitle,
            message: strings.home.notices.recordingStoppedBody,
          });
        }
      } catch {
        setIsSending(false);
        setActivityCard({
          id: `err-${Date.now()}`,
          kind: 'notice',
          title: strings.home.notices.micIssueTitle,
          message: strings.home.notices.micIssueBody,
        });
      }
      return;
    }

    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setActivityCard({
          id: `perm-${Date.now()}`,
          kind: 'notice',
          title: strings.home.notices.micPermOffTitle,
          message: strings.home.notices.micPermOffBody,
        });
        return;
      }

      setActivityCard(null);
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch {
      setActivityCard({
        id: `start-err-${Date.now()}`,
        kind: 'notice',
        title: strings.home.notices.micUnavailableTitle,
        message: strings.home.notices.micUnavailableBody,
      });
    }
  }, [
    isListening,
    isPlayingBack,
    isPlayingReply,
    isPlayingUserVoice,
    isSending,
    player,
    recorder,
    recorderState.durationMillis,
    recorderState.url,
    replyPlayer,
    sendClipToServer,
    strings.home.notices,
  ]);

  const handleCheckBills = useCallback(async () => {
    if (isPlayingBack) {
      player.pause();
    }

    const alreadyGranted = await getSmsPermissionAsync();
    const granted = alreadyGranted
      ? true
      : await requestSmsPermissionAsync({
        title: strings.permissions.smsDialog.title,
        message: strings.permissions.smsDialog.message,
        buttonPositive: strings.permissions.smsDialog.allow,
        buttonNegative: strings.permissions.smsDialog.cancel,
      });

    if (!granted) {
      setActivityCard({
        id: `sms-perm-${Date.now()}`,
        kind: 'notice',
        title: strings.home.notices.smsPermTitle,
        message: strings.home.notices.smsPermBody,
      });
      return;
    }

    const inbox = await readSmsInboxAsync(50);

    if (inbox.length === 0) {
      setActivityCard({
        id: `sms-empty-${Date.now()}`,
        kind: 'notice',
        title: strings.home.notices.smsReadyTitle,
        message: strings.home.notices.smsReadyEmpty,
      });
      return;
    }

    // show thinking state while backend processes
    setIsSending(true);
    setActivityCard({
      id: `sms-loading-${Date.now()}`,
      kind: 'notice',
      title: strings.home.notices.smsReadyTitle,
      message: strings.home.notices.smsReadyCount(inbox.length),
    });

    try {
      const smsTexts = inbox.map((sms) => sms.body).filter(Boolean);
      const result = await sendSmsToBackend(smsTexts, serverUrl, languageCode ?? 'hi-IN');

      setActivityCard({
        id: `sms-answer-${Date.now()}`,
        kind: 'notice',
        title: strings.home.notices.smsReadyTitle,
        message: result.answer || strings.home.notices.smsReadyCount(inbox.length),
      });

      if (result.audioUrl) {
        setReplyAudioUrl(result.audioUrl);
        void playReplyAudio(result.audioUrl);
      }
    } catch (err) {
      setActivityCard({
        id: `sms-err-${Date.now()}`,
        kind: 'notice',
        title: strings.home.notices.smsPermTitle,
        message: err instanceof Error ? err.message : 'Could not summarize bills.',
      });
    } finally {
      setIsSending(false);
    }
  }, [isPlayingBack, languageCode, player, serverUrl, strings.home.notices, strings.permissions.smsDialog]);

  // Send camera, gallery, or shared image/PDF to backend for Document AI OCR + summary + voice Q&A
  const handleSendDocument = useCallback(
    async (
      uri: string,
      mimeType = 'image/jpeg',
      fileName = 'document.jpg',
      source: 'camera' | 'gallery' | 'share' = 'gallery'
    ) => {
      if (isPlayingBack) {
        if (isPlayingUserVoice) player.pause();
        if (isPlayingReply) replyPlayer.pause();
      }
      setIsSending(true);
      setIsReadingDoc(true);
      setActivityCard(null);
      try {
        const result = await sendDocumentToBackend(
          uri,
          serverUrl,
          languageCode ?? 'hi-IN',
          mimeType,
          fileName
        );
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setReplyAudioUrl(result.audioUrl);
        const docId = `doc-${Date.now()}`;
        setActiveDocument({
          id: docId,
          fileName: result.fileName || fileName,
          mimeType: result.mimeType || mimeType,
          uri,
          source,
          extractedText: result.extractedText,
        });
        setActivityCard({
          id: docId,
          kind: 'document',
          fileName: result.fileName || fileName,
          mimeType: result.mimeType || mimeType,
          uri,
          source,
          answer: result.answer || result.extractedText,
          audioUrl: result.audioUrl,
          extractedText: result.extractedText,
        });
        if (result.audioUrl) void playReplyAudio(result.audioUrl);
      } catch (err) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        setActivityCard({
          id: `doc-err-${Date.now()}`,
          kind: 'notice',
          title: strings.transcript.docFailedTitle,
          message: err instanceof Error ? err.message : 'Please try again.',
        });
      } finally {
        setIsReadingDoc(false);
        setIsSending(false);
      }
    },
    [
      isPlayingBack,
      isPlayingReply,
      isPlayingUserVoice,
      languageCode,
      playReplyAudio,
      player,
      replyPlayer,
      serverUrl,
      strings.transcript.docFailedTitle,
    ]
  );

  useEffect(() => {
    handleSendDocumentRef.current = handleSendDocument;
  }, [handleSendDocument]);

  const handleTakePhoto = useCallback(async () => {
    setPhotoSheetOpen(false);
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setActivityCard({
        id: `cam-perm-${Date.now()}`,
        kind: 'notice',
        title: strings.home.notices.cameraPermTitle,
        message: strings.home.notices.cameraPermBody,
      });
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.9,
      allowsEditing: false,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      void handleSendDocument(
        asset.uri,
        asset.mimeType ?? 'image/jpeg',
        asset.fileName ?? 'photo.jpg',
        'camera'
      );
    }
  }, [handleSendDocument, strings.home.notices]);

  const handleChooseGallery = useCallback(async () => {
    setPhotoSheetOpen(false);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setActivityCard({
        id: `gal-perm-${Date.now()}`,
        kind: 'notice',
        title: strings.home.notices.galleryPermTitle,
        message: strings.home.notices.galleryPermBody,
      });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.9,
      allowsEditing: false,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      void handleSendDocument(
        asset.uri,
        asset.mimeType ?? 'image/jpeg',
        asset.fileName ?? 'gallery_photo.jpg',
        'gallery'
      );
    }
  }, [handleSendDocument, strings.home.notices]);

  const handleConfirmAction = useCallback(
    async (action: PendingAction) => {
      setConfirmAction(null);

      // Preview buttons inside Settings stay mock-only
      if (action.id === 'preview-call' || action.id === 'preview-whatsapp') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setActivityCard({
          id: `confirm-${Date.now()}`,
          kind: 'notice',
          title: strings.home.notices.confirmPreviewTitle,
          message:
            action.kind === 'call'
              ? strings.home.notices.confirmCallDone
              : strings.home.notices.confirmWhatsappDone,
        });
        return;
      }

      // Save contact intent
      if (action.kind === 'save_contact' && action.saveContactName && action.saveContactPhone) {
        const hasWritePerm =
          (await getWriteContactsPermissionAsync()) || (await requestWriteContactsPermissionAsync());
        if (!hasWritePerm) {
          setActivityCard({
            id: `contact-perm-${Date.now()}`,
            kind: 'notice',
            title: strings.home.settings.saveContactsOffTitle,
            message: strings.confirmSheet.contactPermNeededBody,
          });
          setFeaturePopup({
            title: strings.home.settings.saveContactsOffTitle,
            message: strings.confirmSheet.contactPermNeededBody,
            tone: 'warning',
          });
          return;
        }
        const saved = await saveContactAsync(action.saveContactName, action.saveContactPhone);
        if (saved) {
          setLastContact({ name: action.saveContactName, number: action.saveContactPhone });
        }
        void Haptics.notificationAsync(
          saved ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning
        );
        const title = saved
          ? strings.confirmSheet.contactSavedTitle
          : strings.confirmSheet.contactSaveFailedTitle;
        const message = saved
          ? `${action.saveContactName} · ${action.saveContactPhone}`
          : strings.confirmSheet.contactSaveFailedBody(action.saveContactName);
        setActivityCard({
          id: `contact-saved-${Date.now()}`,
          kind: 'notice',
          title,
          message,
        });
        setFeaturePopup({
          title,
          message,
          tone: saved ? 'success' : 'warning',
        });
        return;
      }

      // Calendar add intent
      if (action.kind === 'calendar_add' && action.calendarTitle && action.calendarStartMs) {
        const readGranted =
          (await getCalendarPermissionAsync()) || (await requestCalendarPermissionAsync());
        const writeGranted =
          readGranted &&
          ((await getWriteCalendarPermissionAsync()) || (await requestWriteCalendarPermissionAsync()));
        if (!writeGranted) {
          setActivityCard({
            id: `cal-perm-${Date.now()}`,
            kind: 'notice',
            title: 'Permission needed',
            message: 'Please allow Calendar access to add this event.',
          });
          return;
        }
        const durationMinutes = action.calendarDurationMinutes ?? 60;
        const added = await createCalendarEventAsync(
          action.calendarTitle,
          action.calendarStartMs,
          durationMinutes
        );
        const startLabel = formatIstNumeric(action.calendarStartMs);
        void Haptics.notificationAsync(
          added ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning
        );
        setActivityCard({
          id: `cal-added-${Date.now()}`,
          kind: 'notice',
          title: added ? 'Event added' : 'Could not add event',
          message: added
            ? `${action.calendarTitle} · ${startLabel}`
            : `Failed to add “${action.calendarTitle}”.`,
        });
        return;
      }

      // Set reminder/alarm intent
      if (
        action.kind === 'set_reminder' &&
        action.reminderHour !== undefined &&
        action.reminderMinute !== undefined
      ) {
        const alarmOk = await setAlarmAsync(
          action.reminderLabel ?? 'Reminder',
          action.reminderHour,
          action.reminderMinute
        );
        const formattedTime = `${String(action.reminderHour).padStart(2, '0')}:${String(
          action.reminderMinute
        ).padStart(2, '0')}`;
        void Haptics.notificationAsync(
          alarmOk ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning
        );
        setActivityCard({
          id: `alarm-set-${Date.now()}`,
          kind: 'notice',
          title: alarmOk ? 'Alarm opened' : 'Could not set alarm',
          message: alarmOk
            ? `${action.reminderLabel ?? 'Reminder'} at ${formattedTime}`
            : `Unable to open the Clock app to set ${formattedTime}.`,
        });
        return;
      }

      if (!action.phoneNumber) {
        setActivityCard({
          id: `act-err-${Date.now()}`,
          kind: 'notice',
          title: 'Action unavailable',
          message: 'Missing phone number for this action.',
        });
        return;
      }

      if (action.kind === 'call') {
        const hasCallPerm =
          (await getCallPermissionAsync()) || (await requestCallPermissionAsync());
        const started = await makeDirectCallAsync(action.phoneNumber);
        if (started) {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setActivityCard({
            id: `call-ok-${Date.now()}`,
            kind: 'notice',
            title: hasCallPerm ? 'Calling' : 'Dialer opened',
            message: `${action.contactName} · ${action.phoneNumber}`,
          });
        } else {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          setActivityCard({
            id: `call-err-${Date.now()}`,
            kind: 'notice',
            title: 'Could not place call',
            message: `Unable to call ${action.contactName} (${action.phoneNumber}).`,
          });
        }
        return;
      }

      const body = action.messagePreview?.trim() ?? '';
      if (!body) {
        setActivityCard({
          id: `msg-empty-${Date.now()}`,
          kind: 'notice',
          title: 'Message empty',
          message: 'No message text was prepared to send.',
        });
        return;
      }

      if (action.kind === 'whatsapp') {
        const opened = await openWhatsAppMessageAsync(action.phoneNumber, body);
        setActivityCard({
          id: `wa-res-${Date.now()}`,
          kind: 'notice',
          title: opened ? 'WhatsApp opened' : 'Could not open WhatsApp',
          message: opened
            ? `Message ready for ${action.contactName}. Tap Send in WhatsApp.`
            : `Make sure WhatsApp is installed on this phone.`,
        });
        return;
      }

      // Direct SMS send (with safe composer fallback if SEND_SMS is denied)
      const hasSendPerm =
        (await getSendSmsPermissionAsync()) || (await requestSendSmsPermissionAsync());
      const outcome = await sendDirectSmsAsync(action.phoneNumber, body);
      setActivityCard({
        id: `sms-send-${Date.now()}`,
        kind: 'notice',
        title: outcome.sent
          ? 'SMS sent'
          : outcome.openedComposer
            ? 'SMS app opened'
            : 'Could not send SMS',
        message: outcome.sent
          ? `Sent to ${action.contactName}: “${body}”`
          : outcome.openedComposer
            ? hasSendPerm
              ? `Please tap Send in your SMS app for ${action.contactName}.`
              : `SMS permission was off — tap Send in your SMS app for ${action.contactName}.`
            : `Unable to send SMS to ${action.contactName}.`,
      });
    },
    [strings.confirmSheet, strings.home.notices, strings.home.settings.saveContactsOffTitle]
  );

  const handleCancelAction = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setConfirmAction(null);
  }, []);

  const openActionPreview = useCallback(
    (action: PendingAction) => {
      setSettingsOpen(false);
      setActivityCard({
        id: `preview-${action.id}-${Date.now()}`,
        kind: 'notice',
        title:
          action.kind === 'call'
            ? strings.home.notices.callPreviewTitle
            : strings.home.notices.whatsappPreviewTitle,
        message: strings.home.notices.actionPreviewBody,
        pendingAction: action,
      });
      setConfirmAction(action);
    },
    [strings.home.notices]
  );

  const statusText = isPlayingBack
    ? strings.home.statusPlaying
    : assistantState === 'listening'
      ? strings.home.statusListening
      : isReadingDoc
        ? strings.home.statusReadingDoc
        : isCheckingSms
          ? strings.home.statusCheckingSms
          : assistantState === 'thinking'
            ? strings.home.statusSaving
            : strings.home.statusIdle;
  const showCard = activityCard !== null && !isListening;

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + spacing.md,
          paddingBottom: Math.max(insets.bottom, spacing.xl) + spacing.sm,
        },
      ]}
    >
      {/* Top bar with Language pill, Dev Mode toggle, Settings */}
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Selected language ${language.englishName}. Tap to switch`}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            if (isListening) {
              void recorder.stop().catch(() => { });
            }
            if (isPlayingBack) {
              player.pause();
            }
            onChangeLanguage();
          }}
          style={({ pressed }) => [
            styles.languagePill,
            pressed && styles.pillPressed,
          ]}
        >
          <Feather name="globe" size={18} color={colors.accent} />
          <Text style={styles.languagePillText} numberOfLines={1}>
            {language.nativeName}
          </Text>
          <Feather name="chevron-down" size={17} color={colors.textSecondary} />
        </Pressable>

        <View style={styles.topRightGroup}>
          <Pressable
            accessibilityRole="switch"
            accessibilityState={{ checked: devMode }}
            accessibilityLabel="Toggle developer mode"
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onToggleDevMode();
            }}
            style={({ pressed }) => [
              styles.devPill,
              devMode && styles.devPillActive,
              pressed && styles.devPillPressed,
            ]}
          >
            <View style={[styles.devDot, devMode && styles.devDotActive]} />
            <Text style={[styles.devPillText, devMode && styles.devPillTextActive]}>
              Dev Mode
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open settings"
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setSettingsOpen(true);
            }}
            style={({ pressed }) => [
              styles.settingsButton,
              pressed && styles.pillPressed,
            ]}
          >
            <Feather name="settings" size={22} color={colors.textPrimary} />
          </Pressable>
        </View>
      </View>

      {/* Link to Dev Inspector page — ONLY visible when Dev Mode is ON */}
      {devMode ? (
        <Animated.View entering={FadeInDown.springify().damping(16).stiffness(240)}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open Gallery and SMS Inspector"
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onOpenDevInspector();
            }}
            style={({ pressed }) => [
              styles.devBanner,
              pressed && styles.devBannerPressed,
            ]}
          >
            <View style={styles.devBannerLeft}>
              <Feather name="terminal" size={18} color={colors.devAccent} />
              <Text style={styles.devBannerText}>
                Open Gallery & SMS Inspector
              </Text>
            </View>
            <Feather name="arrow-right" size={20} color={colors.white} />
          </Pressable>
        </Animated.View>
      ) : null}

      {/* Active document chip — shows when voice questions will use the loaded document */}
      {activeDocument ? (
        <Animated.View
          entering={FadeInDown.duration(220)}
          exiting={FadeOut.duration(160)}
          style={styles.activeDocBar}
        >
          {activeDocument.mimeType.startsWith('image/') && activeDocument.uri ? (
            <Image
              source={{ uri: activeDocument.uri }}
              style={styles.activeDocThumb}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.activeDocIcon}>
              <Feather name="file-text" size={18} color={colors.accent} />
            </View>
          )}
          <View style={styles.activeDocText}>
            <Text style={styles.activeDocName} numberOfLines={1}>
              {activeDocument.fileName}
            </Text>
            <Text style={styles.activeDocHint} numberOfLines={1}>
              {strings.transcript.askDocHintShort}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear active document"
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setActiveDocument(null);
            }}
            hitSlop={10}
            style={styles.activeDocClose}
          >
            <Feather name="x" size={18} color={colors.textSecondary} />
          </Pressable>
        </Animated.View>
      ) : null}

      {/* Center simple elderly-friendly voice stage */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.centerContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={styles.stageWrap}>
          {/* Live ON/OFF badge slot — zero layout jump */}
          <View style={styles.badgeSlot}>
            {isListening ? (
              <Animated.View
                entering={FadeIn.duration(180)}
                exiting={FadeOut.duration(150)}
                style={[styles.liveBadge, styles.liveBadgeRecording]}
              >
                <View style={styles.liveDotWhite} />
                <Text style={styles.liveBadgeText}>
                  {strings.home.micOnBadge(formatDuration(recorderState.durationMillis))}
                </Text>
              </Animated.View>
            ) : isPlayingBack ? (
              <Animated.View
                entering={FadeIn.duration(180)}
                exiting={FadeOut.duration(150)}
                style={[styles.liveBadge, styles.liveBadgePlaying]}
              >
                <View style={styles.liveDotWhite} />
                <Text style={styles.liveBadgeText}>{strings.home.playingBadge}</Text>
              </Animated.View>
            ) : null}
          </View>

          <VoiceMicButton
            state={assistantState}
            audioLevel={audioLevel}
            speakLabel={strings.home.speakButtonLabel}
            stopLabel={strings.home.stopButtonLabel}
            onPress={() => {
              void handleMicPress();
            }}
          />

          <Text
            style={[
              styles.statusText,
              isListening && styles.statusTextRecording,
              isPlayingBack && styles.statusTextPlaying,
            ]}
          >
            {statusText}
          </Text>
        </View>

        <View style={styles.cardSlot}>
          {showCard ? (
            <TranscriptCard
              card={activityCard}
              strings={strings.transcript}
              isPlaying={isPlayingUserVoice}
              isPlayingReply={isPlayingReply}
              onTogglePlayback={handleTogglePlayback}
              onToggleReplyPlayback={handleToggleReplyPlayback}
              onRetrySend={
                lastClipUri
                  ? () => {
                    void sendClipToServer(lastClipUri, lastDurationMs);
                  }
                  : undefined
              }
              onChangePhoto={() => setPhotoSheetOpen(true)}
              onDismiss={() => {
                if (isPlayingUserVoice) player.pause();
                if (isPlayingReply) replyPlayer.pause();
                setActivityCard(null);
              }}
              onReviewAction={(action) => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setConfirmAction(action);
              }}
            />
          ) : null}
        </View>
      </ScrollView>

      {/* Bottom quick actions — only camera remains; bills handled by voice */}
      <View style={styles.quickActionsRow}>
        <PillButton
          label={strings.home.readPhoto}
          accessibilityLabel={strings.photoSheet.title}
          variant="secondary"
          onPress={() => setPhotoSheetOpen(true)}
          leftIcon={<Feather name="camera" size={20} color={colors.accent} />}
          style={styles.quickPill}
          textStyle={styles.quickPillText}
        />
      </View>

      {/* Take Photo / Choose Gallery sheet */}
      <PhotoPickerSheet
        visible={photoSheetOpen}
        strings={strings.photoSheet}
        onClose={() => setPhotoSheetOpen(false)}
        onTakePhoto={() => {
          void handleTakePhoto();
        }}
        onChooseGallery={() => {
          void handleChooseGallery();
        }}
      />

      {/* Call / WhatsApp confirmation sheet */}
      <ConfirmActionSheet
        action={confirmAction}
        strings={strings.confirmSheet}
        onCancel={handleCancelAction}
        onConfirm={(action) => {
          void handleConfirmAction(action);
        }}
      />

      {/* Settings sheet */}
      <Modal
        visible={settingsOpen}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={() => setSettingsOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <Animated.View
            entering={FadeIn.duration(200)}
            exiting={FadeOut.duration(160)}
            style={styles.backdrop}
          >
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => setSettingsOpen(false)}
              accessibilityRole="button"
              accessibilityLabel={strings.home.settings.done}
            />
          </Animated.View>

          <Animated.View
            entering={SlideInDown.duration(320).easing(Easing.out(Easing.cubic))}
            exiting={SlideOutDown.duration(220)}
            style={[
              styles.settingsSheet,
              { paddingBottom: Math.max(insets.bottom, spacing.xl) + spacing.md },
            ]}
          >
            <View style={styles.handle} />
            <Text style={styles.settingsTitle}>{strings.home.settings.title}</Text>
            <Text style={styles.settingsNote}>{strings.home.settings.subtitle}</Text>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.settingsScrollContent}
              style={styles.settingsScroll}
            >
              <View style={styles.serverBox}>
                <View style={styles.serverHeaderRow}>
                  <Text style={styles.serverLabel}>
                    {strings.home.settings.serverUrlLabel}
                  </Text>
                  {serverStatus === 'online' ? (
                    <Text style={styles.serverOnline}>
                      {strings.home.settings.serverConnected}
                    </Text>
                  ) : serverStatus === 'offline' ? (
                    <Text style={styles.serverOffline}>
                      {strings.home.settings.serverUnreachable}
                    </Text>
                  ) : serverStatus === 'checking' ? (
                    <Text style={styles.serverChecking}>
                      {strings.home.settings.serverChecking}
                    </Text>
                  ) : null}
                </View>
                <View style={styles.serverInputRow}>
                  <TextInput
                    value={serverUrlDraft}
                    onChangeText={(text) => {
                      setServerUrlDraft(text);
                      setServerStatus('idle');
                    }}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="url"
                    placeholder={DEFAULT_SERVER_URL}
                    placeholderTextColor={colors.textMuted}
                    style={styles.serverInput}
                  />
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      void handleTestServer();
                    }}
                    style={styles.testBtn}
                  >
                    <Text style={styles.testBtnText}>
                      {strings.home.settings.testButton}
                    </Text>
                  </Pressable>
                </View>
              </View>

              <Text style={styles.sectionHeading}>
                {strings.home.settings.smartFeaturesHeading}
              </Text>
              <View style={styles.settingsGroup}>
                <View style={styles.settingsRow}>
                  <Feather name="shield" size={21} color={colors.accent} />
                  <View style={styles.featureRowText}>
                    <Text style={styles.settingsRowTitle}>
                      {strings.home.settings.otpTitle}
                    </Text>
                    <Text style={styles.settingsRowSub}>
                      {strings.home.settings.otpSub}
                    </Text>
                  </View>
                  <Switch
                    value={otpReaderEnabled}
                    onValueChange={(val) => {
                      void handleToggleOtpReader(val);
                    }}
                    trackColor={{ false: colors.borderStrong, true: colors.accent }}
                    thumbColor={colors.white}
                    accessibilityLabel={strings.home.settings.otpTitle}
                  />
                </View>

                <View style={styles.rowDivider} />

                {(
                  [
                    {
                      key: 'callLog',
                      icon: 'phone-incoming',
                      title: strings.home.settings.callLogTitle,
                      sub: strings.home.settings.callLogSub,
                      granted: featurePerms.callLog,
                    },
                    {
                      key: 'location',
                      icon: 'map-pin',
                      title: strings.home.settings.locationTitle,
                      sub: strings.home.settings.locationSub,
                      granted: featurePerms.location,
                    },
                    {
                      key: 'calendar',
                      icon: 'calendar',
                      title: strings.home.settings.calendarTitle,
                      sub: strings.home.settings.calendarSub,
                      granted: featurePerms.calendar,
                    },
                    {
                      key: 'writeContacts',
                      icon: 'user-plus',
                      title: strings.home.settings.saveContactsTitle,
                      sub: strings.home.settings.saveContactsSub,
                      granted: featurePerms.writeContacts,
                    },
                  ] as const
                ).map((item, idx, arr) => (
                  <View key={item.key}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        void handleToggleFeaturePermission(item.key);
                      }}
                      style={({ pressed }) => [
                        styles.settingsRow,
                        pressed && styles.settingsRowPressed,
                      ]}
                    >
                      <Feather
                        name={item.icon}
                        size={21}
                        color={item.granted ? colors.success : colors.accent}
                      />
                      <View style={styles.featureRowText}>
                        <Text style={styles.settingsRowTitle}>{item.title}</Text>
                        <Text style={styles.settingsRowSub}>{item.sub}</Text>
                      </View>
                      <View
                        style={[
                          styles.featureChip,
                          item.granted ? styles.featureChipOn : styles.featureChipOff,
                        ]}
                      >
                        <Text
                          style={[
                            styles.featureChipText,
                            item.granted ? styles.featureChipTextOn : styles.featureChipTextOff,
                          ]}
                        >
                          {item.granted
                            ? strings.home.settings.readyChip
                            : strings.home.settings.enableChip}
                        </Text>
                      </View>
                    </Pressable>
                    {idx < arr.length - 1 ? <View style={styles.rowDivider} /> : null}
                  </View>
                ))}
              </View>

              <Text style={styles.sectionHeading}>
                {strings.home.settings.generalHeading}
              </Text>
              <View style={styles.settingsGroup}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => openActionPreview(PREVIEW_CALL_ACTION)}
                  style={({ pressed }) => [
                    styles.settingsRow,
                    pressed && styles.settingsRowPressed,
                  ]}
                >
                  <Feather name="phone-call" size={21} color={colors.accent} />
                  <Text style={styles.settingsRowText}>
                    {strings.home.settings.previewCall}
                  </Text>
                  <Feather name="chevron-right" size={20} color={colors.textMuted} />
                </Pressable>

                <View style={styles.rowDivider} />

                <Pressable
                  accessibilityRole="button"
                  onPress={() => openActionPreview(PREVIEW_WHATSAPP_ACTION)}
                  style={({ pressed }) => [
                    styles.settingsRow,
                    pressed && styles.settingsRowPressed,
                  ]}
                >
                  <Feather name="message-circle" size={21} color={colors.accent} />
                  <Text style={styles.settingsRowText}>
                    {strings.home.settings.previewWhatsapp}
                  </Text>
                  <Feather name="chevron-right" size={20} color={colors.textMuted} />
                </Pressable>

                <View style={styles.rowDivider} />

                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setSettingsOpen(false);
                    onOpenPermissions();
                  }}
                  style={({ pressed }) => [
                    styles.settingsRow,
                    pressed && styles.settingsRowPressed,
                  ]}
                >
                  <Feather name="lock" size={21} color={colors.textSecondary} />
                  <Text style={styles.settingsRowText}>
                    {strings.home.settings.reviewPermissions}
                  </Text>
                  <Feather name="chevron-right" size={20} color={colors.textMuted} />
                </Pressable>

                <View style={styles.rowDivider} />

                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setSettingsOpen(false);
                    if (isPlayingBack) {
                      player.pause();
                    }
                    setActivityCard(null);
                    onRestartOnboarding();
                  }}
                  style={({ pressed }) => [
                    styles.settingsRow,
                    pressed && styles.settingsRowPressed,
                  ]}
                >
                  <Feather name="rotate-ccw" size={21} color={colors.textSecondary} />
                  <Text style={styles.settingsRowText}>
                    {strings.home.settings.backToWelcome}
                  </Text>
                  <Feather name="chevron-right" size={20} color={colors.textMuted} />
                </Pressable>
              </View>
            </ScrollView>

            <PillButton
              label={strings.home.settings.done}
              variant="subtle"
              onPress={() => setSettingsOpen(false)}
              style={styles.settingsDone}
            />
          </Animated.View>
        </View>
      </Modal>

      {/* Feature toggle / permission feedback popup */}
      <Modal
        visible={featurePopup !== null}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={() => setFeaturePopup(null)}
      >
        {featurePopup ? (
          <View style={styles.popupOverlay}>
            <Animated.View
              entering={FadeIn.duration(180)}
              exiting={FadeOut.duration(140)}
              style={styles.backdrop}
            >
              <Pressable
                style={StyleSheet.absoluteFill}
                onPress={() => setFeaturePopup(null)}
              />
            </Animated.View>
            <Animated.View
              entering={FadeInDown.springify().damping(18).stiffness(260)}
              style={styles.popupCard}
            >
              <View
                style={[
                  styles.popupIconWrap,
                  featurePopup.tone === 'success'
                    ? styles.popupIconSuccess
                    : featurePopup.tone === 'warning'
                      ? styles.popupIconWarning
                      : styles.popupIconInfo,
                ]}
              >
                <Feather
                  name={
                    featurePopup.tone === 'success'
                      ? 'check-circle'
                      : featurePopup.tone === 'warning'
                        ? 'alert-circle'
                        : 'info'
                  }
                  size={28}
                  color={
                    featurePopup.tone === 'success'
                      ? colors.success
                      : featurePopup.tone === 'warning'
                        ? colors.accent
                        : colors.textPrimary
                  }
                />
              </View>
              <Text style={styles.popupTitle}>{featurePopup.title}</Text>
              <Text style={styles.popupMessage}>{featurePopup.message}</Text>
              <PillButton
                label={strings.home.settings.okButton}
                onPress={() => {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setFeaturePopup(null);
                }}
                style={styles.popupBtn}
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  languagePill: {
    minHeight: touchTarget.minSize,
    maxWidth: 152,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    ...shadows.card,
  },
  languagePillText: {
    ...typography.bodyMedium,
    fontSize: 17,
    color: colors.textPrimary,
    flexShrink: 1,
  },
  topRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  devPill: {
    minHeight: touchTarget.minSize - 6,
    borderRadius: radii.pill,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    opacity: 0.72,
  },
  devPillActive: {
    backgroundColor: colors.devDark,
    borderColor: colors.devDark,
    opacity: 1,
  },
  devPillPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.96 }],
  },
  devDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.textMuted,
  },
  devDotActive: {
    backgroundColor: colors.devAccent,
  },
  devPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  devPillTextActive: {
    color: colors.white,
  },
  settingsButton: {
    width: touchTarget.minSize,
    height: touchTarget.minSize,
    borderRadius: touchTarget.minSize / 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  pillPressed: {
    backgroundColor: colors.surfaceSubtle,
  },
  devBanner: {
    minHeight: touchTarget.minSize,
    marginTop: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.devDark,
    paddingHorizontal: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...shadows.card,
  },
  devBannerPressed: {
    backgroundColor: colors.devDarkSoft,
  },
  devBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  devBannerText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.white,
  },
  activeDocBar: {
    marginTop: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    ...shadows.card,
  },
  activeDocThumb: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.surfaceSubtle,
  },
  activeDocIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDocText: {
    flex: 1,
  },
  activeDocName: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
    color: colors.textPrimary,
    includeFontPadding: true,
  },
  activeDocHint: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textMuted,
    includeFontPadding: true,
  },
  activeDocClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  centerContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    gap: spacing.xl,
  },
  stageWrap: {
    alignItems: 'center',
  },
  badgeSlot: {
    minHeight: 46,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.xl,
    paddingVertical: 10,
    ...shadows.card,
  },
  liveBadgeRecording: {
    backgroundColor: '#BD4237',
  },
  liveBadgePlaying: {
    backgroundColor: colors.success,
  },
  liveDotWhite: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.white,
  },
  liveBadgeText: {
    color: colors.white,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  statusText: {
    ...typography.title,
    fontSize: 30,
    lineHeight: 46,
    color: colors.textPrimary,
    textAlign: 'center',
    marginTop: spacing.xxl,
    paddingTop: 6,
    paddingBottom: 6,
    includeFontPadding: true,
  },
  statusTextRecording: {
    color: '#A6342A',
  },
  statusTextPlaying: {
    color: colors.success,
  },
  cardSlot: {
    width: '100%',
    minHeight: 16,
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingTop: spacing.md,
  },
  quickPill: {
    flex: 1,
    minHeight: 72,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    ...shadows.card,
  },
  quickPillText: {
    fontSize: 18,
    lineHeight: 29,
    fontWeight: '600',
    paddingTop: 3,
    paddingBottom: 2,
    includeFontPadding: true,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.scrim,
  },
  settingsSheet: {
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
  settingsTitle: {
    ...typography.title,
    fontSize: 28,
    lineHeight: 44,
    color: colors.textPrimary,
    paddingTop: 6,
    includeFontPadding: true,
  },
  settingsNote: {
    ...typography.body,
    fontSize: 17,
    lineHeight: 28,
    color: colors.textMuted,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
    paddingTop: 2,
    includeFontPadding: true,
  },
  serverBox: {
    backgroundColor: colors.background,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.lg,
    gap: spacing.xs,
  },
  serverHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  serverLabel: {
    fontSize: 14,
    lineHeight: 24,
    fontWeight: '700',
    letterSpacing: 0.4,
    color: colors.textMuted,
    paddingTop: 2,
    includeFontPadding: true,
  },
  serverOnline: {
    fontSize: 14,
    lineHeight: 24,
    fontWeight: '700',
    color: colors.success,
    paddingTop: 2,
    includeFontPadding: true,
  },
  serverOffline: {
    fontSize: 14,
    lineHeight: 24,
    fontWeight: '700',
    color: colors.danger,
    paddingTop: 2,
    includeFontPadding: true,
  },
  serverChecking: {
    fontSize: 14,
    lineHeight: 24,
    fontWeight: '600',
    color: colors.textSecondary,
    paddingTop: 2,
    includeFontPadding: true,
  },
  serverInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  serverInput: {
    flex: 1,
    minHeight: 46,
    backgroundColor: colors.surface,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingHorizontal: spacing.md,
    fontSize: 15,
    color: colors.textPrimary,
  },
  testBtn: {
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.sm,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  testBtnText: {
    fontSize: 16,
    lineHeight: 26,
    fontWeight: '700',
    color: colors.white,
    paddingTop: 2,
    paddingBottom: 2,
    includeFontPadding: true,
  },
  settingsGroup: {
    backgroundColor: colors.background,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  settingsRow: {
    minHeight: 70,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  settingsRowPressed: {
    backgroundColor: colors.surfaceSubtle,
  },
  settingsRowText: {
    ...typography.bodyMedium,
    flex: 1,
    color: colors.textPrimary,
    paddingTop: 2,
    includeFontPadding: true,
  },
  rowDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 54,
  },
  settingsDone: {
    marginTop: spacing.lg,
    width: '100%',
  },
  settingsScroll: {
    maxHeight: 440,
  },
  settingsScrollContent: {
    paddingBottom: spacing.sm,
  },
  sectionHeading: {
    fontSize: 14,
    lineHeight: 24,
    fontWeight: '700',
    letterSpacing: 0.4,
    color: colors.textMuted,
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
    marginLeft: spacing.xs,
    paddingTop: 2,
    includeFontPadding: true,
  },
  featureRowText: {
    flex: 1,
  },
  settingsRowTitle: {
    ...typography.bodyMedium,
    lineHeight: 30,
    color: colors.textPrimary,
    paddingTop: 2,
    includeFontPadding: true,
  },
  settingsRowSub: {
    fontSize: 14,
    lineHeight: 23,
    color: colors.textMuted,
    marginTop: 1,
    paddingTop: 1,
    includeFontPadding: true,
  },
  featureChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radii.pill,
  },
  featureChipOn: {
    backgroundColor: colors.successSoft,
  },
  featureChipOff: {
    backgroundColor: colors.accentSoft,
  },
  featureChipText: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '700',
    paddingTop: 1,
    includeFontPadding: true,
  },
  featureChipTextOn: {
    color: colors.success,
  },
  featureChipTextOff: {
    color: colors.accentDeep,
  },
  popupOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  popupCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.xxl,
    alignItems: 'center',
    ...shadows.sheet,
  },
  popupIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  popupIconSuccess: {
    backgroundColor: colors.successSoft,
  },
  popupIconWarning: {
    backgroundColor: colors.accentSoft,
  },
  popupIconInfo: {
    backgroundColor: colors.surfaceSubtle,
  },
  popupTitle: {
    ...typography.cardTitle,
    fontSize: 23,
    lineHeight: 36,
    color: colors.textPrimary,
    textAlign: 'center',
    paddingTop: 4,
    includeFontPadding: true,
  },
  popupMessage: {
    ...typography.body,
    fontSize: 17,
    lineHeight: 29,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
    paddingTop: 2,
    includeFontPadding: true,
  },
  popupBtn: {
    width: '100%',
    minHeight: touchTarget.minSize + 6,
    marginTop: spacing.xl,
  },
});
