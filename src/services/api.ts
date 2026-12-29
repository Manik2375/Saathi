import AsyncStorage from '@react-native-async-storage/async-storage';

const SERVER_URL_KEY = '@saathi/server_url';

// Default points to the deployed Railway backend so the app works out of the box.
export const DEFAULT_SERVER_URL = 'https://saathi-production-9b4f0d84.up.railway.app';

export interface ChatHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

export interface SmsPayloadItem {
  address: string;
  body: string;
  date: number;
}

export interface VoiceApiResponse {
  transcript: string;
  answer: string;
  audioUrl: string | null;
  languageCode: string | null;
  action?: 'readSms' | 'call' | 'message' | 'call_log' | 'location_share' | 'calendar_read' | 'calendar_add' | 'set_reminder' | 'save_contact' | null;
  contactQuery?: string;
  contactNumber?: string;
  mentionedContact?: { name: string; number: string } | null;
  channel?: 'whatsapp' | 'sms';
  messageText?: string;
  needsSms?: boolean;
  searchTerms?: string[];
  usedSms?: boolean;
  usedDocument?: boolean;
  matchedSmsCount?: number;
  // set_reminder fields
  reminderLabel?: string;
  reminderHour?: number;
  reminderMinute?: number;
  // calendar_add fields
  calendarTitle?: string;
  calendarStartMs?: number;
  calendarDurationMinutes?: number;
  // save_contact fields
  saveContactName?: string;
  saveContactPhone?: string;
}

export function normalizeServerUrl(url: string): string {
  const trimmed = url.trim().replace(/\/+$/, '');
  if (!trimmed) return DEFAULT_SERVER_URL;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `http://${trimmed}`;
}

export async function loadServerUrl(): Promise<string> {
  try {
    const saved = await AsyncStorage.getItem(SERVER_URL_KEY);
    return saved ? normalizeServerUrl(saved) : DEFAULT_SERVER_URL;
  } catch {
    return DEFAULT_SERVER_URL;
  }
}

export async function saveServerUrl(url: string): Promise<string> {
  const normalized = normalizeServerUrl(url);
  try {
    await AsyncStorage.setItem(SERVER_URL_KEY, normalized);
  } catch {
    // Ignore storage write errors
  }
  return normalized;
}

