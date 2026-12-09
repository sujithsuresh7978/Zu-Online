import React from 'react';
import { Modal } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppProvider, useApp } from '../src/context/AppContext';
import SplashScreen from '../src/components/SplashScreen';
import OtpAuth from '../src/components/OtpAuth';
import LocationGate from '../src/components/LocationGate';
import ShopSwitchModal from '../src/components/ShopSwitchModal';

function AppShell() {
  const {
    hydrated,
    showSplash,
    finishSplash,
    user,
    setUser,
    savedLocation,
    setLocation,
    editingLocation,
    setEditingLocation,
    zones,
    terms,
  } = useApp();

  if (!hydrated) return null;

  if (showSplash) {
    return <SplashScreen isLoggedIn={Boolean(user)} onFinish={finishSplash} />;
  }

  if (!user) {
    return <OtpAuth onLoginSuccess={setUser} terms={terms} />;
  }

  if (!savedLocation) {
    return <LocationGate zones={zones} savedLocation={savedLocation} onLocationSaved={setLocation} />;
  }

  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          headerStyle: { backgroundColor: '#0284c7' },
          headerTintColor: '#ffffff',
          headerTitleStyle: { fontWeight: '800' },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="food/category/[catId]" options={{ headerShown: false }} />
        <Stack.Screen name="shop/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="cart" options={{ headerShown: false }} />
        <Stack.Screen name="checkout" options={{ headerShown: false }} />
        <Stack.Screen name="order/[id]" options={{ headerShown: true, title: 'Live Order Tracker' }} />
        <Stack.Screen name="games" options={{ headerShown: true, title: 'zu Spin & Win' }} />
      </Stack>

      <ShopSwitchModal />

      <Modal
        visible={editingLocation}
        animationType="slide"
        onRequestClose={() => setEditingLocation(false)}
      >
        <LocationGate
          isModal
          zones={zones}
          savedLocation={savedLocation}
          onLocationSaved={setLocation}
          onCancel={() => setEditingLocation(false)}
        />
      </Modal>
    </>
  );
}

export default function RootLayout() {
  return (
    <AppProvider>
      <StatusBar style="light" backgroundColor="#0284c7" />
      <AppShell />
    </AppProvider>
  );
}
