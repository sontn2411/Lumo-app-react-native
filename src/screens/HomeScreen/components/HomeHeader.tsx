import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useNavigation, DrawerActions } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Menu, RefreshCw } from 'lucide-react-native';

interface HomeHeaderProps {
  onRefresh: () => void;
}

export default function HomeHeader({ onRefresh }: HomeHeaderProps) {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  return (
    <View>
      {/* Top bar */}
      <View
        className="flex-row items-center justify-between px-4 pb-4"
        style={{ paddingTop: insets.top + 12 }}
      >
        <TouchableOpacity
          onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
          className="w-10 h-10 rounded-full bg-app-surface items-center justify-center border border-app-border"
        >
          <Menu size={20} color="#7C3AED" />
        </TouchableOpacity>

        <Text className="text-white text-lg font-bold">LumoApp</Text>

        <TouchableOpacity
          onPress={onRefresh}
          className="w-10 h-10 rounded-full bg-app-surface items-center justify-center border border-app-border"
        >
          <RefreshCw size={18} color="#9CA3AF" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

