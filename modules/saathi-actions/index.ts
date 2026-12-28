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

interface NativeSaathiActionsModule {
  searchContacts(queries: string[]): Promise<ContactMatch[]>;
  makeDirectCall(phoneNumber: string): Promise<boolean>;
  sendDirectSms(phoneNumber: string, message: string): Promise<boolean>;
  readCallLog(limit: number): Promise<CallLogEntry[]>;
}

const nativeModule =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<NativeSaathiActionsModule>('SaathiActions')
    : null;

export async function getContactsPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    return await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_CONTACTS);
  } catch {
    return false;
  }
}

export async function requestContactsPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.READ_CONTACTS,
      {
        title: 'Contacts Permission',
        message: 'Allow Saathi to find family members when you ask to call or message them.',
        buttonPositive: 'Allow',
        buttonNegative: 'Cancel',
      }
    );
    return result === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}

export async function getCallPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    return await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.CALL_PHONE);
  } catch {
    return false;
  }
}

export async function requestCallPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.CALL_PHONE,
      {
        title: 'Phone Call Permission',
        message: 'Allow Saathi to place calls directly after you confirm.',
        buttonPositive: 'Allow',
        buttonNegative: 'Cancel',
      }
    );
    return result === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}

export async function getSendSmsPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    return await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.SEND_SMS);
  } catch {
    return false;
  }
}

export async function requestSendSmsPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.SEND_SMS,
      {
        title: 'Send SMS Permission',
        message: 'Allow Saathi to send SMS messages after you confirm.',
        buttonPositive: 'Allow',
        buttonNegative: 'Cancel',
      }
    );
    return result === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}

export async function searchContactsAsync(queries: string[]): Promise<ContactMatch[]> {
  if (Platform.OS !== 'android' || !nativeModule) return [];
  const granted = await getContactsPermissionAsync();
  if (!granted) return [];
  try {
    return await nativeModule.searchContacts(queries);
  } catch {
    return [];
  }
}

export async function makeDirectCallAsync(phoneNumber: string): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  const cleaned = phoneNumber.replace(/[^0-9+*#]/g, '');
  if (!cleaned) return false;

  if (nativeModule) {
    try {
      return await nativeModule.makeDirectCall(cleaned);
    } catch {
      // Fallback below
    }
  }

  try {
    await Linking.openURL(`tel:${encodeURIComponent(cleaned)}`);
    return true;
  } catch {
    return false;
  }
}

export async function sendDirectSmsAsync(
  phoneNumber: string,
  message: string
): Promise<{ sent: boolean; openedComposer: boolean }> {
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

  // Safe fallback: open SMS composer pre-filled
  try {
    await Linking.openURL(`sms:${encodeURIComponent(cleaned)}?body=${encodeURIComponent(message)}`);
    return { sent: false, openedComposer: true };
  } catch {
    return { sent: false, openedComposer: false };
  }
}

export async function getCallLogPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    return await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_CALL_LOG);
  } catch {
    return false;
  }
}

export async function requestCallLogPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.READ_CALL_LOG,
      {
        title: 'Call Log Permission',
        message: 'Allow Saathi to read your call history so it can tell you who called last.',
        buttonPositive: 'Allow',
        buttonNegative: 'Cancel',
      }
    );
    return result === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}

export async function readCallLogAsync(limit = 20): Promise<CallLogEntry[]> {
  if (Platform.OS !== 'android' || !nativeModule) return [];
  let granted = await getCallLogPermissionAsync();
  if (!granted) granted = await requestCallLogPermissionAsync();
  if (!granted) return [];
  try {
    return await nativeModule.readCallLog(limit);
  } catch {
    return [];
  }
}

export async function openWhatsAppMessageAsync(
  phoneNumber: string,
  message: string
): Promise<boolean> {
  let digits = phoneNumber.replace(/[^0-9]/g, '');
  if (!digits) return false;
  // Normalize 10-digit Indian mobile numbers to +91 for WhatsApp deep link
  if (digits.length === 10) {
    digits = `91${digits}`;
  }

  const encoded = encodeURIComponent(message);
  const waAppUrl = `whatsapp://send?phone=${digits}&text=${encoded}`;
  const waWebUrl = `https://wa.me/${digits}?text=${encoded}`;

  try {
    const canOpen = await Linking.canOpenURL(waAppUrl);
    if (canOpen) {
      await Linking.openURL(waAppUrl);
      return true;
    }
  } catch {
    // Fallback to wa.me
  }

  try {
    await Linking.openURL(waWebUrl);
    return true;
  } catch {
    return false;
  }
}
