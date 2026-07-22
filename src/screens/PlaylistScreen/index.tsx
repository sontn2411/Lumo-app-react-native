/**
 * PlaylistScreen — Danh sách tất cả playlist
 * - Tạo playlist mới (nhập tên)
 * - Xóa playlist
 * - Tap để vào PlaylistDetailScreen
 */
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Alert,
  TextInput,
  Modal,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import { useNavigation, DrawerActions, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ListMusic, Menu, Plus, ChevronRight, Trash2, Film, ArrowLeft } from 'lucide-react-native';
import { usePlaylists, Playlist } from './hooks/usePlaylists';

// ─── PlaylistCard ─────────────────────────────────────────────────────────────
const PlaylistCard = React.memo(function PlaylistCard({
  item,
  onPress,
  onDelete,
}: {
  item: Playlist;
  onPress: (id: string) => void;
  onDelete: (id: string, name: string) => void;
}) {
  return (
    <TouchableOpacity
      onPress={() => onPress(item.id)}
      activeOpacity={0.75}
      className="flex-row items-center mx-4 mb-3 p-4 rounded-2xl bg-app-surface"
    >
      {/* Icon */}
      <View className="w-14 h-14 rounded-xl bg-app-accent/20 items-center justify-center mr-4">
        <ListMusic size={26} color="#A78BFA" />
        {item.items.length > 0 && (
          <View className="absolute -bottom-1 -right-1 bg-app-accent rounded-full w-5 h-5 items-center justify-center">
            <Text style={{ color: '#fff', fontSize: 9, fontWeight: '700' }}>
              {item.items.length > 99 ? '99+' : item.items.length}
            </Text>
          </View>
        )}
      </View>

      {/* Info */}
      <View className="flex-1">
        <Text className="text-white font-bold text-base" numberOfLines={1}>
          {item.name}
        </Text>
        <Text className="text-gray-500 text-xs mt-1">
          {item.items.length === 0
            ? 'Chưa có video'
            : `${item.items.length} video`}
        </Text>
      </View>

      {/* Actions */}
      <View className="flex-row items-center gap-3">
        <TouchableOpacity
          onPress={() => onDelete(item.id, item.name)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Trash2 size={16} color="#6B7280" />
        </TouchableOpacity>
        <ChevronRight size={18} color="#4B5563" />
      </View>
    </TouchableOpacity>
  );
});

// ─── PlaylistScreen ───────────────────────────────────────────────────────────
export default function PlaylistScreen() {
  const navigation = useNavigation<any>();
  const insets     = useSafeAreaInsets();
  const { playlists, loading, refresh, createPlaylist, deletePlaylist } = usePlaylists();

  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName]       = useState('');
  const [creating, setCreating]     = useState(false);

  // Refresh khi màn hình được focus
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const handleCreate = useCallback(async () => {
    if (creating) return;
    setCreating(true);
    await createPlaylist(newName || 'Playlist mới');
    setNewName('');
    setShowCreate(false);
    setCreating(false);
  }, [creating, newName, createPlaylist]);

  const handleDelete = useCallback((id: string, name: string) => {
    Alert.alert('Xóa playlist', `Xóa playlist "${name}"?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: () => deletePlaylist(id),
      },
    ]);
  }, [deletePlaylist]);

  const handlePress = useCallback((id: string) => {
    navigation.navigate('PlaylistDetail', { playlistId: id });
  }, [navigation]);

  const renderItem = useCallback(({ item }: { item: Playlist }) => (
    <PlaylistCard item={item} onPress={handlePress} onDelete={handleDelete} />
  ), [handlePress, handleDelete]);

  const EmptyState = (
    <View className="flex-1 items-center justify-center pt-20">
      <Film size={60} color="#2D2449" />
      <Text className="text-gray-600 font-semibold text-base mt-5">Chưa có playlist nào</Text>
      <Text className="text-gray-700 text-xs mt-2 text-center px-10">
        Nhấn nút "+" để tạo playlist đầu tiên của bạn
      </Text>
    </View>
  );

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
            <Text className="text-white text-xl font-bold">Playlist</Text>
            {playlists.length > 0 && (
              <Text className="text-gray-500 text-xs">{playlists.length} playlist</Text>
            )}
          </View>
        </View>

        <TouchableOpacity
          onPress={() => setShowCreate(true)}
          className="w-10 h-10 rounded-xl bg-app-accent/20 items-center justify-center"
        >
          <Plus size={22} color="#A78BFA" />
        </TouchableOpacity>
      </View>

      {/* List */}
      <FlatList
        data={playlists}
        keyExtractor={p => p.id}
        renderItem={renderItem}
        ListEmptyComponent={loading ? null : EmptyState}
        contentContainerStyle={{ paddingTop: 16, paddingBottom: insets.bottom + 24, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      />

      {/* Modal tạo playlist mới */}
      <Modal visible={showCreate} transparent animationType="fade">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <TouchableWithoutFeedback onPress={() => { setShowCreate(false); Keyboard.dismiss(); }}>
            <View className="flex-1 bg-black/60 items-center justify-center px-6">
              <TouchableWithoutFeedback onPress={() => {}}>
                <View className="w-full bg-app-surface rounded-2xl p-6">
                  <Text className="text-white text-lg font-bold mb-4">Tạo playlist mới</Text>

                  <TextInput
                    autoFocus
                    value={newName}
                    onChangeText={setNewName}
                    placeholder="Tên playlist..."
                    placeholderTextColor="#6B7280"
                    onSubmitEditing={handleCreate}
                    returnKeyType="done"
                    className="bg-app-bg border border-app-border rounded-xl px-4 py-3 text-white text-base mb-4"
                  />

                  <View className="flex-row gap-3">
                    <TouchableOpacity
                      onPress={() => { setShowCreate(false); setNewName(''); }}
                      className="flex-1 py-3 rounded-xl bg-white/[0.06] items-center"
                    >
                      <Text className="text-gray-400 font-semibold">Hủy</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={handleCreate}
                      className="flex-1 py-3 rounded-xl bg-app-accent items-center"
                    >
                      <Text className="text-white font-bold">Tạo</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