export async function checkServerHealth(serverUrl: string): Promise<boolean> {
  const baseUrl = normalizeServerUrl(serverUrl);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(`${baseUrl}/health`, {
      method: 'GET',
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

export function uploadVoiceAudio(
  audioUri: string,
  serverUrl: string,
  languageCode?: string | null,
  documentContext?: { text: string; name: string } | null,
  lastContact?: { name: string; number?: string } | null,
  history?: ChatHistoryItem[]
): Promise<VoiceApiResponse> {
  const baseUrl = normalizeServerUrl(serverUrl);

  // Use XMLHttpRequest instead of Expo's WinterCG fetch so React Native streams
  // the local { uri, name, type } FormData part natively without hitting
  // "Unsupported FormDataPart implementation".
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${baseUrl}/api/voice`);
    xhr.timeout = 45000;

    xhr.onload = () => {
      let payload: {
        transcript?: string;
        answer?: string;
        audioUrl?: string | null;
        languageCode?: string | null;
        error?: string;
        details?: unknown;
      } | null = null;

      try {
        payload = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        payload = null;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        const rawAudioUrl = typeof payload?.audioUrl === 'string' ? payload.audioUrl : null;
        const resolvedAudioUrl = rawAudioUrl
          ? /^https?:\/\//i.test(rawAudioUrl)
            ? rawAudioUrl
            : `${baseUrl}${rawAudioUrl.startsWith('/') ? '' : '/'}${rawAudioUrl}`
          : null;

        const rawAction = (payload as { action?: string })?.action;
        const VALID_ACTIONS = new Set(['readSms','call','message','call_log','location_share','calendar_read','calendar_add','set_reminder','save_contact']);
        resolve({
          transcript: typeof payload?.transcript === 'string' ? payload.transcript.trim() : '',
          answer: typeof payload?.answer === 'string' ? payload.answer.trim() : '',
          audioUrl: resolvedAudioUrl,
          languageCode: typeof payload?.languageCode === 'string' ? payload.languageCode : null,
          action: VALID_ACTIONS.has(rawAction ?? '') ? (rawAction as VoiceApiResponse['action']) : null,
          reminderLabel: typeof (payload as { reminderLabel?: unknown })?.reminderLabel === 'string' ? (payload as { reminderLabel: string }).reminderLabel : undefined,
          reminderHour: typeof (payload as { reminderHour?: unknown })?.reminderHour === 'number' ? (payload as { reminderHour: number }).reminderHour : undefined,
          reminderMinute: typeof (payload as { reminderMinute?: unknown })?.reminderMinute === 'number' ? (payload as { reminderMinute: number }).reminderMinute : undefined,
          calendarTitle: typeof (payload as { calendarTitle?: unknown })?.calendarTitle === 'string' ? (payload as { calendarTitle: string }).calendarTitle : undefined,
          calendarStartMs: typeof (payload as { calendarStartMs?: unknown })?.calendarStartMs === 'number' ? (payload as { calendarStartMs: number }).calendarStartMs : undefined,
          calendarDurationMinutes: typeof (payload as { calendarDurationMinutes?: unknown })?.calendarDurationMinutes === 'number' ? (payload as { calendarDurationMinutes: number }).calendarDurationMinutes : undefined,
          saveContactName: typeof (payload as { saveContactName?: unknown })?.saveContactName === 'string' ? (payload as { saveContactName: string }).saveContactName : undefined,
          saveContactPhone: typeof (payload as { saveContactPhone?: unknown })?.saveContactPhone === 'string' ? (payload as { saveContactPhone: string }).saveContactPhone : undefined,
          contactQuery:
            typeof (payload as { contactQuery?: unknown })?.contactQuery === 'string'
              ? (payload as { contactQuery: string }).contactQuery
              : undefined,
          contactNumber:
            typeof (payload as { contactNumber?: unknown })?.contactNumber === 'string'
              ? (payload as { contactNumber: string }).contactNumber
              : undefined,
          channel:
            (payload as { channel?: string })?.channel === 'sms'
              ? 'sms'
              : (payload as { channel?: string })?.channel === 'whatsapp'
                ? 'whatsapp'
                : undefined,
          messageText:
            typeof (payload as { messageText?: unknown })?.messageText === 'string'
              ? (payload as { messageText: string }).messageText
              : undefined,
          needsSms: Boolean((payload as { needsSms?: unknown })?.needsSms),
          searchTerms: Array.isArray((payload as { searchTerms?: unknown })?.searchTerms)
            ? ((payload as { searchTerms?: unknown[] }).searchTerms ?? []).filter(
                (t): t is string => typeof t === 'string'
              )
            : [],
          usedSms: Boolean((payload as { usedSms?: unknown })?.usedSms),
          usedDocument: Boolean((payload as { usedDocument?: unknown })?.usedDocument),
          matchedSmsCount:
            typeof (payload as { matchedSmsCount?: unknown })?.matchedSmsCount === 'number'
              ? (payload as { matchedSmsCount: number }).matchedSmsCount
              : undefined,
        });
        return;
      }

      const detailText =
        typeof payload?.details === 'string'
          ? payload.details
          : payload?.details
            ? JSON.stringify(payload.details)
            : payload?.error ?? `HTTP ${xhr.status}`;
      reject(new Error(detailText));
    };

    xhr.onerror = () => {
      reject(new Error(`Could not connect to ${baseUrl}. Check Wi-Fi and server status.`));
    };

    xhr.ontimeout = () => {
      reject(new Error('Request timed out. Please check your Wi-Fi and server.'));
    };

    const formData = new FormData();
    formData.append('audio', {
      uri: audioUri,
      name: 'voice.m4a',
      type: 'audio/mp4',
    } as unknown as Blob);
    if (languageCode) {
      formData.append('languageCode', languageCode);
    }
    if (documentContext?.text) {
      formData.append('documentText', documentContext.text);
      formData.append('documentName', documentContext.name || 'Document');
    }
    if (lastContact?.name) {
      formData.append('lastContactName', lastContact.name);
      if (lastContact.number) {
        formData.append('lastContactNumber', lastContact.number);
      }
    }
    if (history && history.length > 0) {
      formData.append('history', JSON.stringify(history.slice(-2)));
    }

    xhr.send(formData);
  });
}

export async function answerVoiceWithSms(params: {
  serverUrl: string;
  transcript: string;
  languageCode?: string | null;
  searchTerms: string[];
  smsMessages: SmsPayloadItem[];
  smsPermissionGranted: boolean;
  history?: ChatHistoryItem[];
}): Promise<VoiceApiResponse> {
  const baseUrl = normalizeServerUrl(params.serverUrl);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);

  try {
    const res = await fetch(`${baseUrl}/api/voice/answer-with-sms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript: params.transcript,
        languageCode: params.languageCode,
        searchTerms: params.searchTerms,
        smsMessages: params.smsMessages,
        smsPermissionGranted: params.smsPermissionGranted,
        history: params.history?.slice(-2),
      }),
      signal: controller.signal,
    });

    const payload = (await res.json().catch(() => null)) as {
      transcript?: string;
      answer?: string;
      audioUrl?: string | null;
      languageCode?: string | null;
      usedSms?: boolean;
      matchedSmsCount?: number;
      error?: string;
      details?: unknown;
    } | null;

    if (!res.ok) {
      const detailText =
        typeof payload?.details === 'string'
          ? payload.details
          : payload?.details
            ? JSON.stringify(payload.details)
            : payload?.error ?? `HTTP ${res.status}`;
      throw new Error(detailText);
    }

    const rawAudioUrl = typeof payload?.audioUrl === 'string' ? payload.audioUrl : null;
    const resolvedAudioUrl = rawAudioUrl
      ? /^https?:\/\//i.test(rawAudioUrl)
        ? rawAudioUrl
        : `${baseUrl}${rawAudioUrl.startsWith('/') ? '' : '/'}${rawAudioUrl}`
      : null;

    return {
      transcript: typeof payload?.transcript === 'string' ? payload.transcript.trim() : '',
      answer: typeof payload?.answer === 'string' ? payload.answer.trim() : '',
      audioUrl: resolvedAudioUrl,
      languageCode: typeof payload?.languageCode === 'string' ? payload.languageCode : null,
      usedSms: Boolean(payload?.usedSms),
      matchedSmsCount:
        typeof payload?.matchedSmsCount === 'number' ? payload.matchedSmsCount : undefined,
    };
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Request timed out while checking SMS.');
    }
    throw err instanceof Error ? err : new Error('Failed to check SMS messages.');
  } finally {
    clearTimeout(timeout);
  }
}

