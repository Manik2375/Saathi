import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  AssistantState,
  LanguageCode,
  LanguageOption,
  PendingAction,
  PermissionItem,
  PermissionsMap,
} from '../types/assistant';

const STORAGE_KEYS = {
  language: '@saathi/language',
  permissions: '@saathi/permissions',
  onboardingDone: '@saathi/onboarding_done',
} as const;

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: 'hi',
    nativeName: 'हिन्दी',
    englishName: 'Hindi',
    greeting: 'नमस्ते',
    subtitle: 'आपकी आवाज़ से मदद करने वाला साथी',
  },
  {
    code: 'en',
    nativeName: 'English',
    englishName: 'English',
    greeting: 'Namaste',
    subtitle: 'A calm voice companion for everyday tasks',
  },
  {
    code: 'ta',
    nativeName: 'தமிழ்',
    englishName: 'Tamil',
    greeting: 'வணக்கம்',
    subtitle: 'தினசரி உதவிகளுக்கான குரல் துணை',
  },
  {
    code: 'te',
    nativeName: 'తెలుగు',
    englishName: 'Telugu',
    greeting: 'నమస్కారం',
    subtitle: 'రోజువారీ పనులకు మీ వాయిస్ సహాయకుడు',
  },
  {
    code: 'mr',
    nativeName: 'मराठी',
    englishName: 'Marathi',
    greeting: 'नमस्कार',
    subtitle: 'दैनंदिन मदतीसाठी तुमचा आवाज साथी',
  },
  {
    code: 'bn',
    nativeName: 'বাংলা',
    englishName: 'Bengali',
    greeting: 'নমস্কার',
    subtitle: 'প্রতিদিনের কাজের জন্য আপনার কণ্ঠ সাথী',
  },
  {
    code: 'kn',
    nativeName: 'ಕನ್ನಡ',
    englishName: 'Kannada',
    greeting: 'ನಮಸ್ಕಾರ',
    subtitle: 'ದೈನಂದಿನ ಕೆಲಸಗಳಿಗೆ ನಿಮ್ಮ ಧ್ವನಿ ಸಾಥಿ',
  },
  {
    code: 'ml',
    nativeName: 'മലയാളം',
    englishName: 'Malayalam',
    greeting: 'നമസ്കാരം',
    subtitle: 'നിത്യജീവിതത്തിലെ സഹായത്തിനുള്ള ശബ്ദ കൂട്ടുകാരൻ',
  },
  {
    code: 'gu',
    nativeName: 'ગુજરાતી',
    englishName: 'Gujarati',
    greeting: 'નમસ્તે',
    subtitle: 'રોજબરોજના કામ માટે તમારો અવાજ સાથી',
  },
  {
    code: 'pa',
    nativeName: 'ਪੰਜਾਬੀ',
    englishName: 'Punjabi',
    greeting: 'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ',
    subtitle: 'ਰੋਜ਼ਾਨਾ ਕੰਮਾਂ ਲਈ ਤੁਹਾਡਾ ਆਵਾਜ਼ ਸਾਥੀ',
  },
  {
    code: 'od',
    nativeName: 'ଓଡ଼ିଆ',
    englishName: 'Odia',
    greeting: 'ନମସ୍କାର',
    subtitle: 'ଦୈନନ୍ଦିନ କାମ ପାଇଁ ଆପଣଙ୍କ ସ୍ୱର ସାଥୀ',
  },
];

export const PERMISSION_ITEMS: PermissionItem[] = [
  {
    key: 'microphone',
    title: 'Microphone',
    description: 'To hear your voice',
    icon: 'mic',
    isReal: true,
  },
  {
    key: 'sms',
    title: 'SMS',
    description: 'To check pending bills',
    icon: 'message-square',
    isReal: true,
  },
  {
    key: 'gallery',
    title: 'Gallery',
    description: 'To read saved bills or letters',
    icon: 'image',
    isReal: true,
  },
  {
    key: 'camera',
    title: 'Camera',
    description: 'To take a photo of a bill or letter',
    icon: 'camera',
    isReal: true,
  },
  {
    key: 'contactsAndCalls',
    title: 'Contacts & Calls',
    description: 'To call family when you ask (preview)',
    icon: 'phone-call',
    isReal: false,
  },
];

export const DEFAULT_PERMISSIONS: PermissionsMap = {
  microphone: false,
  sms: false,
  gallery: false,
  camera: false,
  contactsAndCalls: false,
};

export const PREVIEW_CALL_ACTION: PendingAction = {
  id: 'preview-call',
  kind: 'call',
  contactName: 'Family Contact',
  relation: 'Confirmation preview',
  detail: 'UI preview only — no call placed',
  confirmLabel: 'Yes, Call',
  cancelLabel: 'Cancel',
};

export const PREVIEW_WHATSAPP_ACTION: PendingAction = {
  id: 'preview-whatsapp',
  kind: 'whatsapp',
  contactName: 'Family Contact',
  relation: 'Confirmation preview',
  detail: 'UI preview only — no message sent',
  messagePreview: '“Your confirmation message appears here.”',
  confirmLabel: 'Yes, Send',
  cancelLabel: 'Cancel',
};

export function getLanguageByCode(code: LanguageCode | null): LanguageOption {
  return SUPPORTED_LANGUAGES.find((lang) => lang.code === code) ?? SUPPORTED_LANGUAGES[1];
}

export function formatDuration(durationMillis: number): string {
  const totalSeconds = Math.max(0, Math.floor(durationMillis / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export function normalizeMeteringLevel(meteringDb?: number): number {
  if (typeof meteringDb !== 'number' || Number.isNaN(meteringDb)) {
    return 0;
  }
  const clamped = Math.max(-60, Math.min(0, meteringDb));
  return (clamped + 60) / 60;
}

export function getStatusLabel(
  state: AssistantState,
  durationMillis = 0,
  isPlayingBack = false
): string {
  if (isPlayingBack) {
    return 'Playing your voice...';
  }
  switch (state) {
    case 'idle':
      return 'Tap and speak';
    case 'listening':
      return `Listening... ${formatDuration(durationMillis)}`;
    case 'thinking':
      return 'Saving audio...';
    case 'speaking':
      return 'Playing your voice...';
  }
}

export async function loadSavedLanguage(): Promise<LanguageCode | null> {
  try {
    const value = await AsyncStorage.getItem(STORAGE_KEYS.language);
    if (value && SUPPORTED_LANGUAGES.some((item) => item.code === value)) {
      return value as LanguageCode;
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveLanguage(code: LanguageCode): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.language, code);
  } catch {
    // Ignore storage errors
  }
}

export async function loadSavedPermissions(): Promise<PermissionsMap> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.permissions);
    if (!raw) {
      return DEFAULT_PERMISSIONS;
    }
    const parsed = JSON.parse(raw) as Partial<PermissionsMap>;
    return {
      microphone: Boolean(parsed.microphone),
      sms: Boolean(parsed.sms),
      gallery: Boolean(parsed.gallery),
      camera: Boolean(parsed.camera),
      contactsAndCalls: Boolean(parsed.contactsAndCalls),
    };
  } catch {
    return DEFAULT_PERMISSIONS;
  }
}

export async function savePermissions(permissions: PermissionsMap): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.permissions, JSON.stringify(permissions));
  } catch {
    // Ignore storage errors
  }
}

export async function loadOnboardingDone(): Promise<boolean> {
  try {
    const value = await AsyncStorage.getItem(STORAGE_KEYS.onboardingDone);
    return value === 'true';
  } catch {
    return false;
  }
}

export async function saveOnboardingDone(done: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.onboardingDone, done ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}
