/**
 * AllVideosScreen — Toàn bộ video trong bộ nhớ máy
 * Hỗ trợ infinite scroll, thêm vào playlist, phát video, xóa video.
 */
import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, RefreshCw, AlertTriangle } from 'lucide-react-native';
import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import { useVideos, VideoItem } from '../HomeScreen/hooks/useVideos';
import { VideoCard } from '../HomeScreen/components/VideoSection';

// ─── Delete Confirm Modal ─────────────────────────────────────────────────────
function DeleteConfirmModal({
  visible,
  item,
  onConfirm,
  onCancel,
  deleting,
}: {
  visible: boolean;
  item: VideoItem | null;
  onConfirm: () => void;
  onCancel: () => void;
  deleting: boolean;
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View className="flex-1 items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.7)' }}>
        <View className="bg-app-surface rounded-3xl p-6 mx-6 w-full">
          {/* Icon */}
          <View className="items-center mb-4">
            <View className="w-16 h-16 rounded-full bg-red-500/15 items-center justify-center">
              <AlertTriangle size={32} color="#EF4444" />
            </View>
          </View>

          {/* Title */}
          <Text className="text-white text-lg font-bold text-center mb-2">
            Xóa video?
          </Text>
          <Text className="text-gray-400 text-sm text-center mb-1" numberOfLines={2}>
            {item?.filename}
          </Text>
          <Text className="text-gray-600 text-xs text-center mb-6">
            Video sẽ bị xóa vĩnh viễn khỏi bộ nhớ máy. Không thể khôi phục.
          </Text>

          {/* Buttons */}
          <View className="flex-row gap-3">
            <TouchableOpacity
              onPress={onCancel}
              disabled={deleting}
              className="flex-1 py-3 rounded-2xl bg-white/[0.06] items-center"
            >
              <Text className="text-white font-semibold">Hủy</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onConfirm}
              disabled={deleting}
              className="flex-1 py-3 rounded-2xl bg-red-500/90 items-center"
              style={{ opacity: deleting ? 0.6 : 1 }}
            >
              {deleting ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text className="text-white font-bold">Xóa</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ─── AllVideosScreen ──────────────────────────────────────────────────────────
export default function AllVideosScreen() {
  const navigation  = useNavigation<any>();
  const insets      = useSafeAreaInsets();
  const { videos, loading, initialLoading, hasMore, loadVideos, loadMore } = useVideos(20);

  const [deleteTarget, setDeleteTarget] = useState<VideoItem | null>(null);
  const [deleting, setDeleting]         = useState(false);

  useEffect(() => { loadVideos(); }, [loadVideos]);

  // ── Xóa video ───────────────────────────────────────────────────────────
  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await CameraRoll.deletePhotos([deleteTarget.uri]);
      setDeleteTarget(null);
      // Reload danh sách sau khi xóa
      await loadVideos();
    } catch (e: any) {
      setDeleteTarget(null);
      Alert.alert(
        'Không thể xóa',
        e?.message ?? 'Xóa video thất bại. Vui lòng thử lại.',
        [{ text: 'OK' }],
      );
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, loadVideos]);

  const renderItem = useCallback(({ item }: { item: VideoItem }) => (
    <VideoCard
      item={item}
      onDelete={setDeleteTarget}
    />
  ), []);

  return (
    <View className="flex-1 bg-app-bg">
      <StatusBar barStyle="light-content" backgroundColor="#0F0B1E" />

      {/* Header */}
      <View
        className="flex-row items-center justify-between px-4 pb-3 border-b border-app-border"
        style={{ paddingTop: insets.top + 8 }}
      >
        <View className="flex-row items-center gap-3">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="w-10 h-10 rounded-xl bg-white/[0.06] items-center justify-center"
          >
            <ArrowLeft size={20} color="#fff" />
          </TouchableOpacity>
          <View>
            <Text className="text-white text-xl font-bold">Tất cả video</Text>
            {videos.length > 0 && (
              <Text className="text-gray-500 text-xs">{videos.length} video trong máy</Text>
            )}
          </View>
        </View>

        <TouchableOpacity
          onPress={loadVideos}
          disabled={loading}
          className="w-10 h-10 rounded-xl bg-white/[0.06] items-center justify-center"
          style={{ opacity: loading ? 0.5 : 1 }}
        >
          <RefreshCw size={18} color="#9CA3AF" />
        </TouchableOpacity>
      </View>

      {/* List */}
      <FlatList
        data={videos}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        ListEmptyComponent={
          initialLoading ? null : (
            <View className="items-center pt-20">
              <Text className="text-gray-600 font-semibold text-base">Không tìm thấy video</Text>
            </View>
          )
        }
        ListFooterComponent={
          loading && videos.length > 0 ? (
            <View className="items-center py-4">
              <ActivityIndicator color="#7C3AED" />
            </View>
          ) : null
        }
        onEndReached={hasMore ? loadMore : undefined}
        onEndReachedThreshold={0.5}
        contentContainerStyle={{ paddingTop: 12, paddingBottom: insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews
        maxToRenderPerBatch={10}
      />

      {/* Delete Confirm Modal */}
      <DeleteConfirmModal
        visible={deleteTarget !== null}
        item={deleteTarget}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
        deleting={deleting}
      />
    </View>
  );
}