export interface DocumentApiResponse {
  fileName: string;
  mimeType: string;
  extractedText: string;
  answer: string;
  audioUrl: string | null;
}

export function sendDocumentToBackend(
  fileUri: string,
  serverUrl: string,
  languageCode = 'hi-IN',
  mimeType = 'image/jpeg',
  fileName = 'document'
): Promise<DocumentApiResponse> {
  const baseUrl = normalizeServerUrl(serverUrl);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${baseUrl}/api/document`);
    xhr.timeout = 90000;

    xhr.onload = () => {
      let payload: {
        fileName?: string;
        mimeType?: string;
        extractedText?: string;
        answer?: string;
        audioUrl?: string | null;
        error?: string;
      } | null = null;
      try { payload = JSON.parse(xhr.responseText); } catch { payload = null; }

      if (xhr.status >= 200 && xhr.status < 300) {
        const rawAudioUrl = typeof payload?.audioUrl === 'string' ? payload.audioUrl : null;
        const resolvedAudioUrl = rawAudioUrl
          ? /^https?:\/\//i.test(rawAudioUrl) ? rawAudioUrl : `${baseUrl}${rawAudioUrl.startsWith('/') ? '' : '/'}${rawAudioUrl}`
          : null;
        resolve({
          fileName: typeof payload?.fileName === 'string' ? payload.fileName : fileName,
          mimeType: typeof payload?.mimeType === 'string' ? payload.mimeType : mimeType,
          extractedText: typeof payload?.extractedText === 'string' ? payload.extractedText : '',
          answer: typeof payload?.answer === 'string' ? payload.answer.trim() : '',
          audioUrl: resolvedAudioUrl,
        });
        return;
      }
      reject(new Error(payload?.error ?? `Server error ${xhr.status}`));
    };

    xhr.onerror = () => reject(new Error(`Could not connect to ${baseUrl}`));
    xhr.ontimeout = () => reject(new Error('Document processing timed out.'));

    const safeFileName = fileName.includes('.')
      ? fileName
      : mimeType.includes('pdf')
        ? `${fileName}.pdf`
        : mimeType.includes('png')
          ? `${fileName}.png`
          : `${fileName}.jpg`;

    const formData = new FormData();
    formData.append('file', { uri: fileUri, name: safeFileName, type: mimeType } as unknown as Blob);
    formData.append('languageCode', languageCode);
    xhr.send(formData);
  });
}

export interface VoiceWithContextResponse {
  answer: string;
  audioUrl: string | null;
  languageCode: string | null;
}

export async function sendVoiceWithContext(
  transcript: string,
  smsTexts: string[],
  serverUrl: string,
  languageCode = 'hi-IN'
): Promise<VoiceWithContextResponse> {
  const baseUrl = normalizeServerUrl(serverUrl);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);

  try {
    const res = await fetch(`${baseUrl}/api/voice-with-context`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript, smsTexts, languageCode }),
      signal: controller.signal,
    });

    const payload = await res.json() as { answer?: string; audioUrl?: string | null; languageCode?: string; error?: string };
    if (!res.ok) throw new Error(payload.error ?? `Server error ${res.status}`);

    const rawAudioUrl = typeof payload.audioUrl === 'string' ? payload.audioUrl : null;
    const resolvedAudioUrl = rawAudioUrl
      ? /^https?:\/\//i.test(rawAudioUrl) ? rawAudioUrl : `${baseUrl}${rawAudioUrl.startsWith('/') ? '' : '/'}${rawAudioUrl}`
      : null;

    return {
      answer: typeof payload.answer === 'string' ? payload.answer.trim() : '',
      audioUrl: resolvedAudioUrl,
      languageCode: typeof payload.languageCode === 'string' ? payload.languageCode : null,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export interface SmsApiResponse {
  answer: string;
  audioUrl: string | null;
}

export interface CallLogPayloadItem {
  id: string;
  number: string;
  name: string;
  type: 'incoming' | 'outgoing' | 'missed' | 'rejected' | 'unknown';
  date: number;
  duration: number;
}

export async function answerVoiceWithCallLog(params: {
  serverUrl: string;
  transcript: string;
  languageCode?: string | null;
  callLogs: CallLogPayloadItem[];
  callLogPermissionGranted?: boolean;
  history?: ChatHistoryItem[];
}): Promise<VoiceApiResponse> {
  const baseUrl = normalizeServerUrl(params.serverUrl);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);

  try {
    const res = await fetch(`${baseUrl}/api/voice/answer-with-calls`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript: params.transcript,
        languageCode: params.languageCode,
        callLogs: params.callLogs,
        callLogPermissionGranted: params.callLogPermissionGranted ?? true,
        history: params.history?.slice(-2),
      }),
      signal: controller.signal,
    });

    const payload = (await res.json().catch(() => null)) as {
      transcript?: string;
      answer?: string;
      audioUrl?: string | null;
      languageCode?: string | null;
      mentionedContact?: { name?: string; number?: string } | null;
      error?: string;
      details?: unknown;
    } | null;

    if (!res.ok) {
      const detailText =
        typeof payload?.details === 'string'
          ? payload.details
          : payload?.details
            ? JSON.stringify(payload.details)
            : payload?.error ?? `HTTP ${res.status}`;
      throw new Error(detailText);
    }

    const rawAudioUrl = typeof payload?.audioUrl === 'string' ? payload.audioUrl : null;
    const resolvedAudioUrl = rawAudioUrl
      ? /^https?:\/\//i.test(rawAudioUrl)
        ? rawAudioUrl
        : `${baseUrl}${rawAudioUrl.startsWith('/') ? '' : '/'}${rawAudioUrl}`
      : null;

    const rawMentioned = payload?.mentionedContact;
    const mentionedContact =
      rawMentioned && typeof rawMentioned.name === 'string' && typeof rawMentioned.number === 'string'
        ? { name: rawMentioned.name, number: rawMentioned.number }
        : null;

    return {
      transcript: typeof payload?.transcript === 'string' ? payload.transcript.trim() : '',
      answer: typeof payload?.answer === 'string' ? payload.answer.trim() : '',
      audioUrl: resolvedAudioUrl,
      languageCode: typeof payload?.languageCode === 'string' ? payload.languageCode : null,
      mentionedContact,
    };
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Request timed out while reading call log.');
    }
    throw err instanceof Error ? err : new Error('Failed to read call log.');
  } finally {
    clearTimeout(timeout);
  }
}

export async function answerVoiceWithLocation(params: {
  serverUrl: string;
  transcript: string;
  languageCode?: string | null;
  lat: number | null;
  lng: number | null;
  address?: string;
  history?: ChatHistoryItem[];
}): Promise<VoiceApiResponse> {
  const baseUrl = normalizeServerUrl(params.serverUrl);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);

  try {
    const res = await fetch(`${baseUrl}/api/voice/answer-with-location`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript: params.transcript,
        languageCode: params.languageCode,
        lat: params.lat,
        lng: params.lng,
        address: params.address ?? '',
        history: params.history?.slice(-2),
      }),
      signal: controller.signal,
    });

    const payload = (await res.json().catch(() => null)) as {
      transcript?: string; answer?: string; audioUrl?: string | null; languageCode?: string | null; error?: string; details?: unknown;
    } | null;

    if (!res.ok) {
      throw new Error(typeof payload?.details === 'string' ? payload.details : payload?.error ?? `HTTP ${res.status}`);
    }

    const rawUrl = typeof payload?.audioUrl === 'string' ? payload.audioUrl : null;
    const audioUrl = rawUrl ? (/^https?:\/\//i.test(rawUrl) ? rawUrl : `${baseUrl}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`) : null;

    return {
      transcript: typeof payload?.transcript === 'string' ? payload.transcript.trim() : '',
      answer: typeof payload?.answer === 'string' ? payload.answer.trim() : '',
      audioUrl,
      languageCode: typeof payload?.languageCode === 'string' ? payload.languageCode : null,
    };
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') throw new Error('Location request timed out.');
    throw err instanceof Error ? err : new Error('Failed to get location answer.');
  } finally {
    clearTimeout(timeout);
  }
}

export interface CalendarEventPayload {
  title: string;
  startMs: number;
  endMs: number;
  allDay: boolean;
  location: string;
}

export async function answerVoiceWithCalendar(params: {
  serverUrl: string;
  transcript: string;
  languageCode?: string | null;
  events: CalendarEventPayload[];
  history?: ChatHistoryItem[];
}): Promise<VoiceApiResponse> {
  const baseUrl = normalizeServerUrl(params.serverUrl);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);

  try {
    const res = await fetch(`${baseUrl}/api/voice/answer-with-calendar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript: params.transcript,
        languageCode: params.languageCode,
        events: params.events,
        history: params.history?.slice(-2),
      }),
      signal: controller.signal,
    });

    const payload = (await res.json().catch(() => null)) as {
      transcript?: string; answer?: string; audioUrl?: string | null; languageCode?: string | null; error?: string; details?: unknown;
    } | null;

    if (!res.ok) {
      throw new Error(typeof payload?.details === 'string' ? payload.details : payload?.error ?? `HTTP ${res.status}`);
    }

    const rawUrl = typeof payload?.audioUrl === 'string' ? payload.audioUrl : null;
    const audioUrl = rawUrl ? (/^https?:\/\//i.test(rawUrl) ? rawUrl : `${baseUrl}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`) : null;

    return {
      transcript: typeof payload?.transcript === 'string' ? payload.transcript.trim() : '',
      answer: typeof payload?.answer === 'string' ? payload.answer.trim() : '',
      audioUrl,
      languageCode: typeof payload?.languageCode === 'string' ? payload.languageCode : null,
    };
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') throw new Error('Calendar request timed out.');
    throw err instanceof Error ? err : new Error('Failed to get calendar answer.');
  } finally {
    clearTimeout(timeout);
  }
}

