import { EventEmitter } from 'expo-modules-core';
type Subscription = { remove(): void };
import { requireOptionalNativeModule } from 'expo';
import { Linking, PermissionsAndroid, Platform } from 'react-native';

export interface ContactMatch {
  id: string;
  name: string;
  number: string;
  score: number;
}

export interface CallLogEntry {
  id: string;
  number: string;
  name: string;
  type: 'incoming' | 'outgoing' | 'missed' | 'rejected' | 'unknown';
  date: number;
  duration: number;
}

export interface LocationResult {
  lat: number;
  lng: number;
  accuracy: number;
  address?: string;
  city?: string;
  state?: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  startMs: number;
  endMs: number;
  allDay: boolean;
  location: string;
  description: string;
}

interface NativeSaathiActionsModule {
  searchContacts(queries: string[]): Promise<ContactMatch[]>;
  saveContact(name: string, phone: string): Promise<boolean>;
  makeDirectCall(phoneNumber: string): Promise<boolean>;
  sendDirectSms(phoneNumber: string, message: string): Promise<boolean>;
  readCallLog(limit: number): Promise<CallLogEntry[]>;
  getLocation(): Promise<LocationResult | null>;
  readCalendarEvents(daysAhead: number): Promise<CalendarEvent[]>;
  createCalendarEvent(title: string, startMs: number, durationMinutes: number, description: string): Promise<boolean>;
  setAlarm(label: string, hour: number, minute: number): Promise<boolean>;
}

const nativeModule =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<NativeSaathiActionsModule>('SaathiActions')
    : null;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const emitter: { addListener(event: string, cb: (e: any) => void): Subscription } | null =
  nativeModule ? new (EventEmitter as any)(nativeModule) : null;

// ── Contacts ────────────────────────────────────────────────────────────────

export async function getContactsPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try { return await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_CONTACTS); } catch { return false; }
}

export async function requestContactsPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_CONTACTS, {
      title: 'Contacts Permission',
      message: 'Allow Saathi to find family members when you ask to call or message them.',
      buttonPositive: 'Allow', buttonNegative: 'Cancel',
    });
    return r === PermissionsAndroid.RESULTS.GRANTED;
  } catch { return false; }
}

export async function getWriteContactsPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try { return await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.WRITE_CONTACTS); } catch { return false; }
}

export async function requestWriteContactsPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.WRITE_CONTACTS, {
      title: 'Save Contact Permission',
      message: 'Allow Saathi to save new contacts to your phone.',
      buttonPositive: 'Allow', buttonNegative: 'Cancel',
    });
    return r === PermissionsAndroid.RESULTS.GRANTED;
  } catch { return false; }
}

export async function searchContactsAsync(queries: string[]): Promise<ContactMatch[]> {
  if (Platform.OS !== 'android' || !nativeModule) return [];
  if (!(await getContactsPermissionAsync())) return [];
  try { return await nativeModule.searchContacts(queries); } catch { return []; }
}

export async function saveContactAsync(name: string, phone: string): Promise<boolean> {
  if (Platform.OS !== 'android' || !nativeModule) return false;
  let granted = await getWriteContactsPermissionAsync();
  if (!granted) granted = await requestWriteContactsPermissionAsync();
  if (!granted) return false;
  try { return await nativeModule.saveContact(name, phone); } catch { return false; }
}

// ── Calls ────────────────────────────────────────────────────────────────────

export async function getCallPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try { return await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.CALL_PHONE); } catch { return false; }
}

export async function requestCallPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CALL_PHONE, {
      title: 'Phone Call Permission',
      message: 'Allow Saathi to place calls directly after you confirm.',
      buttonPositive: 'Allow', buttonNegative: 'Cancel',
    });
    return r === PermissionsAndroid.RESULTS.GRANTED;
  } catch { return false; }
}

export async function getSendSmsPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try { return await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.SEND_SMS); } catch { return false; }
}

export async function requestSendSmsPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.SEND_SMS, {
      title: 'Send SMS Permission',
      message: 'Allow Saathi to send SMS messages after you confirm.',
      buttonPositive: 'Allow', buttonNegative: 'Cancel',
    });
    return r === PermissionsAndroid.RESULTS.GRANTED;
  } catch { return false; }
}

export async function getCallLogPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try { return await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_CALL_LOG); } catch { return false; }
}

export async function requestCallLogPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_CALL_LOG, {
      title: 'Call Log Permission',
      message: 'Allow Saathi to read your call history so it can tell you who called last.',
      buttonPositive: 'Allow', buttonNegative: 'Cancel',
    });
    return r === PermissionsAndroid.RESULTS.GRANTED;
  } catch { return false; }
}

