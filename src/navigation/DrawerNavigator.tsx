import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import HomeScreen from '../screens/HomeScreen';

const Drawer = createDrawerNavigator();

export default function DrawerNavigator() {
  return (
    <Drawer.Navigator
      screenOptions={{
        headerShown: false,
        drawerType: 'slide',
        drawerStyle: {
          backgroundColor: '#1A1530', // app-surface
          width: 280,
        },
        drawerActiveTintColor: '#7C3AED',   // app-accent
        drawerInactiveTintColor: '#9CA3AF', // text mờ
        drawerLabelStyle: { color: '#E5E7EB' },
      }}
    >
      <Drawer.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: 'Home' }}
      />
      {/* Thêm các drawer item khác ở đây */}
    </Drawer.Navigator>
  );
}
