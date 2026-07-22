import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  PermissionsAndroid,
  Platform,
  ActivityIndicator,
  Alert,
  StatusBar,
} from 'react-native';
import { useNavigation, DrawerActions } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import RNFS from '@dr.pogodin/react-native-fs';

// ─── Types ──────────────────────────────────────────────────────────────────
interface FolderItem {
  name: string;
  path: string;
  isDirectory: boolean;
  mtime?: Date;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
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

function getFolderIcon(name: string): string {
  return FOLDER_ICONS[name.toLowerCase()] ?? '📁';
}

function formatDate(date?: Date): string {
  if (!date) return '';
  return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

// ─── Permission ──────────────────────────────────────────────────────────────
async function requestStoragePermission(): Promise<boolean> {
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
    } else {
      const result = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
      );
      return result === PermissionsAndroid.RESULTS.GRANTED;
    }
  } catch {
    return false;
  }
}

// ─── FolderRow ───────────────────────────────────────────────────────────────
function FolderRow({ item }: { item: FolderItem }) {
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1A1530',
        borderRadius: 12,
        marginHorizontal: 16,
        marginBottom: 8,
        paddingHorizontal: 14,
        paddingVertical: 12,
        borderWidth: 1,
        borderColor: '#2D2449',
      }}
    >
      {/* Icon */}
      <Text style={{ fontSize: 26, marginRight: 14 }}>
        {getFolderIcon(item.name)}
      </Text>

      {/* Info */}
      <View style={{ flex: 1 }}>
        <Text
          numberOfLines={1}
          style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '600' }}
        >
          {item.name}
        </Text>
        {item.mtime && (
          <Text style={{ color: '#6B7280', fontSize: 12, marginTop: 2 }}>
            {formatDate(item.mtime)}
          </Text>
        )}
      </View>

      {/* Arrow */}
      <Text style={{ color: '#7C3AED', fontSize: 18 }}>›</Text>
    </TouchableOpacity>
  );
}

// ─── HomeScreen ───────────────────────────────────────────────────────────────
export default function HomeScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const loadFolders = useCallback(async () => {
    setLoading(true);
    setPermissionDenied(false);

    const granted = await requestStoragePermission();
    if (!granted) {
      setPermissionDenied(true);
      setLoading(false);
      return;
    }

    try {
      const rootPath = RNFS.ExternalStorageDirectoryPath;
      const items = await RNFS.readDir(rootPath);
      const dirs = items
        .filter(item => item.isDirectory())
        .map(item => ({
          name: item.name,
          path: item.path,
          isDirectory: true,
          mtime: item.mtime,
        }))
        .sort((a, b) => a.name.localeCompare(b.name));

      setFolders(dirs);
    } catch (err) {
      Alert.alert('Lỗi', 'Không thể đọc thư mục: ' + String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFolders();
  }, [loadFolders]);

  // ── Render header ──────────────────────────────────────────────────────────
  const ListHeader = (
    <View>
      {/* Top bar */}
      <View
        style={{
          paddingTop: insets.top + 12,
          paddingHorizontal: 16,
          paddingBottom: 16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <TouchableOpacity
          onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: '#1A1530',
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: '#2D2449',
          }}
        >
          <Text style={{ color: '#7C3AED', fontSize: 18 }}>☰</Text>
        </TouchableOpacity>

        <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '700' }}>
          LumoApp
        </Text>

        <TouchableOpacity
          onPress={loadFolders}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: '#1A1530',
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: '#2D2449',
          }}
        >
          <Text style={{ fontSize: 16 }}>🔄</Text>
        </TouchableOpacity>
      </View>

      {/* Section title */}
      <View style={{ paddingHorizontal: 16, marginBottom: 12 }}>
        <Text style={{ color: '#7C3AED', fontSize: 13, fontWeight: '600', letterSpacing: 1 }}>
          BỘ NHỚ THIẾT BỊ
        </Text>
        <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '700', marginTop: 4 }}>
          Thư mục
        </Text>
        {folders.length > 0 && (
          <Text style={{ color: '#6B7280', fontSize: 13, marginTop: 2 }}>
            {folders.length} thư mục
          </Text>
        )}
      </View>
    </View>
  );

  // ── States ─────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0F0B1E', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#7C3AED" />
        <Text style={{ color: '#6B7280', marginTop: 12 }}>Đang tải thư mục...</Text>
      </View>
    );
  }

  if (permissionDenied) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0F0B1E', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Text style={{ fontSize: 48, marginBottom: 16 }}>🔒</Text>
        <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '700', marginBottom: 8, textAlign: 'center' }}>
          Cần quyền truy cập bộ nhớ
        </Text>
        <Text style={{ color: '#6B7280', fontSize: 14, textAlign: 'center', marginBottom: 24 }}>
          Cho phép ứng dụng đọc thư mục trên thiết bị của bạn
        </Text>
        <TouchableOpacity
          onPress={loadFolders}
          style={{
            backgroundColor: '#7C3AED',
            paddingHorizontal: 24,
            paddingVertical: 12,
            borderRadius: 12,
          }}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Cấp quyền</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#0F0B1E' }}>
      <FlatList
        data={folders}
        keyExtractor={item => item.path}
        renderItem={({ item }) => <FolderRow item={item} />}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', paddingVertical: 40 }}>
            <Text style={{ fontSize: 40, marginBottom: 12 }}>📂</Text>
            <Text style={{ color: '#6B7280', fontSize: 15 }}>Không có thư mục nào</Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}
