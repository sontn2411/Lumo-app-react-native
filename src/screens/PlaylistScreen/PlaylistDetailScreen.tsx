/**
 * PlaylistDetailScreen — Chi tiết 1 playlist
 * - Danh sách video có thể kéo thả để sắp xếp lại
 * - Nút "Phát tất cả" → VideoPlayerScreen với toàn bộ playlist
 * - Swipe xóa từng video
 */
import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StatusBar,
  Alert,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DraggableFlatList, {
  RenderItemParams,
  ScaleDecorator,
} from 'react-native-draggable-flatlist';
import { ArrowLeft, Play, Trash2, GripVertical, ListVideo } from 'lucide-react-native';
import { formatTime } from '../VideoPlayerScreen/components/playerViewUtils';
import { usePlaylists, PlaylistItem } from './hooks/usePlaylists';
import { RootStackParamList } from '../../navigation/types';

type RouteProps = RouteProp<RootStackParamList, 'PlaylistDetail'>;

// ─── VideoRow ─────────────────────────────────────────────────────────────────
const VideoRow = React.memo(function VideoRow({
  item,
  drag,
  isActive,
  getIndex,
  onRemove,
  onPlay,
}: RenderItemParams<PlaylistItem> & {
  onRemove: (id: string) => void;
  onPlay: (index: number) => void;
}) {
  const index = getIndex?.() ?? 0;
  return (
    <ScaleDecorator>
      <TouchableOpacity
        onPress={() => onPlay(index)}
        onLongPress={drag}
        delayLongPress={200}
        activeOpacity={0.8}
        className={`flex-row items-center mx-4 mb-2 p-3 rounded-xl ${
          isActive ? 'bg-app-accent/30' : 'bg-app-surface'
        }`}
      >
        {/* Thumbnail placeholder + index */}
        <View className="w-14 h-10 rounded-lg bg-app-border items-center justify-center mr-3">
          <Text className="text-app-accent font-bold text-xs">{index + 1}</Text>
        </View>

        {/* Info */}
        <View className="flex-1">
          <Text className="text-white text-sm font-semibold" numberOfLines={1}>
            {item.filename}
          </Text>
          <Text className="text-gray-400 text-xs mt-0.5">
            {formatTime(item.duration)}
          </Text>
        </View>

        {/* Actions */}
        <View className="flex-row items-center gap-3">
          <TouchableOpacity
            onPress={() => onRemove(item.id)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Trash2 size={16} color="#6B7280" />
          </TouchableOpacity>
          <GripVertical size={18} color="#4B5563" />
        </View>
      </TouchableOpacity>
    </ScaleDecorator>
  );
});

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function PlaylistDetailScreen() {
  const navigation = useNavigation<any>();
  const route      = useRoute<RouteProps>();
  const insets     = useSafeAreaInsets();

  const { playlistId } = route.params;
  const { playlists, removeFromPlaylist, reorderItems } = usePlaylists();
  const playlist = useMemo(
    () => playlists.find(p => p.id === playlistId),
    [playlists, playlistId],
  );

  // Local copy để drag không phụ thuộc async
  const [items, setItems] = useState<PlaylistItem[]>(playlist?.items ?? []);
  // Đồng bộ khi playlist thay đổi từ bên ngoài
  React.useEffect(() => {
    if (playlist) setItems(playlist.items);
  }, [playlist]);

  const handleDragEnd = useCallback(({ data }: { data: PlaylistItem[] }) => {
    setItems(data);
    reorderItems(playlistId, data);
  }, [playlistId, reorderItems]);

  const handleRemove = useCallback((videoId: string) => {
    Alert.alert('Xóa video', 'Xóa video này khỏi playlist?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: () => removeFromPlaylist(playlistId, videoId),
      },
    ]);
  }, [playlistId, removeFromPlaylist]);

  const handlePlayAll = useCallback(() => {
    if (items.length === 0) return;
    navigation.navigate('VideoPlayer', {
      uri:        items[0].uri,
      title:      items[0].filename,
      duration:   items[0].duration,
      playlist:   items,
    });
  }, [navigation, items]);

  const handlePlayFrom = useCallback((startIndex: number) => {
    const video = items[startIndex];
    navigation.navigate('VideoPlayer', {
      uri:        video.uri,
      title:      video.filename,
      duration:   video.duration,
      playlist:   items,
      startIndex,
    });
  }, [navigation, items]);

  const renderItem = useCallback((params: RenderItemParams<PlaylistItem>) => (
    <VideoRow
      {...params}
      onRemove={handleRemove}
      onPlay={handlePlayFrom}
    />
  ), [handleRemove, handlePlayFrom]);

  if (!playlist) {
    return (
      <View className="flex-1 bg-app-bg items-center justify-center">
        <Text className="text-gray-400">Playlist không tồn tại</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-app-bg">
      <StatusBar barStyle="light-content" backgroundColor="#0F0B1E" />

      {/* Header */}
      <View
        className="px-4 pb-3 border-b border-app-border"
        style={{ paddingTop: insets.top + 8 }}
      >
        <View className="flex-row items-center gap-3 mb-3">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="w-9 h-9 rounded-xl bg-white/[0.06] items-center justify-center"
          >
            <ArrowLeft size={18} color="#fff" />
          </TouchableOpacity>
          <View className="flex-1">
            <Text className="text-white text-lg font-bold" numberOfLines={1}>
              {playlist.name}
            </Text>
            <Text className="text-gray-500 text-xs mt-0.5">
              {items.length} video
            </Text>
          </View>
        </View>

        {/* Play all button */}
        <TouchableOpacity
          onPress={handlePlayAll}
          disabled={items.length === 0}
          className="flex-row items-center justify-center bg-app-accent py-3 rounded-xl gap-2"
          style={{ opacity: items.length === 0 ? 0.4 : 1 }}
        >
          <Play size={18} color="#fff" fill="#fff" />
          <Text className="text-white font-bold text-sm">Phát tất cả</Text>
        </TouchableOpacity>
      </View>

      {/* Danh sách kéo thả */}
      {items.length === 0 ? (
        <View className="flex-1 items-center justify-center">
          <ListVideo size={52} color="#2D2449" />
          <Text className="text-gray-600 font-semibold mt-4">Playlist trống</Text>
          <Text className="text-gray-700 text-xs mt-2 text-center px-8">
            Long-press vào video ở màn hình chính để thêm vào đây
          </Text>
        </View>
      ) : (
        <DraggableFlatList
          data={items}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          onDragEnd={handleDragEnd}
          contentContainerStyle={{ paddingTop: 12, paddingBottom: insets.bottom + 24 }}
          showsVerticalScrollIndicator={false}
          activationDistance={8}
        />
      )}
    </View>
  );
}
