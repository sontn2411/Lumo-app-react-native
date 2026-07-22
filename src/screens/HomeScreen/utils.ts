import { PermissionsAndroid, Platform } from 'react-native';

// ─── Folder icon map ──────────────────────────────────────────────────────────
const FOLDER_ICONS: Record<string, string> = {
  dcim: '📷',
  pictures: '🖼️',
  downloads: '⬇️',
  music: '🎵',
  movies: '🎬',
  documents: '📄',
  android: '🤖',
  whatsapp: '💬',
  telegram: '✈️',
  bluetooth: '🔵',
  alarms: '⏰',
  ringtones: '🔔',
  notifications: '🔔',
  podcasts: '🎙️',
  audiobooks: '📚',
};

export function getFolderIcon(name: string): string {
  return FOLDER_ICONS[name.toLowerCase()] ?? '📁';
}

// ─── Format date ──────────────────────────────────────────────────────────────
export function formatDate(date?: Date): string {
  if (!date) return '';
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

// ─── Storage permission ───────────────────────────────────────────────────────
export async function requestStoragePermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    if (Platform.Version >= 33) {
      const results = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES,
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO,
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO,
      ]);
      return Object.values(results).some(
        r => r === PermissionsAndroid.RESULTS.GRANTED,
      );
    }
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
    );
    return result === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}
