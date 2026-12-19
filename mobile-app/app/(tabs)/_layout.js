import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Leaf, User, UtensilsCrossed, Wallet } from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';
import { haptic } from '../../src/utils/haptics';

export default function TabsLayout() {
  const { isDark } = useApp();
  return (
    <Tabs
      initialRouteName="index"
      screenListeners={{
        tabPress: () => {
          haptic.selection();
        },
      }}
      screenOptions={{
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: isDark ? '#9CA3AF' : '#64748B',
        tabBarStyle: {
          backgroundColor: isDark ? 'rgba(15, 18, 26, 0.96)' : 'rgba(255, 255, 255, 0.95)',
          borderTopColor: isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(0, 122, 255, 0.14)',
          borderTopWidth: 1,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
          elevation: 14,
          shadowColor: '#0284C7',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.08,
          shadowRadius: 12,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'zu online',
          tabBarIcon: ({ focused }) => (
            <View style={[styles.logoCircle, focused && styles.logoCircleActive]}>
              <Text style={styles.logoText}>zu</Text>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="food"
        options={{
          title: 'Food',
          tabBarIcon: ({ color, size }) => <UtensilsCrossed color={color} size={size - 1} />,
        }}
      />
      <Tabs.Screen
        name="zufresh"
        options={{
          title: 'Fresh',
          tabBarIcon: ({ color, size }) => <Leaf color={color} size={size - 1} />,
        }}
      />
      <Tabs.Screen
        name="wallet"
        options={{
          title: 'Wallet',
          tabBarIcon: ({ color, size }) => <Wallet color={color} size={size - 1} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => <User color={color} size={size - 1} />,
        }}
      />
      <Tabs.Screen
        name="super-zu"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  logoCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#374151',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#4B5563',
  },
  logoCircleActive: {
    backgroundColor: '#007AFF',
    borderColor: '#38BDF8',
  },
  logoText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
});
