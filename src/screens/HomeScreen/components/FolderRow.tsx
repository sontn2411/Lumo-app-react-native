import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { FolderItem } from '../types';
import { getFolderIcon, formatDate } from '../utils';

interface FolderRowProps {
  item: FolderItem;
  onPress?: (item: FolderItem) => void;
}

export default function FolderRow({ item, onPress }: FolderRowProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => onPress?.(item)}
      className="flex-row items-center bg-app-surface rounded-xl mx-4 mb-2 px-4 py-3 border border-app-border"
    >
      {/* Icon */}
      <Text className="text-3xl mr-3">{getFolderIcon(item.name)}</Text>

      {/* Info */}
      <View className="flex-1">
        <Text className="text-white text-base font-semibold" numberOfLines={1}>
          {item.name}
        </Text>
        {item.mtime && (
          <Text className="text-app-muted text-xs mt-0.5">
            {formatDate(item.mtime)}
          </Text>
        )}
      </View>

      {/* Arrow */}
      <Text className="text-app-accent text-xl">›</Text>
    </TouchableOpacity>
  );
}
