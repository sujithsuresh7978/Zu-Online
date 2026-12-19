import React, { useEffect, useRef } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppProvider, useApp } from '../src/context/AppContext';
import SplashScreen from '../src/components/SplashScreen';
import LoginScreen from '../src/components/LoginScreen';
import LocationGate from '../src/components/LocationGate';
import ShopSwitchModal from '../src/components/ShopSwitchModal';
import GlassDialogModal from '../src/components/GlassDialogModal';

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
  const router = useRouter();
  const {
    hydrated,
    showSplash,
    finishSplash,
    user,
    setUser,
    savedLocation,
    location,
    categories,
    setLocation,
    editingLocation,
    setEditingLocation,
    zones,
    isDark,
  } = useApp();

  const isMainShellReady = Boolean(hydrated && !showSplash && user && savedLocation);
  const prevMainReadyRef = useRef(false);

  useEffect(() => {
    if (isMainShellReady && !prevMainReadyRef.current) {
      prevMainReadyRef.current = true;
      // Guarantee fresh login/location completion always lands on Category Hub (index), never Food Home
      const timer = setTimeout(() => {
        try {
          router.replace('/(tabs)');
        } catch {
          // ignore if navigator is still mounting
        }
      }, 60);
      return () => clearTimeout(timer);
    } else if (!isMainShellReady) {
      prevMainReadyRef.current = false;
    }
  }, [isMainShellReady, router]);

  // Show brand SplashScreen immediately on frame 0 (even while AsyncStorage hydrates) so user never sees a blank loading flash
  if (!hydrated || showSplash) {
    return (
      <SplashScreen
        isLoggedIn={Boolean(user)}
        ready={hydrated}
        categories={categories}
        location={savedLocation || location}
        onFinish={() => {
          if (hydrated) finishSplash();
        }}
      />
    );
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
        initialRouteName="(tabs)"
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
      <GlassDialogModal />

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
    backgroundColor: '#007AFF',
    borderRadius: 999,
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
  btnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
});
