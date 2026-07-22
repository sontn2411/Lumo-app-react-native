import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { Clock, Home } from 'lucide-react-native';
import HomeScreen from '../screens/HomeScreen';
import HistoryScreen from '../screens/HistoryScreen';

const Drawer = createDrawerNavigator();

export default function DrawerNavigator() {
  return (
    <Drawer.Navigator
      screenOptions={{
        headerShown: false,
        drawerType: 'slide',
        drawerStyle: {
          backgroundColor: '#1A1530',
          width: 280,
        },
        drawerActiveTintColor: '#7C3AED',
        drawerInactiveTintColor: '#9CA3AF',
        drawerLabelStyle: { color: '#E5E7EB', fontSize: 15 },
        drawerItemStyle: { borderRadius: 10 },
      }}
    >
      <Drawer.Screen
        name="Home"
        component={HomeScreen}
        options={{
          title: 'Danh sách video',
          drawerIcon: ({ color }) => <Home size={20} color={color} />,
        }}
      />
      <Drawer.Screen
        name="History"
        component={HistoryScreen}
        options={{
          title: 'Lịch sử xem',
          drawerIcon: ({ color }) => <Clock size={20} color={color} />,
        }}
      />
    </Drawer.Navigator>
  );
}
