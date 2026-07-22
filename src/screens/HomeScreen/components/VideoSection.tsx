import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  Dimensions,
  Modal,
  ScrollView,
  Alert,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Play, Video, ListMusic, Plus, X, Check, Trash2 } from 'lucide-react-native';
import { VideoItem } from '../hooks/useVideos';
import { RootStackParamList } from '../../../navigation/types';
import { usePlaylists } from '../../PlaylistScreen/hooks/usePlaylists';

const SCREEN_WIDTH = Dimensions.get('window').width;
const CARD_WIDTH = (SCREEN_WIDTH - 16 * 2 - 8) / 2; // 2 cột, padding 16 hai bên, gap 8

// ─── Format duration ──────────────────────────────────────────────────────────
function formatDuration(seconds: number): string {
  if (!seconds) return '';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

// ─── AddToPlaylistModal ───────────────────────────────────────────────────────
function AddToPlaylistModal({
  visible,
  item,
  onClose,
}: {
  visible: boolean;
  item: VideoItem | null;
  onClose: () => void;
}) {
  const { playlists, refresh, createPlaylist, addToPlaylist, getPlaylistsContaining } = usePlaylists();
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  // Reload mỗi khi modal mở → đảm bảo có playlist vừa tạo từ màn hình khác
  useEffect(() => {
    if (visible) {
      refresh();
      setNewName(''); // reset input
    }
  }, [visible, refresh]);

  const containingIds = item ? getPlaylistsContaining(item.id).map(p => p.id) : [];

  const handleAdd = useCallback(async (playlistId: string) => {
    if (!item) return;
    await addToPlaylist(playlistId, item);
    onClose();
  }, [item, addToPlaylist, onClose]);

  const handleCreate = useCallback(async () => {
    if (!item || creating) return;
    setCreating(true);
    const newP = await createPlaylist(newName || 'Playlist mới');
    await addToPlaylist(newP.id, item);
    setNewName('');
    setCreating(false);
    onClose();
  }, [item, newName, creating, createPlaylist, addToPlaylist, onClose]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <TouchableWithoutFeedback onPress={() => { onClose(); Keyboard.dismiss(); }}>
          <View className="flex-1 justify-end bg-black/60">
            <TouchableWithoutFeedback onPress={() => {}}>
              <View className="bg-app-surface rounded-t-2xl p-5" style={{ maxHeight: '75%' }}>
                {/* Header */}
                <View className="flex-row justify-between items-center mb-4">
                  <Text className="text-white text-base font-bold">Thêm vào playlist</Text>
                  <TouchableOpacity onPress={onClose} className="p-1 bg-white/10 rounded-xl">
                    <X size={18} color="#fff" />
                  </TouchableOpacity>
                </View>

                {/* Tạo playlist mới inline */}
                <View className="flex-row items-center gap-2 mb-4">
                  <TextInput
                    value={newName}
                    onChangeText={setNewName}
                    placeholder="Tạo playlist mới..."
                    placeholderTextColor="#6B7280"
                    returnKeyType="done"
                    onSubmitEditing={handleCreate}
                    className="flex-1 bg-app-bg border border-app-border rounded-xl px-3 py-2 text-white text-sm"
                  />
                  <TouchableOpacity
                    onPress={handleCreate}
                    className="w-10 h-10 bg-app-accent/20 rounded-xl items-center justify-center"
                  >
                    <Plus size={18} color="#A78BFA" />
                  </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false}>
                  {playlists.length === 0 ? (
                    <Text className="text-gray-600 text-center py-4 text-sm">
                      Chưa có playlist nào
                    </Text>
                  ) : (
                    playlists.map(p => {
                      const alreadyIn = containingIds.includes(p.id);
                      return (
                        <TouchableOpacity
                          key={p.id}
                          onPress={() => !alreadyIn && handleAdd(p.id)}
                          activeOpacity={alreadyIn ? 1 : 0.7}
                          className="flex-row items-center py-3 border-b border-app-border"
                        >
                          <View className="w-9 h-9 rounded-lg bg-app-accent/20 items-center justify-center mr-3">
                            <ListMusic size={18} color="#A78BFA" />
                          </View>
                          <Text className="flex-1 text-white text-sm font-medium">{p.name}</Text>
                          <Text className="text-gray-500 text-xs mr-2">{p.items.length} video</Text>
                          {alreadyIn && <Check size={16} color="#10B981" />}
                        </TouchableOpacity>
                      );
                    })
                  )}
                </ScrollView>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ─── VideoCard ────────────────────────────────────────────────────────────────
const THUMB_SIZE = 80;

interface VideoCardProps {
  item: VideoItem;
  onPress?: (item: VideoItem) => void;
  onDelete?: (item: VideoItem) => void;
}

type NavProp = NativeStackNavigationProp<RootStackParamList, 'Main'>;

export function VideoCard({ item, onPress, onDelete }: VideoCardProps) {
  const navigation = useNavigation<NavProp>();
  const [modalItem, setModalItem] = useState<VideoItem | null>(null);

  const handlePress = useCallback(() => {
    if (onPress) {
      onPress(item);
    } else {
      navigation.navigate('VideoPlayer', {
        uri: item.uri,
        title: item.filename,
        duration: item.duration,
      });
    }
  }, [item, onPress, navigation]);

  const handleLongPress = useCallback(() => setModalItem(item), [item]);

  return (
    <>
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={handlePress}
        onLongPress={handleLongPress}
        delayLongPress={400}
        className="flex-row items-center mx-4 mb-2 p-2 rounded-2xl bg-app-surface"
      >
        {/* Thumbnail bên trái */}
        <View
          style={{ width: THUMB_SIZE, height: THUMB_SIZE, borderRadius: 12, overflow: 'hidden' }}
          className="relative"
        >
          <Image
            source={{ uri: item.uri }}
            style={{ width: THUMB_SIZE, height: THUMB_SIZE }}
            resizeMode="cover"
          />
          {/* Play overlay */}
          <View
            className="absolute inset-0 items-center justify-center"
            style={{ backgroundColor: 'rgba(0,0,0,0.25)' }}
          >
            <View className="w-8 h-8 rounded-full bg-app-accent/80 items-center justify-center">
              <Play size={14} color="#fff" fill="#fff" />
            </View>
          </View>
          {/* Duration badge */}
          {item.duration > 0 && (
            <View className="absolute bottom-1 right-1 bg-black/70 rounded px-1 py-0.5">
              <Text style={{ color: '#fff', fontSize: 9, fontWeight: '600' }}>
                {formatDuration(item.duration)}
              </Text>
            </View>
          )}
        </View>

        {/* Thông tin bên phải */}
        <View className="flex-1 px-3">
          <Text className="text-white text-sm font-semibold leading-5" numberOfLines={2}>
            {item.filename}
          </Text>
          {item.duration > 0 && (
            <Text className="text-gray-500 text-xs mt-1">
              {Math.floor(item.duration / 60)} phút {Math.floor(item.duration % 60)} giây
            </Text>
          )}
        </View>

        {/* Actions bên phải */}
        <View className="flex-row items-center gap-1 mr-1">
          {/* Xóa video — chỉ hiện khi có onDelete prop */}
          {onDelete && (
            <TouchableOpacity
              onPress={() => onDelete(item)}
              hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
              className="w-9 h-9 rounded-xl bg-red-500/10 items-center justify-center"
            >
              <Trash2 size={15} color="#EF4444" />
            </TouchableOpacity>
          )}
          {/* Thêm vào playlist */}
          <TouchableOpacity
            onPress={() => setModalItem(item)}
            hitSlop={{ top: 12, bottom: 12, left: 8, right: 12 }}
            className="w-9 h-9 rounded-xl bg-app-accent/10 items-center justify-center"
          >
            <ListMusic size={16} color="#A78BFA" />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>

      <AddToPlaylistModal
        visible={modalItem !== null}
        item={modalItem}
        onClose={() => setModalItem(null)}
      />
    </>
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
