import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  StatusBar,
  useWindowDimensions,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Orientation from 'react-native-orientation-locker';
import { RootStackParamList } from '../../navigation/types';
import { useVideos, VideoItem } from '../HomeScreen/hooks/useVideos';
import { addVideoToHistory } from '../HistoryScreen/hooks/useWatchHistory';
import { PlaylistItem } from '../PlaylistScreen/hooks/usePlaylists';
import PlayerView from './components/PlayerView';
import VideoListItem from './components/VideoListItem';

type VideoPlayerRouteProp = RouteProp<RootStackParamList, 'VideoPlayer'>;

// Chiều cao mỗi item trong FlatList (cố định → getItemLayout nhanh hơn)
const ITEM_HEIGHT = 82; // paddingVertical 10*2 + thumb 62
const TABLET_BREAKPOINT = 600;

export default function VideoPlayerScreen() {
  const navigation = useNavigation();
  const route = useRoute<VideoPlayerRouteProp>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const listRef = useRef<FlatList<VideoItem>>(null);

  // ── Playlist mode: dùng playlist[] từ params hoặc fallback CameraRoll ────
  const playlistParam = route.params.playlist as PlaylistItem[] | undefined;
  const isPlaylistMode = Array.isArray(playlistParam) && playlistParam.length > 0;

  // startIndex trong playlist (chỉ áp dụng khi playlist mode)
  const initialIndex = route.params.startIndex ?? 0;

  const [currentVideo, setCurrentVideo] = useState<VideoItem>(() => {
    if (isPlaylistMode) {
      const v = playlistParam[initialIndex];
      return { id: v.id, uri: v.uri, filename: v.filename, duration: v.duration, timestamp: v.timestamp ?? 0 };
    }
    return { id: route.params.uri, uri: route.params.uri, filename: route.params.title, duration: route.params.duration ?? 0, timestamp: 0 };
  });

  const currentProgressRef = useRef(route.params.startTime ?? 0);
  const currentVideoRef    = useRef(currentVideo);

  // CameraRoll videos — chỉ load khi KHÔNG phải playlist mode
  const { videos: cameraRollVideos, loadVideos } = useVideos();
  useEffect(() => {
    if (!isPlaylistMode) loadVideos();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Nguồn video để hiển thị playlist bên cạnh player
  const videoList: VideoItem[] = useMemo(() => {
    if (isPlaylistMode) return playlistParam as VideoItem[];
    return cameraRollVideos;
  }, [isPlaylistMode, playlistParam, cameraRollVideos]);

  // ── Watch history ─────────────────────────────────────────────────────────
  // Giữ currentVideoRef đồng bộ để dùng trong cleanup
  useEffect(() => { currentVideoRef.current = currentVideo; }, [currentVideo]);

  // Lưu lịch sử khi currentVideo thay đổi (bắt đầu xem video mới)
  useEffect(() => {
    currentProgressRef.current = 0; // reset progress khi đổi video
    addVideoToHistory({
      uri:       currentVideo.uri,
      filename:  currentVideo.filename,
      duration:  currentVideo.duration,
      progress:  0,
      completed: false,
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentVideo.uri]);

  // Lưu progress khi thoát screen (unmount)
  useEffect(() => {
    return () => {
      const v = currentVideoRef.current;
      const t = currentProgressRef.current;
      if (t > 0) {
        addVideoToHistory({
          uri:       v.uri,
          filename:  v.filename,
          duration:  v.duration,
          progress:  t,
          completed: false,
        });
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Callback nhận progress từ PlayerView (500ms/lần)
  const handleTimeUpdate = useCallback((time: number) => {
    currentProgressRef.current = time;
  }, []);

  // ── Fullscreen state ──────────────────────────────────────────────────────
  const [isFullscreen, setIsFullscreen] = useState(false);

  const handleToggleFullscreen = useCallback(() => {
    setIsFullscreen(prev => {
      const next = !prev;
      if (next) {
        // Vào fullscreen: mở khóa hướng, user tự xoay tùy ý
        Orientation.unlockAllOrientations();
        StatusBar.setHidden(true, 'fade');
      } else {
        // Thoát fullscreen: unlock + hiện lại status bar
        Orientation.unlockAllOrientations();
        StatusBar.setHidden(false, 'fade');
      }
      return next;
    });
  }, []);

  // ── Layout ─────────────────────────────────────────────────────────────────
  const isWide = width > height && width >= TABLET_BREAKPOINT;
  const playerWidth = isWide ? Math.round(width * 0.58) : width;

  // ── Index video đang phát trong danh sách ─────────────────────────────────
  const currentIndex = useMemo(
    () => videoList.findIndex(v => v.uri === currentVideo.uri),
    [videoList, currentVideo.uri],
  );

  // Auto-scroll đến video đang phát khi danh sách load xong
  useEffect(() => {
    if (currentIndex >= 0 && videoList.length > 0) {
      const t = setTimeout(() => {
        listRef.current?.scrollToIndex({
          index: currentIndex,
          animated: true,
          viewPosition: 0.3,
        });
      }, 400);
      return () => clearTimeout(t);
    }
  }, [currentIndex, videoList.length]);

  // ── Auto-play video tiếp theo + đánh dấu completed ────────────────────────
  const handleVideoEnd = useCallback(() => {
    // Đánh dấu video hiện tại là đã xem xong
    addVideoToHistory({
      uri:       currentVideo.uri,
      filename:  currentVideo.filename,
      duration:  currentVideo.duration,
      progress:  currentVideo.duration, // = đã xem hết
      completed: true,
    });
    // Chuyển sang video tiếp theo nếu có
    if (currentIndex >= 0 && currentIndex < videoList.length - 1) {
      setCurrentVideo(videoList[currentIndex + 1]);
    }
  }, [currentIndex, videoList, currentVideo]);

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleSelectVideo = useCallback((item: VideoItem) => {
    setCurrentVideo(item);
  }, []);

  const handleBack = useCallback(() => navigation.goBack(), [navigation]);

  // ── getItemLayout: bỏ qua measure, tăng performance FlatList ─────────────
  const getItemLayout = useCallback(
    (_: ArrayLike<VideoItem> | null | undefined, index: number) => ({
      length: ITEM_HEIGHT,
      offset: ITEM_HEIGHT * index,
      index,
    }),
    [],
  );

  // ── renderItem (memo-ized) ─────────────────────────────────────────────────
  const renderItem = useCallback(
    ({ item }: { item: VideoItem }) => (
      <VideoListItem
        item={item}
        isActive={item.uri === currentVideo.uri}
        onPress={handleSelectVideo}
      />
    ),
    [currentVideo.uri, handleSelectVideo],
  );

  // ── Playlist header ────────────────────────────────────────────────────────
  const ListHeader = useMemo(
    () => (
      <View style={{
        paddingHorizontal: 16, paddingVertical: 10,
        borderBottomWidth: 1, borderBottomColor: '#2D2449',
        marginBottom: 4,
      }}>
        <Text style={{ color: '#6B7280', fontSize: 11, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase' }}>
          Danh sách phát
        </Text>
        <Text style={{ color: '#fff', fontSize: 13, marginTop: 2 }}>
          {videoList.length} video
          {currentIndex >= 0 && ` · Đang phát ${currentIndex + 1}`}
        </Text>
      </View>
    ),
    [videoList.length, currentIndex],
  );

  // ── Video info block (memo-ized) ────────────────────────────────────────────
  const VideoInfo = useMemo(() => (
    <View style={{
      paddingHorizontal: 16, paddingVertical: 12,
      backgroundColor: '#0F0B1E',
      borderBottomWidth: 1, borderBottomColor: '#2D2449',
    }}>
      <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700', lineHeight: 22 }} numberOfLines={2}>
        {currentVideo.filename}
      </Text>
      {currentVideo.duration > 0 && (
        <Text style={{ color: '#6B7280', fontSize: 12, marginTop: 4 }}>
          {Math.floor(currentVideo.duration / 60)} phút
          {currentIndex >= 0 && videoList.length > 0 && (
            ` · ${currentIndex + 1} / ${videoList.length}`
          )}
        </Text>
      )}
    </View>
  ), [currentVideo.filename, currentVideo.duration, currentIndex, videoList.length]);

  // ══ Fullscreen overlay ════════════════════════════════════════════════════
  if (isFullscreen) {
    return (
      <View style={{
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: '#000', zIndex: 999,
      }}>
        <PlayerView
            uri={currentVideo.uri}
            title={currentVideo.filename}
            playerWidth={width}
            isFullscreen={true}
            onBack={handleToggleFullscreen}
            onVideoEnd={handleVideoEnd}
            onToggleFullscreen={handleToggleFullscreen}
            onTimeUpdate={handleTimeUpdate}
          />
      </View>
    );
  }

  // ══ Portrait layout ════════════════════════════════════════════════════════
  if (!isWide) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0F0B1E' }}>
        <StatusBar backgroundColor="#000" barStyle="light-content" />

        {/* Video player dính trên cùng */}
        <View style={{ paddingTop: insets.top, backgroundColor: '#000' }}>
          <PlayerView
            uri={currentVideo.uri}
            title={currentVideo.filename}
            playerWidth={playerWidth}
            isFullscreen={false}
            startTime={route.params.startTime}
            onBack={handleBack}
            onVideoEnd={handleVideoEnd}
            onToggleFullscreen={handleToggleFullscreen}
            onTimeUpdate={handleTimeUpdate}
          />
        </View>

        {/* Playlist */}
        <FlatList
          ref={listRef}
          data={videoList}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          getItemLayout={getItemLayout}
          ListHeaderComponent={
            <>
              {VideoInfo}
              {ListHeader}
            </>
          }
          contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews
          maxToRenderPerBatch={10}
          windowSize={5}
          onScrollToIndexFailed={info => {
            // Scroll to gần đó rồi retry
            listRef.current?.scrollToOffset({ offset: info.averageItemLength * info.index });
          }}
        />
      </View>
    );
  }

  // ══ Tablet / Landscape layout ══════════════════════════════════════════════
  const listWidth = width - playerWidth;

  return (
    <View style={{ flex: 1, backgroundColor: '#0F0B1E', flexDirection: 'row' }}>
      <StatusBar backgroundColor="#000" barStyle="light-content" />

      {/* Cột trái: Player */}
      <View style={{ width: playerWidth, backgroundColor: '#000', paddingTop: insets.top }}>
        <PlayerView
          uri={currentVideo.uri}
          title={currentVideo.filename}
          playerWidth={playerWidth}
          isFullscreen={false}
          startTime={route.params.startTime}
          onBack={() => navigation.goBack()}
          onVideoEnd={handleVideoEnd}
          onToggleFullscreen={handleToggleFullscreen}
          onTimeUpdate={handleTimeUpdate}
        />
        {VideoInfo}
      </View>

      {/* Cột phải: Playlist */}
      <View style={{
        width: listWidth,
        paddingTop: insets.top,
        borderLeftWidth: 1,
        borderLeftColor: '#2D2449',
      }}>
        <FlatList
          ref={listRef}
          data={videoList}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          getItemLayout={getItemLayout}
          ListHeaderComponent={ListHeader}
          contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews
          maxToRenderPerBatch={10}
          windowSize={5}
          onScrollToIndexFailed={info => {
            listRef.current?.scrollToOffset({ offset: info.averageItemLength * info.index });
          }}
        />
      </View>
    </View>
  );
}
