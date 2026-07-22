import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useNavigation, DrawerActions, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BootSplash from 'react-native-bootsplash';
import {
  Menu,
  RefreshCw,
  Clock,
  ListMusic,
  ChevronRight,
  Play,
  Film,
  Plus,
} from 'lucide-react-native';

import { useVideos, VideoItem } from './hooks/useVideos';
import { useWatchHistory, HistoryItem } from '../HistoryScreen/hooks/useWatchHistory';
import { usePlaylists, Playlist } from '../PlaylistScreen/hooks/usePlaylists';
import { VideoCard } from './components/VideoSection';
import { RootStackParamList } from '../../navigation/types';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

// ─── Section 1: Video đang xem gần nhất ──────────────────────────────────────
function RecentlyWatchedSection({ item }: { item: HistoryItem }) {
  const navigation = useNavigation<NavProp>();
  const progress = item.progress / item.duration;

  return (
    <View className="px-4 mb-6">
      <Text className="text-app-accent text-xs font-semibold tracking-widest uppercase mb-3">
        Tiếp tục xem
      </Text>
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() =>
          navigation.navigate('VideoPlayer', {
            uri: item.uri,
            title: item.filename,
            duration: item.duration,
            startTime: item.progress,
          })
        }
        className="flex-row items-center bg-app-surface rounded-2xl p-3"
      >
        {/* Thumbnail */}
        <View style={{ width: 100, height: 68, borderRadius: 10, overflow: 'hidden' }}>
          <Image source={{ uri: item.uri }} style={{ width: 100, height: 68 }} resizeMode="cover" />
          <View className="absolute inset-0 items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.25)' }}>
            <View className="w-9 h-9 rounded-full bg-app-accent/90 items-center justify-center">
              <Play size={16} color="#fff" fill="#fff" />
            </View>
          </View>
          {/* Progress bar */}
          <View className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
            <View
              className="h-full bg-app-accent"
              style={{ width: `${Math.min(progress * 100, 100)}%` }}
            />
          </View>
        </View>

        {/* Info */}
        <View className="flex-1 px-3">
          <Text className="text-white text-sm font-semibold leading-5" numberOfLines={2}>
            {item.filename}
          </Text>
          <Text className="text-gray-500 text-xs mt-1.5">
            Đã xem đến {formatTime(item.progress)}
            {item.duration > 0 && ` / ${formatTime(item.duration)}`}
          </Text>
        </View>

        <ChevronRight size={18} color="#6B7280" />
      </TouchableOpacity>
    </View>
  );
}

