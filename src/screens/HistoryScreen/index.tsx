/**
 * HistoryScreen — Lịch sử xem video
 * Hiển thị các video đã xem, sắp xếp mới nhất lên đầu.
 * Tap để phát lại từ vị trí đã dừng.
 */
import React, { useCallback, useMemo } from 'react';
import { View, Text, FlatList, TouchableOpacity, Alert, StatusBar } from 'react-native';
import { useNavigation, DrawerActions, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Clock,
  Trash2,
  Play,
  Video,
  Menu,
  CheckCircle2,
} from 'lucide-react-native';
import { useWatchHistory, HistoryItem } from './hooks/useWatchHistory';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatTime(seconds: number): string {
  if (!seconds || isNaN(seconds)) return '0:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins  = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days  = Math.floor(diff / 86_400_000);
  if (mins < 1)   return 'Vừa xem';
  if (mins < 60)  return `${mins} phút trước`;
  if (hours < 24) return `${hours} giờ trước`;
  if (days < 7)   return `${days} ngày trước`;
  return new Date(ts).toLocaleDateString('vi-VN');
}

// ─── HistoryListItem ──────────────────────────────────────────────────────────
const ITEM_HEIGHT = 86;

const HistoryListItem = React.memo(function HistoryListItem({
  item,
  onPress,
  onRemove,
}: {
  item: HistoryItem;
  onPress: (item: HistoryItem) => void;
  onRemove: (uri: string) => void;
}) {
  const progressRatio = item.duration > 0 ? Math.min(item.progress / item.duration, 1) : 0;

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={() => onPress(item)}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        height: ITEM_HEIGHT,
        marginHorizontal: 16,
        marginBottom: 8,
        borderRadius: 14,
        backgroundColor: '#1A1530',
        overflow: 'hidden',
      }}
    >
      {/* Thumbnail placeholder */}
      <View style={{
        width: 110, height: ITEM_HEIGHT,
        backgroundColor: '#2D2449',
        alignItems: 'center', justifyContent: 'center',
      }}>
        <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(124,58,237,0.15)' }} />
        {item.completed
          ? <CheckCircle2 size={28} color="#A78BFA" />
          : <Video size={26} color="#6B4FA0" />
        }
        {/* Progress bar trên thumbnail */}
        {!item.completed && item.progress > 0 && (
          <View style={{
            position: 'absolute', bottom: 0, left: 0, right: 0, height: 3,
            backgroundColor: 'rgba(255,255,255,0.15)',
          }}>
            <View style={{
              width: `${progressRatio * 100}%`,
              height: '100%',
              backgroundColor: '#7C3AED',
            }} />
          </View>
        )}
        {/* Duration badge */}
        {item.duration > 0 && (
          <View style={{
            position: 'absolute', bottom: 6, right: 6,
            backgroundColor: 'rgba(0,0,0,0.7)',
            paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4,
          }}>
            <Text style={{ color: '#fff', fontSize: 11 }}>
              {formatTime(item.duration)}
            </Text>
          </View>
        )}
      </View>

      {/* Info */}
      <View style={{ flex: 1, paddingHorizontal: 12, paddingVertical: 10 }}>
        <Text
          style={{ color: '#fff', fontSize: 13, fontWeight: '600', lineHeight: 18 }}
          numberOfLines={2}
        >
          {item.filename}
        </Text>

        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
          <Clock size={11} color="#6B7280" />
          <Text style={{ color: '#6B7280', fontSize: 11, marginLeft: 4 }}>
            {timeAgo(item.lastWatchedAt)}
          </Text>
          {item.completed && (
            <View style={{
              marginLeft: 8,
              backgroundColor: 'rgba(124,58,237,0.2)',
              paddingHorizontal: 6, paddingVertical: 1, borderRadius: 4,
            }}>
              <Text style={{ color: '#A78BFA', fontSize: 10, fontWeight: '600' }}>
                Đã xem xong
              </Text>
            </View>
          )}
          {!item.completed && item.progress > 0 && (
            <Text style={{ color: '#9CA3AF', fontSize: 11, marginLeft: 8 }}>
              {`Đã xem ${formatTime(item.progress)}`}
            </Text>
          )}
        </View>
      </View>

      {/* Play icon + Remove button */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingRight: 12, gap: 8 }}>
        <View style={{
          width: 34, height: 34, borderRadius: 17,
          backgroundColor: 'rgba(124,58,237,0.2)',
          alignItems: 'center', justifyContent: 'center',
        }}>
          <Play size={16} color="#A78BFA" fill="#A78BFA" />
        </View>

        <TouchableOpacity
          onPress={() => onRemove(item.uri)}
          style={{
            width: 34, height: 34, borderRadius: 17,
            backgroundColor: 'rgba(255,255,255,0.06)',
            alignItems: 'center', justifyContent: 'center',
          }}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Trash2 size={15} color="#6B7280" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
});

