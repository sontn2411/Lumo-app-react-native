/**
 * LumoApp
 * React Native + NativeWind + React Navigation
 *
 * @format
 */

import './global.css';
import 'react-native-gesture-handler'; // phải import đầu tiên cho Drawer
import React from 'react';
import { StatusBar } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import RootNavigator from './src/navigation/RootNavigator';

export default function App() {
  // BootSplash.hide() được gọi trong HomeScreen
  // sau khi data đã load xong → không còn khoảng đen chờ

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <SafeAreaProvider>
          <StatusBar barStyle="light-content" backgroundColor="#0F0B1E" />
          <RootNavigator />
        </SafeAreaProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