// ─── Section 2: Playlist ─────────────────────────────────────────────────────
function PlaylistsSection({ playlists }: { playlists: Playlist[] }) {
  const navigation = useNavigation<NavProp>();

  if (playlists.length === 0) {
    return (
      <View className="px-4 mb-6">
        <View className="flex-row items-center justify-between mb-3">
          <Text className="text-app-accent text-xs font-semibold tracking-widest uppercase">
            Playlist
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => (navigation as any).navigate('Playlist')}
          className="flex-row items-center justify-center bg-app-surface rounded-2xl py-5 gap-2"
        >
          <Plus size={18} color="#A78BFA" />
          <Text className="text-app-accent text-sm font-medium">Tạo playlist đầu tiên</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View className="mb-6">
      <View className="flex-row items-center justify-between px-4 mb-3">
        <Text className="text-app-accent text-xs font-semibold tracking-widest uppercase">
          Playlist
        </Text>
        <TouchableOpacity
          onPress={() => (navigation as any).navigate('Playlist')}
          className="flex-row items-center gap-1"
        >
          <Text className="text-gray-500 text-xs">Xem tất cả</Text>
          <ChevronRight size={13} color="#6B7280" />
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
      >
        {playlists.map(p => (
          <TouchableOpacity
            key={p.id}
            onPress={() => navigation.navigate('PlaylistDetail', { playlistId: p.id })}
            activeOpacity={0.8}
            className="bg-app-surface rounded-2xl p-4"
            style={{ width: 148 }}
          >
            <View className="w-12 h-12 rounded-xl bg-app-accent/20 items-center justify-center mb-3">
              <ListMusic size={22} color="#A78BFA" />
              {p.items.length > 0 && (
                <View className="absolute -bottom-1 -right-1 bg-app-accent rounded-full w-5 h-5 items-center justify-center">
                  <Text style={{ color: '#fff', fontSize: 9, fontWeight: '700' }}>
                    {p.items.length > 99 ? '99+' : p.items.length}
                  </Text>
                </View>
              )}
            </View>
            <Text className="text-white text-sm font-bold" numberOfLines={1}>{p.name}</Text>
            <Text className="text-gray-500 text-xs mt-1">
              {p.items.length === 0 ? 'Trống' : `${p.items.length} video`}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

// ─── Section 3: 5 Video mới nhất ────────────────────────────────────────────
function RecentVideosSection({ videos, loading }: { videos: VideoItem[]; loading: boolean }) {
  const navigation = useNavigation<NavProp>();
  const recent = useMemo(() => videos.slice(0, 5), [videos]);

  return (
    <View className="mb-4">
      <View className="flex-row items-center justify-between px-4 mb-3">
        <View>
          <Text className="text-app-accent text-xs font-semibold tracking-widest uppercase">
            Video mới nhất
          </Text>
          <Text className="text-white text-xl font-bold mt-0.5">Thư viện</Text>
        </View>
        <TouchableOpacity
          onPress={() => navigation.navigate('AllVideos')}
          className="flex-row items-center gap-1 bg-app-surface px-3 py-2 rounded-xl"
        >
          <Film size={14} color="#A78BFA" />
          <Text className="text-app-accent text-xs font-semibold">Xem thêm</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View className="items-center py-8">
          <ActivityIndicator color="#7C3AED" />
        </View>
      ) : recent.length === 0 ? (
        <View className="items-center py-8 px-4">
          <Film size={40} color="#2D2449" />
          <Text className="text-gray-600 text-sm mt-3 text-center">
            Không tìm thấy video trong máy
          </Text>
        </View>
      ) : (
        recent.map(item => <VideoCard key={item.id} item={item} />)
      )}
    </View>
  );
}

// ─── HomeScreen ───────────────────────────────────────────────────────────────
export default function HomeScreen() {
  const navigation  = useNavigation<NavProp>();
  const insets      = useSafeAreaInsets();
  // HomeScreen chỉ cần 5 video → pass initialSize=5 (default)
  const { videos, loading: videosLoading, initialLoading: videosInitLoading, loadVideos } = useVideos();
  const { history, loading: historyLoading, fetchHistory } = useWatchHistory();
  const { playlists, refresh: refreshPlaylists } = usePlaylists();

  const [isRefreshing, setIsRefreshing] = useState(false);

  // ── Load data ────────────────────────────────────────────────────────────
  useEffect(() => {
    // Load song song: AsyncStorage rất nhanh (~20ms), CameraRoll chậm hơn
    fetchHistory();
    refreshPlaylists();
    loadVideos(); // load ngầm, Section 3 tự hiện spinner
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    requestAnimationFrame(() => BootSplash.hide({ fade: true }));
  }, []);

  // Refresh khi quay lại HomeScreen
  // Dùng setTimeout 350ms:
  //   1. Đợi animation transition hoàn tất (~300ms)
  //   2. Đảm bảo VideoPlayerScreen cleanup đã ghi xong AsyncStorage
  //   InteractionManager đã deprecated trong RN 0.86 Bridgeless
  useFocusEffect(useCallback(() => {
    const timer = setTimeout(() => {
      fetchHistory();
      refreshPlaylists();
    }, 350);
    return () => clearTimeout(timer);
  }, [fetchHistory, refreshPlaylists]));

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await Promise.all([
      loadVideos(),
      fetchHistory(),
      refreshPlaylists(),
      new Promise(resolve => setTimeout(() => resolve(undefined), 2000)),
    ]);
    setIsRefreshing(false);
  }, [loadVideos, fetchHistory, refreshPlaylists]);

  // Video đang xem gần nhất
  const recentlyWatched = useMemo(() => {
    const item = history.find(h => h.progress > 0 && !h.completed);
    return item ?? null;
  }, [history]);

  return (
    <View className="flex-1 bg-app-bg">
      <StatusBar barStyle="light-content" backgroundColor="#0F0B1E" />

      {/* Header */}
      <View
        className="flex-row items-center justify-between px-4 pb-3"
        style={{ paddingTop: insets.top + 8 }}
      >
        <View className="flex-row items-center gap-3">
          <TouchableOpacity
            onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
            className="w-10 h-10 rounded-xl bg-app-surface items-center justify-center border border-app-border"
          >
            <Menu size={20} color="#7C3AED" />
          </TouchableOpacity>
          <Text className="text-white text-lg font-bold">LumoApp</Text>
        </View>

        <TouchableOpacity
          onPress={handleRefresh}
          disabled={isRefreshing}
          className="w-10 h-10 rounded-full bg-app-surface items-center justify-center border border-app-border"
          style={{ opacity: isRefreshing ? 0.5 : 1 }}
        >
          <RefreshCw size={18} color="#9CA3AF" />
        </TouchableOpacity>
      </View>

      {/* Scrollable content */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: 16, paddingBottom: insets.bottom + 24 }}
      >
        {/* Section 1: Tiếp tục xem */}
        {recentlyWatched && <RecentlyWatchedSection item={recentlyWatched} />}

        {/* Section 2: Playlist */}
        <PlaylistsSection playlists={playlists} />

        {/* Section 3: 5 video mới nhất */}
        <RecentVideosSection videos={videos} loading={videosInitLoading} />
      </ScrollView>

      {/* Global Loading Overlay (refresh) */}
      {isRefreshing && (
        <View
          className="absolute inset-0 items-center justify-center"
          style={{ backgroundColor: 'rgba(15,11,30,0.7)', zIndex: 999 }}
        >
          <ActivityIndicator size="large" color="#7C3AED" />
          <Text className="text-white mt-4 font-medium text-base">Đang tải lại...</Text>
        </View>
      )}
    </View>
  );
}