export async function getTtsAudio(params: {
  serverUrl: string;
  text: string;
  languageCode?: string | null;
}): Promise<{ audioUrl: string | null; languageCode: string | null }> {
  const baseUrl = normalizeServerUrl(params.serverUrl);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    const res = await fetch(`${baseUrl}/api/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: params.text, languageCode: params.languageCode }),
      signal: controller.signal,
    });

    const payload = (await res.json().catch(() => null)) as { audioUrl?: string | null; languageCode?: string | null } | null;
    const rawUrl = typeof payload?.audioUrl === 'string' ? payload.audioUrl : null;
    const audioUrl = rawUrl ? (/^https?:\/\//i.test(rawUrl) ? rawUrl : `${baseUrl}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`) : null;

    return { audioUrl, languageCode: typeof payload?.languageCode === 'string' ? payload.languageCode : null };
  } catch {
    return { audioUrl: null, languageCode: null };
  } finally {
    clearTimeout(timeout);
  }
}

export async function sendSmsToBackend(
  messages: string[],
  serverUrl: string,
  languageCode = 'hi-IN'
): Promise<SmsApiResponse> {
  const baseUrl = normalizeServerUrl(serverUrl);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);

  try {
    const res = await fetch(`${baseUrl}/api/sms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, languageCode }),
      signal: controller.signal,
    });

    const payload = await res.json() as { answer?: string; audioUrl?: string | null; error?: string };

    if (!res.ok) throw new Error(payload.error ?? `Server error ${res.status}`);

    const rawAudioUrl = typeof payload.audioUrl === 'string' ? payload.audioUrl : null;
    const resolvedAudioUrl = rawAudioUrl
      ? /^https?:\/\//i.test(rawAudioUrl)
        ? rawAudioUrl
        : `${baseUrl}${rawAudioUrl.startsWith('/') ? '' : '/'}${rawAudioUrl}`
      : null;

    return {
      answer: typeof payload.answer === 'string' ? payload.answer.trim() : '',
      audioUrl: resolvedAudioUrl,
    };
  } finally {
    clearTimeout(timeout);
  }
}
