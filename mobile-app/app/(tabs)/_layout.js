import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Leaf, User, UtensilsCrossed, Wallet } from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';

export default function TabsLayout() {
  const { isDark } = useApp();
  return (
    <Tabs
      initialRouteName="index"
      screenOptions={{
        tabBarActiveTintColor: '#EA580C',
        tabBarInactiveTintColor: isDark ? '#9CA3AF' : '#6B7280',
        tabBarStyle: {
          backgroundColor: isDark ? '#0F1117' : '#FFFFFF',
          borderTopColor: isDark ? '#1F2937' : '#E5E7EB',
          borderTopWidth: 1,
          height: 62,
          paddingBottom: 7,
          paddingTop: 5,
          elevation: 10,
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
    backgroundColor: '#EA580C',
    borderColor: '#F97316',
  },
  logoText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
});
