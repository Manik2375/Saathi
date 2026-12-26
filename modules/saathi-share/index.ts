import { requireOptionalNativeModule, type EventSubscription } from 'expo';
import { Platform } from 'react-native';

export interface SharedItem {
  kind: 'image' | 'pdf' | 'file' | 'text';
  uri?: string;
  text?: string;
  mimeType: string;
  fileName: string;
  sizeBytes?: number;
  receivedAt: number;
}

interface NativeSaathiShareModule {
  getPendingSharedItems(): Promise<SharedItem[]>;
  clearPendingSharedItems(): Promise<void>;
  addListener(
    eventName: 'onSharedItems',
    listener: (event: { items: SharedItem[] }) => void
  ): EventSubscription;
}

const nativeModule =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<NativeSaathiShareModule>('SaathiShare')
    : null;

export async function getPendingSharedItemsAsync(): Promise<SharedItem[]> {
  if (Platform.OS !== 'android' || !nativeModule) {
    return [];
  }
  try {
    return await nativeModule.getPendingSharedItems();
  } catch {
    return [];
  }
}

export async function clearPendingSharedItemsAsync(): Promise<void> {
  if (Platform.OS !== 'android' || !nativeModule) {
    return;
  }
  try {
    await nativeModule.clearPendingSharedItems();
  } catch {
    // Ignore cleanup errors
  }
}

export function addSharedItemsListener(
  listener: (items: SharedItem[]) => void
): EventSubscription | null {
  if (Platform.OS !== 'android' || !nativeModule) {
    return null;
  }
  return nativeModule.addListener('onSharedItems', (event) => {
    if (Array.isArray(event?.items) && event.items.length > 0) {
      listener(event.items);
    }
  });
}
