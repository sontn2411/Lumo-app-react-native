/**
 * useWatchHistory.ts
 * Hook quản lý lịch sử xem video — lưu vào AsyncStorage.
 *
 * - Tối đa MAX_HISTORY items (FIFO: xóa cũ nhất khi đầy)
 * - Sắp xếp theo lastWatchedAt mới nhất lên đầu
 * - Lưu progress (giây) để có thể resume sau này
 */
import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@lumo_watch_history';
const MAX_HISTORY = 50;

export interface HistoryItem {
  uri: string;
  filename: string;
  duration: number;       // tổng thời lượng (giây)
  progress: number;       // vị trí đang xem (giây)
  lastWatchedAt: number;  // timestamp ms
  completed: boolean;     // đã xem hết chưa
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
export async function loadHistory(): Promise<HistoryItem[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as HistoryItem[]) : [];
  } catch {
    return [];
  }
}

export async function saveHistory(items: HistoryItem[]): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch { /* ignore */ }
}

/**
 * Hàm tĩnh để lưu lịch sử (không dính tới React state).
 * Rất an toàn để gọi khi component đang unmount.
 */
export async function addVideoToHistory(item: Omit<HistoryItem, 'lastWatchedAt'>) {
  const current = await loadHistory();
  const filtered = current.filter(h => h.uri !== item.uri);
  const updated: HistoryItem[] = [
    { ...item, lastWatchedAt: Date.now() },
    ...filtered,
  ].slice(0, MAX_HISTORY);
  await saveHistory(updated);
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useWatchHistory() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchHistory = useCallback(async () => {
    const data = await loadHistory();
    setHistory(data);
    setLoading(false);
  }, []);

  // Load khi mount
  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  /**
   * Xóa một video khỏi lịch sử.
   */
  const removeFromHistory = useCallback(async (uri: string) => {
    setHistory(prev => {
      const updated = prev.filter(h => h.uri !== uri);
      saveHistory(updated);
      return updated;
    });
  }, []);

  /**
   * Xóa toàn bộ lịch sử.
   */
  const clearHistory = useCallback(async () => {
    setHistory([]);
    await AsyncStorage.removeItem(STORAGE_KEY);
  }, []);

  return { history, loading, fetchHistory, removeFromHistory, clearHistory };
}
