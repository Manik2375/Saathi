export type ScreenName = 'welcome' | 'language' | 'permissions' | 'home' | 'dev';

export type LanguageCode =
  | 'hi'
  | 'en'
  | 'bn'
  | 'ta'
  | 'te'
  | 'kn'
  | 'ml'
  | 'mr'
  | 'gu'
  | 'pa'
  | 'od';

export interface LanguageOption {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  greeting: string;
  subtitle: string;
}

export type PermissionKey =
  | 'microphone'
  | 'sms'
  | 'gallery'
  | 'camera'
  | 'contactsAndCalls';

export interface PermissionItem {
  key: PermissionKey;
  title: string;
  description: string;
  icon: 'mic' | 'message-square' | 'image' | 'camera' | 'phone-call';
  isReal: boolean;
}

export type PermissionsMap = Record<PermissionKey, boolean>;

export type AssistantState = 'idle' | 'listening' | 'thinking' | 'speaking';

export interface PendingAction {
  id: string;
  kind: 'call' | 'whatsapp' | 'sms' | 'save_contact' | 'location_share' | 'calendar_add' | 'set_reminder';
  contactName: string;
  phoneNumber?: string;
  relation: string;
  detail: string;
  confirmLabel: string;
  cancelLabel: string;
  messagePreview?: string;
  // save_contact
  saveContactName?: string;
  saveContactPhone?: string;
  // calendar_add
  calendarTitle?: string;
  calendarStartMs?: number;
  calendarDurationMinutes?: number;
  // set_reminder
  reminderLabel?: string;
  reminderHour?: number;
  reminderMinute?: number;
}

export interface ActiveDocument {
  id: string;
  fileName: string;
  mimeType: string;
  uri?: string;
  source: 'camera' | 'gallery' | 'share';
  extractedText: string;
}

export type ActivityCardData =
  | {
    id: string;
    kind: 'response';
    transcript: string;
    answer: string;
    audioUrl?: string | null;
    usedSms?: boolean;
    usedDocument?: boolean;
    matchedSmsCount?: number;
    durationMillis: number;
    uri: string;
  }
  | {
    id: string;
    kind: 'document';
    fileName: string;
    mimeType: string;
    uri?: string;
    source: 'camera' | 'gallery' | 'share';
    answer: string;
    audioUrl?: string | null;
    extractedText: string;
  }
  | {
    id: string;
    kind: 'recording';
    durationMillis: number;
    uri: string;
    errorMessage?: string;
  }
  | {
    id: string;
    kind: 'photo';
    uri: string;
    width: number;
    height: number;
    fileName: string | null;
    source: 'camera' | 'gallery';
  }
  | {
    id: string;
    kind: 'shared';
    itemKind: 'image' | 'pdf' | 'file' | 'text';
    uri?: string;
    text?: string;
    fileName: string;
    mimeType: string;
    sizeBytes?: number;
    extraCount?: number;
  }
  | {
    id: string;
    kind: 'notice';
    title: string;
    message: string;
    pendingAction?: PendingAction;
  };