// ─── HistoryScreen ────────────────────────────────────────────────────────────
export default function HistoryScreen() {
  const navigation  = useNavigation();
  const insets      = useSafeAreaInsets();
  const { history, loading, fetchHistory, removeFromHistory, clearHistory } = useWatchHistory();

  // Tải lại dữ liệu mỗi khi màn hình này được focus (sau khi đóng video)
  useFocusEffect(
    useCallback(() => {
      fetchHistory();
    }, [fetchHistory])
  );

  const handlePress = useCallback((item: HistoryItem) => {
    (navigation as any).navigate('VideoPlayer', {
      uri:       item.uri,
      title:     item.filename,
      duration:  item.duration,
      startTime: item.completed ? 0 : item.progress, // nếu đã xem xong thì xem lại từ đầu
    });
  }, [navigation]);

  const handleRemove = useCallback((uri: string) => {
    removeFromHistory(uri);
  }, [removeFromHistory]);

  const handleClearAll = useCallback(() => {
    Alert.alert(
      'Xóa lịch sử',
      'Xóa toàn bộ lịch sử xem video?',
      [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Xóa tất cả', style: 'destructive', onPress: clearHistory },
      ],
    );
  }, [clearHistory]);

  const getItemLayout = useCallback(
    (_: any, index: number) => ({
      length: ITEM_HEIGHT + 8,
      offset: (ITEM_HEIGHT + 8) * index,
      index,
    }),
    [],
  );

  const renderItem = useCallback(
    ({ item }: { item: HistoryItem }) => (
      <HistoryListItem
        item={item}
        onPress={handlePress}
        onRemove={handleRemove}
      />
    ),
    [handlePress, handleRemove],
  );

  const EmptyState = useMemo(() => (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 }}>
      <Clock size={56} color="#2D2449" />
      <Text style={{ color: '#4B5563', fontSize: 16, fontWeight: '600', marginTop: 16 }}>
        Chưa có lịch sử
      </Text>
      <Text style={{ color: '#374151', fontSize: 13, marginTop: 6, textAlign: 'center', paddingHorizontal: 32 }}>
        Các video bạn đã xem sẽ xuất hiện ở đây
      </Text>
    </View>
  ), []);

  return (
    <View style={{ flex: 1, backgroundColor: '#0F0B1E' }}>
      <StatusBar barStyle="light-content" backgroundColor="#0F0B1E" />

      {/* Header */}
      <View style={{
        paddingTop: insets.top + 8,
        paddingHorizontal: 16,
        paddingBottom: 12,
        flexDirection: 'row',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: '#2D2449',
      }}>
        {/* Menu button */}
        <TouchableOpacity
          onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
          style={{
            width: 40, height: 40, borderRadius: 12,
            backgroundColor: 'rgba(255,255,255,0.06)',
            alignItems: 'center', justifyContent: 'center',
            marginRight: 12,
          }}
        >
          <Menu size={20} color="#fff" />
        </TouchableOpacity>

        <View style={{ flex: 1 }}>
          <Text style={{ color: '#fff', fontSize: 20, fontWeight: '700' }}>
            Lịch sử xem
          </Text>
          {history.length > 0 && (
            <Text style={{ color: '#6B7280', fontSize: 12, marginTop: 1 }}>
              {history.length} video
            </Text>
          )}
        </View>

        {history.length > 0 && (
          <TouchableOpacity
            onPress={handleClearAll}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: 'rgba(239,68,68,0.12)',
              paddingHorizontal: 12,
              paddingVertical: 7,
              borderRadius: 10,
              gap: 6,
            }}
          >
            <Trash2 size={14} color="#F87171" />
            <Text style={{ color: '#F87171', fontSize: 12, fontWeight: '600' }}>Xóa tất cả</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* List */}
      <FlatList
        data={history}
        keyExtractor={item => item.uri}
        renderItem={renderItem}
        getItemLayout={getItemLayout}
        ListEmptyComponent={loading ? null : EmptyState}
        contentContainerStyle={{
          paddingTop: 12,
          paddingBottom: insets.bottom + 20,
          flexGrow: 1,
        }}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews
        maxToRenderPerBatch={10}
        windowSize={5}
      />
    </View>
  );
}
