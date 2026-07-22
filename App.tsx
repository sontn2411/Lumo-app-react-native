/**
 * LumoApp
 * React Native + NativeWind + React Navigation
 *
 * @format
 */

import './global.css';
import 'react-native-gesture-handler'; // phải import đầu tiên cho Drawer
import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import BootSplash from 'react-native-bootsplash';
import RootNavigator from './src/navigation/RootNavigator';

export default function App() {
  useEffect(() => {
    // Ẩn splash screen sau khi app đã render xong
    BootSplash.hide({ fade: true });
  }, []);

  return (
    <KeyboardProvider>
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" backgroundColor="#0F0B1E" />
        <RootNavigator />
      </SafeAreaProvider>
    </KeyboardProvider>
  );
}
