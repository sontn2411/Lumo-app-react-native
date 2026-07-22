import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';

interface PermissionDeniedProps {
  onRetry: () => void;
}

export default function PermissionDenied({ onRetry }: PermissionDeniedProps) {
  return (
    <View className="flex-1 bg-app-bg items-center justify-center px-6">
      <Text className="text-5xl mb-4">🔒</Text>
      <Text className="text-white text-lg font-bold mb-2 text-center">
        Cần quyền truy cập bộ nhớ
      </Text>
      <Text className="text-app-muted text-sm text-center mb-6">
        Cho phép ứng dụng đọc thư mục trên thiết bị của bạn
      </Text>
      <TouchableOpacity
        onPress={onRetry}
        className="bg-app-accent px-6 py-3 rounded-xl"
      >
        <Text className="text-white font-bold">Cấp quyền</Text>
      </TouchableOpacity>
    </View>
  );
}
