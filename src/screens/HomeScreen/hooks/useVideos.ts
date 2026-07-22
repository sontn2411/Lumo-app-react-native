import { useState, useCallback } from 'react';
import { CameraRoll, PhotoIdentifier } from '@react-native-camera-roll/camera-roll';

export interface VideoItem {
  id: string;
  uri: string;
  filename: string;
  duration: number; // seconds
  timestamp: number;
}

interface UseVideosResult {
  videos: VideoItem[];
  loading: boolean;
  initialLoading: boolean; // true khi đang load lần đầu tiên
  hasMore: boolean;
  loadVideos: () => Promise<void>;
  loadMore: () => Promise<void>;
}

const PAGE_SIZE    = 20; // load more (AllVideosScreen)
const INITIAL_SIZE = 5;  // HomeScreen chỉ cần 5 → nhanh hơn nhiều

export function useVideos(initialSize = INITIAL_SIZE): UseVideosResult {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [endCursor, setEndCursor] = useState<string | undefined>();
  const [hasMore, setHasMore] = useState(true);

  const parseVideos = useCallback((edges: PhotoIdentifier[]): VideoItem[] =>
    edges.map(edge => ({
      id: edge.node.id ?? edge.node.image.uri,
      uri: edge.node.image.uri,
      filename: edge.node.image.filename ?? 'Video',
      duration: edge.node.image.playableDuration ?? 0,
      timestamp: edge.node.timestamp,
    })), []);

  const loadVideos = useCallback(async () => {
    setLoading(true);
    setEndCursor(undefined);
    try {
      const result = await CameraRoll.getPhotos({
        first: initialSize,
        assetType: 'Videos',
        include: ['filename', 'playableDuration'],
      });
      setVideos(parseVideos(result.edges));
      setEndCursor(result.page_info.end_cursor);
      setHasMore(result.page_info.has_next_page);
    } catch {
      // Quyền chưa được cấp hoặc không có video
      setVideos([]);
    } finally {
      setLoading(false);
      setInitialLoading(false); // Load đầu tiên hoàn tất
    }
  }, [initialSize, parseVideos]);

  const loadMore = useCallback(async () => {
    if (!hasMore || loading || !endCursor) return;
    setLoading(true);
    try {
      const result = await CameraRoll.getPhotos({
        first: PAGE_SIZE,
        after: endCursor,
        assetType: 'Videos',
        include: ['filename', 'playableDuration'],
      });
      setVideos(prev => [...prev, ...parseVideos(result.edges)]);
      setEndCursor(result.page_info.end_cursor);
      setHasMore(result.page_info.has_next_page);
    } finally {
      setLoading(false);
    }
  }, [hasMore, loading, endCursor]);

  return { videos, loading, initialLoading, hasMore, loadVideos, loadMore };
}

