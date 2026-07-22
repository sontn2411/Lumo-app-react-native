import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BootSplash from 'react-native-bootsplash';

import { useVideos, VideoItem } from './hooks/useVideos';
import HomeHeader from './components/HomeHeader';
import { VideoCard, VideoSectionHeader, VideoEmptyState } from './components/VideoSection';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { videos, loading, initialLoading, hasMore, loadVideos, loadMore } = useVideos();
  const [isGlobalLoading, setIsGlobalLoading] = useState(false);

  const handleRefresh = useCallback(async () => {
    setIsGlobalLoading(true);
    try {
      // Đợi loadVideos xong VÀ đợi ít nhất 2 giây (2000ms)
      await Promise.all([
        loadVideos(),
        new Promise(resolve => setTimeout(() => resolve(undefined), 2000)),
      ]);
    } finally {
      setIsGlobalLoading(false);
    }
  }, [loadVideos]);

  // ── Khởi động: load data ──────────────────────────────────────────────────
  useEffect(() => {
    loadVideos();
  }, [loadVideos]);

  // ── Ẩn splash SAU KHI load xong lần đầu ─────────────────────────────────
  useEffect(() => {
    if (!initialLoading) {
      // Dùng requestAnimationFrame để đảm bảo UI đã render trước khi ẩn splash
      requestAnimationFrame(() => {
        BootSplash.hide({ fade: true });
      });
    }
  }, [initialLoading]);

  // ── Main — FlatList 2 cột dọc ────────────────────────────────────────────
  return (
    <View className="flex-1 bg-app-bg">
      <FlatList<VideoItem>
        data={videos}
        keyExtractor={item => item.id}
        numColumns={2}
        columnWrapperStyle={{ gap: 8, paddingHorizontal: 16 }}
        ListHeaderComponent={
          <View>
            <HomeHeader onRefresh={handleRefresh} />
            <VideoSectionHeader count={videos.length} loading={initialLoading} />
          </View>
        }
        renderItem={({ item }) => <VideoCard item={item} />}
        ListEmptyComponent={
          // Khi đang load lần đầu → không show empty (splash vẫn còn đó)
          initialLoading ? null : <VideoEmptyState />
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
        contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
        showsVerticalScrollIndicator={false}
      />

      {/* Global Loading Overlay */}
      {isGlobalLoading && (
        <View
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'rgba(15,11,30,0.7)',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999,
          }}
        >
          <ActivityIndicator size="large" color="#7C3AED" />
          <Text className="text-white mt-4 font-medium text-base">Đang tải lại...</Text>
        </View>
      )}
    </View>
  );
}
