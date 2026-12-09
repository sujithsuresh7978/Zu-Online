import React, { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowRight, MapPin } from 'lucide-react-native';
import { resolveImageSource } from '../utils/images';

export default function SplashScreen({ isLoggedIn = false, onFinish }) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 2600,
      useNativeDriver: false,
    }).start();

    const timer = setTimeout(() => {
      onFinish?.();
    }, 2800);
    return () => clearTimeout(timer);
  }, [onFinish, progress]);

  const widthInterpolated = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <TouchableOpacity activeOpacity={1} style={styles.container} onPress={onFinish}>
      <View style={styles.topPin}>
        <MapPin size={16} color="#0284c7" strokeWidth={2.5} />
      </View>

      <View style={styles.brandHeader}>
        <Text style={styles.brandTitle}>
          zu <Text style={styles.brandAccent}>online</Text>
        </Text>
        <Text style={styles.tagline}>All Services • Super App</Text>
      </View>

      <View style={styles.artworkWrap}>
        <Image
          source={resolveImageSource('/images/zu-superman-splash.jpg')}
          style={styles.artwork}
          resizeMode="cover"
        />
      </View>

      <View style={styles.bottomBar}>
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, { width: widthInterpolated }]} />
        </View>
        <TouchableOpacity style={styles.skipBtn} onPress={onFinish}>
          <Text style={styles.skipBtnText}>{isLoggedIn ? 'Enter Home' : 'Login / Register'}</Text>
          <ArrowRight size={15} color="#fff" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#e0f2fe',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingBottom: 42,
    paddingHorizontal: 24,
  },
  topPin: {
    position: 'absolute',
    top: 52,
    right: 22,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0284c7',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  brandHeader: { alignItems: 'center', marginTop: 12 },
  brandTitle: { fontSize: 40, fontWeight: '900', color: '#0f172a', letterSpacing: -1 },
  brandAccent: { color: '#0284c7' },
  tagline: { fontSize: 14, fontWeight: '700', color: '#0369a1', marginTop: 4 },
  artworkWrap: {
    width: 260,
    height: 260,
    borderRadius: 36,
    overflow: 'hidden',
    borderWidth: 4,
    borderColor: '#ffffff',
    shadowColor: '#0284c7',
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  artwork: { width: '100%', height: '100%' },
  bottomBar: { width: '100%', alignItems: 'center', gap: 14 },
  progressTrack: {
    width: '100%',
    height: 6,
    borderRadius: 99,
    backgroundColor: '#bae6fd',
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: '#0284c7', borderRadius: 99 },
  skipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#0284c7',
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 14,
  },
  skipBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
});
