/**
 * usePlaylists.ts
 * Hook quản lý tất cả playlist — lưu vào AsyncStorage.
 *
 * Mỗi Playlist chứa danh sách PlaylistItem (video từ CameraRoll).
 * Hỗ trợ: tạo, xóa, thêm/xóa video, sắp xếp lại thứ tự.
 */
import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { VideoItem } from '../../HomeScreen/hooks/useVideos';

const STORAGE_KEY = '@lumo_playlists';

// ─── Types ────────────────────────────────────────────────────────────────────
export interface PlaylistItem extends VideoItem {
  addedAt: number; // timestamp thêm vào playlist
}

export interface Playlist {
  id: string;
  name: string;
  createdAt: number;
  items: PlaylistItem[];
}

// ─── Static helpers ───────────────────────────────────────────────────────────
async function loadPlaylists(): Promise<Playlist[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Playlist[]) : [];
  } catch {
    return [];
  }
}

async function savePlaylists(playlists: Playlist[]): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(playlists));
  } catch { /* ignore */ }
}

function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function usePlaylists() {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const data = await loadPlaylists();
    setPlaylists(data);
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  // ── CRUD ────────────────────────────────────────────────────────────────────

  const createPlaylist = useCallback(async (name: string): Promise<Playlist> => {
    const newPlaylist: Playlist = {
      id: generateId(),
      name: name.trim() || 'Playlist mới',
      createdAt: Date.now(),
      items: [],
    };
    setPlaylists(prev => {
      const updated = [newPlaylist, ...prev];
      savePlaylists(updated);
      return updated;
    });
    return newPlaylist;
  }, []);

  const deletePlaylist = useCallback(async (id: string) => {
    setPlaylists(prev => {
      const updated = prev.filter(p => p.id !== id);
      savePlaylists(updated);
      return updated;
    });
  }, []);

  const renamePlaylist = useCallback(async (id: string, name: string) => {
    setPlaylists(prev => {
      const updated = prev.map(p =>
        p.id === id ? { ...p, name: name.trim() || p.name } : p,
      );
      savePlaylists(updated);
      return updated;
    });
  }, []);

  /** Thêm video vào playlist (bỏ qua nếu đã có) */
  const addToPlaylist = useCallback(async (playlistId: string, video: VideoItem) => {
    setPlaylists(prev => {
      const updated = prev.map(p => {
        if (p.id !== playlistId) return p;
        if (p.items.some(i => i.id === video.id)) return p; // đã có → bỏ qua
        return {
          ...p,
          items: [...p.items, { ...video, addedAt: Date.now() }],
        };
      });
      savePlaylists(updated);
      return updated;
    });
  }, []);

  /** Xóa video khỏi playlist */
  const removeFromPlaylist = useCallback(async (playlistId: string, videoId: string) => {
    setPlaylists(prev => {
      const updated = prev.map(p =>
        p.id === playlistId
          ? { ...p, items: p.items.filter(i => i.id !== videoId) }
          : p,
      );
      savePlaylists(updated);
      return updated;
    });
  }, []);

  /** Cập nhật thứ tự toàn bộ items sau khi drag */
  const reorderItems = useCallback(async (playlistId: string, newItems: PlaylistItem[]) => {
    setPlaylists(prev => {
      const updated = prev.map(p =>
        p.id === playlistId ? { ...p, items: newItems } : p,
      );
      savePlaylists(updated);
      return updated;
    });
  }, []);

  /** Tìm tất cả playlist chứa videoId */
  const getPlaylistsContaining = useCallback((videoId: string): Playlist[] => {
    return playlists.filter(p => p.items.some(i => i.id === videoId));
  }, [playlists]);

  return {
    playlists,
    loading,
    refresh,
    createPlaylist,
    deletePlaylist,
    renamePlaylist,
    addToPlaylist,
    removeFromPlaylist,
    reorderItems,
    getPlaylistsContaining,
  };
}
