import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Bot, Leaf, User, UtensilsCrossed } from 'lucide-react-native';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#EA580C',
        tabBarInactiveTintColor: '#6B7280',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E5E7EB',
          borderTopWidth: 1,
          height: 62,
          paddingBottom: 7,
          paddingTop: 6,
          elevation: 8,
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
            <View style={[styles.brandBadge, focused && styles.brandBadgeActive]}>
              <Text style={styles.brandBadgeText}>zu</Text>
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
        name="super-zu"
        options={{
          title: 'Super Zu',
          tabBarIcon: ({ color, size }) => <Bot color={color} size={size - 1} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => <User color={color} size={size - 1} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  brandBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#374151',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
  },
  brandBadgeActive: {
    backgroundColor: '#1F2937',
    borderColor: '#EA580C',
  },
  brandBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
});
