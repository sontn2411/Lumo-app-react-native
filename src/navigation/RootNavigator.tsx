import React from 'react';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from './types';
import DrawerNavigator from './DrawerNavigator';
import VideoPlayerScreen from '../screens/VideoPlayerScreen';
import PlaylistDetailScreen from '../screens/PlaylistScreen/PlaylistDetailScreen';
import AllVideosScreen from '../screens/AllVideosScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

const AppTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: '#0F0B1E',
    card:       '#1A1530',
    border:     '#2D2449',
    text:       '#FFFFFF',
    primary:    '#7C3AED',
    notification: '#7C3AED',
  },
};

export default function RootNavigator() {
  return (
    <NavigationContainer theme={AppTheme}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Main" component={DrawerNavigator} />
        <Stack.Screen
          name="VideoPlayer"
          component={VideoPlayerScreen}
          options={{ presentation: 'card', animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="PlaylistDetail"
          component={PlaylistDetailScreen}
          options={{ presentation: 'card', animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="AllVideos"
          component={AllVideosScreen}
          options={{ presentation: 'card', animation: 'slide_from_right' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