export async function makeDirectCallAsync(phoneNumber: string): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  const cleaned = phoneNumber.replace(/[^0-9+*#]/g, '');
  if (!cleaned) return false;
  if (nativeModule) {
    try { return await nativeModule.makeDirectCall(cleaned); } catch {}
  }
  try { await Linking.openURL(`tel:${encodeURIComponent(cleaned)}`); return true; } catch { return false; }
}

export async function sendDirectSmsAsync(phoneNumber: string, message: string): Promise<{ sent: boolean; openedComposer: boolean }> {
  if (Platform.OS !== 'android') return { sent: false, openedComposer: false };
  const cleaned = phoneNumber.replace(/[^0-9+]/g, '');
  if (!cleaned || !message.trim()) return { sent: false, openedComposer: false };
  if (nativeModule) {
    const hasPerm = await getSendSmsPermissionAsync();
    if (hasPerm) {
      const ok = await nativeModule.sendDirectSms(cleaned, message).catch(() => false);
      if (ok) return { sent: true, openedComposer: false };
    }
  }
  try {
    await Linking.openURL(`sms:${encodeURIComponent(cleaned)}?body=${encodeURIComponent(message)}`);
    return { sent: false, openedComposer: true };
  } catch { return { sent: false, openedComposer: false }; }
}

export async function readCallLogAsync(limit = 20): Promise<CallLogEntry[]> {
  if (Platform.OS !== 'android' || !nativeModule) return [];
  let granted = await getCallLogPermissionAsync();
  if (!granted) granted = await requestCallLogPermissionAsync();
  if (!granted) return [];
  try { return await nativeModule.readCallLog(limit); } catch { return []; }
}

export async function openWhatsAppMessageAsync(phoneNumber: string, message: string): Promise<boolean> {
  let digits = phoneNumber.replace(/[^0-9]/g, '');
  if (!digits) return false;
  if (digits.length === 10) digits = `91${digits}`;
  const encoded = encodeURIComponent(message);
  const waAppUrl = `whatsapp://send?phone=${digits}&text=${encoded}`;
  const waWebUrl = `https://wa.me/${digits}?text=${encoded}`;
  try {
    if (await Linking.canOpenURL(waAppUrl)) { await Linking.openURL(waAppUrl); return true; }
  } catch {}
  try { await Linking.openURL(waWebUrl); return true; } catch { return false; }
}

// ── Location ─────────────────────────────────────────────────────────────────

export async function getLocationPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try { return await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION); } catch { return false; }
}

export async function requestLocationPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION, {
      title: 'Location Permission',
      message: 'Allow Saathi to know your location so it can tell you where you are or share it with family.',
      buttonPositive: 'Allow', buttonNegative: 'Cancel',
    });
    return r === PermissionsAndroid.RESULTS.GRANTED;
  } catch { return false; }
}

export async function getLocationAsync(): Promise<LocationResult | null> {
  if (Platform.OS !== 'android' || !nativeModule) return null;
  let granted = await getLocationPermissionAsync();
  if (!granted) granted = await requestLocationPermissionAsync();
  if (!granted) return null;
  try { return await nativeModule.getLocation(); } catch { return null; }
}

// ── Calendar ─────────────────────────────────────────────────────────────────

export async function getCalendarPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try { return await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_CALENDAR); } catch { return false; }
}

export async function requestCalendarPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_CALENDAR, {
      title: 'Calendar Permission',
      message: 'Allow Saathi to read and add calendar events.',
      buttonPositive: 'Allow', buttonNegative: 'Cancel',
    });
    return r === PermissionsAndroid.RESULTS.GRANTED;
  } catch { return false; }
}

export async function getWriteCalendarPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try { return await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.WRITE_CALENDAR); } catch { return false; }
}

export async function requestWriteCalendarPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.WRITE_CALENDAR, {
      title: 'Calendar Write Permission',
      message: 'Allow Saathi to add events to your calendar.',
      buttonPositive: 'Allow', buttonNegative: 'Cancel',
    });
    return r === PermissionsAndroid.RESULTS.GRANTED;
  } catch { return false; }
}

export async function readCalendarEventsAsync(daysAhead = 7): Promise<CalendarEvent[]> {
  if (Platform.OS !== 'android' || !nativeModule) return [];
  let granted = await getCalendarPermissionAsync();
  if (!granted) granted = await requestCalendarPermissionAsync();
  if (!granted) return [];
  try { return await nativeModule.readCalendarEvents(daysAhead); } catch { return []; }
}

export async function createCalendarEventAsync(
  title: string, startMs: number, durationMinutes: number, description = ''
): Promise<boolean> {
  if (Platform.OS !== 'android' || !nativeModule) return false;
  let granted = await getWriteCalendarPermissionAsync();
  if (!granted) granted = await requestWriteCalendarPermissionAsync();
  if (!granted) return false;
  try { return await nativeModule.createCalendarEvent(title, startMs, durationMinutes, description); } catch { return false; }
}

// ── Alarm ────────────────────────────────────────────────────────────────────

export async function setAlarmAsync(label: string, hour: number, minute: number): Promise<boolean> {
  if (Platform.OS !== 'android' || !nativeModule) return false;
  try { return await nativeModule.setAlarm(label, hour, minute); } catch { return false; }
}

// ── Real-time SMS listener ───────────────────────────────────────────────────

export async function getReceiveSmsPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try { return await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECEIVE_SMS); } catch { return false; }
}

export async function requestReceiveSmsPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECEIVE_SMS, {
      title: 'Auto-read OTP SMS Permission',
      message: 'Allow Saathi to detect incoming OTP and bank alert SMS messages and read them aloud.',
      buttonPositive: 'Allow', buttonNegative: 'Cancel',
    });
    return r === PermissionsAndroid.RESULTS.GRANTED;
  } catch { return false; }
}

export interface SmsReceivedEvent {
  address: string;
  body: string;
  timestamp: number;
}

export function addSmsReceivedListener(
  callback: (event: SmsReceivedEvent) => void
): Subscription | null {
  if (!emitter) return null;
  return emitter.addListener('onSmsReceived', callback);
}
