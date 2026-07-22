import React from 'react';
import { View, Text } from 'react-native';

export default function EmptyState() {
  return (
    <View className="items-center py-10">
      <Text className="text-5xl mb-3">📂</Text>
      <Text className="text-app-muted text-base">Không có thư mục nào</Text>
    </View>
  );
}
