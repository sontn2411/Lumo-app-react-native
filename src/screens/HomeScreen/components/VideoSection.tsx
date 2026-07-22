import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Play, Video } from 'lucide-react-native';
import { VideoItem } from '../hooks/useVideos';
import { RootStackParamList } from '../../../navigation/types';

const SCREEN_WIDTH = Dimensions.get('window').width;
const CARD_WIDTH = (SCREEN_WIDTH - 16 * 2 - 8) / 2; // 2 cột, padding 16 hai bên, gap 8

// ─── Format duration ──────────────────────────────────────────────────────────
function formatDuration(seconds: number): string {
  if (!seconds) return '';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

// ─── VideoCard ────────────────────────────────────────────────────────────────
interface VideoCardProps {
  item: VideoItem;
  onPress?: (item: VideoItem) => void;
}

type NavProp = NativeStackNavigationProp<RootStackParamList, 'Main'>;

export function VideoCard({ item, onPress }: VideoCardProps) {
  const navigation = useNavigation<NavProp>();

  const handlePress = () => {
    if (onPress) {
      onPress(item);
    } else {
      navigation.navigate('VideoPlayer', {
        uri: item.uri,
        title: item.filename,
        duration: item.duration,
      });
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={handlePress}
      className="rounded-xl overflow-hidden bg-app-surface"
      style={{ width: CARD_WIDTH, marginBottom: 8 }}
    >
      {/* Thumbnail */}
      <View style={{ width: CARD_WIDTH, height: CARD_WIDTH * 0.65 }}>
        <Image
          source={{ uri: item.uri }}
          style={{ width: '100%', height: '100%' }}
          resizeMode="cover"
        />
        {/* Play overlay */}
        <View
          className="absolute inset-0 items-center justify-center"
          style={{ backgroundColor: 'rgba(0,0,0,0.2)' }}
        >
          <View className="w-9 h-9 rounded-full bg-app-accent/80 items-center justify-center">
            <Play size={16} color="#FFFFFF" fill="#FFFFFF" />
          </View>
        </View>
        {/* Duration badge */}
        {item.duration > 0 && (
          <View className="absolute bottom-1.5 right-1.5 bg-black/70 rounded px-1.5 py-0.5">
            <Text className="text-white text-xs font-medium">
              {formatDuration(item.duration)}
            </Text>
          </View>
        )}
      </View>

      {/* Filename */}
      <View className="px-2 py-2">
        <Text className="text-white text-xs font-medium" numberOfLines={2}>
          {item.filename}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

// ─── VideoSectionHeader ───────────────────────────────────────────────────────
interface VideoSectionHeaderProps {
  count: number;
  loading?: boolean;
}

export function VideoSectionHeader({ count, loading }: VideoSectionHeaderProps) {
  return (
    <View className="px-4 mb-3">
      <Text className="text-app-accent text-xs font-semibold tracking-widest uppercase">
        Thư viện
      </Text>
      <View className="flex-row items-baseline">
        <Text className="text-white text-2xl font-bold mt-1">Video</Text>
        {!loading && count > 0 && (
          <Text className="text-app-muted text-sm ml-2">{count} video</Text>
        )}
      </View>
    </View>
  );
}

// ─── Empty state (dùng trong HomeScreen) ─────────────────────────────────────
export function VideoEmptyState() {
  return (
    <View className="items-center py-10">
      <Video size={48} color="#6B7280" />
      <Text className="text-app-muted text-base mt-3">Không tìm thấy video nào</Text>
    </View>
  );
}
