import { requireOptionalNativeModule } from 'expo';
import { PermissionsAndroid, Platform } from 'react-native';

export interface SmsMessage {
  id: string;
  address: string;
  body: string;
  date: number;
  read: boolean;
}

interface NativeSaathiSmsModule {
  readInbox(limit: number): Promise<SmsMessage[]>;
}

const nativeModule =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<NativeSaathiSmsModule>('SaathiSms')
    : null;

export async function getSmsPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return false;
  }
  try {
    return await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_SMS);
  } catch {
    return false;
  }
}

export interface SmsPermissionDialogCopy {
  title: string;
  message: string;
  buttonPositive: string;
  buttonNegative: string;
}

export async function requestSmsPermissionAsync(
  dialogCopy?: SmsPermissionDialogCopy
): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return false;
  }
  try {
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.READ_SMS,
      {
        title: dialogCopy?.title ?? 'SMS Permission',
        message:
          dialogCopy?.message ??
          'Allow Saathi to read SMS messages so you can check pending bills.',
        buttonPositive: dialogCopy?.buttonPositive ?? 'Allow',
        buttonNegative: dialogCopy?.buttonNegative ?? 'Cancel',
      }
    );
    return result === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}

export async function readSmsInboxAsync(limit = 50): Promise<SmsMessage[]> {
  if (Platform.OS !== 'android' || !nativeModule) {
    return [];
  }
  const granted = await getSmsPermissionAsync();
  if (!granted) {
    return [];
  }
  try {
    return await nativeModule.readInbox(limit);
  } catch {
    return [];
  }
}
