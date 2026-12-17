import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppProvider, useApp } from '../src/context/AppContext';
import SplashScreen from '../src/components/SplashScreen';
import LoginScreen from '../src/components/LoginScreen';
import LocationGate from '../src/components/LocationGate';
import ShopSwitchModal from '../src/components/ShopSwitchModal';

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: String(error?.message || 'Unexpected error') };
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={errStyles.wrap}>
          <Text style={errStyles.title}>Something went wrong</Text>
          <Text style={errStyles.sub} numberOfLines={3}>
            {this.state.errorMessage}
          </Text>
          <TouchableOpacity
            style={errStyles.btn}
            onPress={() => this.setState({ hasError: false, errorMessage: '' })}
          >
            <Text style={errStyles.btnText}>Reload Screen</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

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
    isDark,
  } = useApp();

  if (!hydrated) return null;

  if (showSplash) {
    return <SplashScreen isLoggedIn={Boolean(user)} onFinish={finishSplash} />;
  }

  if (!user) {
    return <LoginScreen onLoginSuccess={setUser} />;
  }

  if (!savedLocation) {
    return <LocationGate zones={zones} savedLocation={savedLocation} onLocationSaved={setLocation} />;
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor={isDark ? '#0B1120' : '#FFFFFF'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: isDark ? '#0D0F11' : '#F8FAFC' },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="food/category/[catId]" options={{ headerShown: false }} />
        <Stack.Screen name="shop/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="cart" options={{ headerShown: false }} />
        <Stack.Screen name="checkout" options={{ headerShown: false }} />
        <Stack.Screen name="order/[id]" options={{ headerShown: false }} />
        <Stack.Screen
          name="games"
          options={{
            headerShown: true,
            title: 'zu Spin & Win',
            headerStyle: { backgroundColor: isDark ? '#0E0E0E' : '#0284c7' },
            headerTintColor: '#ffffff',
            headerTitleStyle: { fontWeight: '800' },
          }}
        />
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
    <AppErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </AppErrorBoundary>
  );
}

const errStyles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: { color: '#FFFFFF', fontSize: 20, fontWeight: '900', marginBottom: 8 },
  sub: { color: '#94A3B8', fontSize: 13, textAlign: 'center', marginBottom: 20 },
  btn: {
    backgroundColor: '#EA580C',
    borderRadius: 12,
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
  btnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
});
