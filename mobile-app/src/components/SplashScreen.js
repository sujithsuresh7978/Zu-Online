import React, { useEffect, useRef } from 'react';
import { Animated, ImageBackground, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowRight, MapPin } from 'lucide-react-native';
import { resolveImageSource } from '../utils/images';

export default function SplashScreen({ isLoggedIn = false, onFinish }) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 2800,
      useNativeDriver: false,
    }).start();

    const timer = setTimeout(() => {
      onFinish?.();
    }, 3200);
    return () => clearTimeout(timer);
  }, [onFinish, progress]);

  const widthInterpolated = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      <ImageBackground
        source={resolveImageSource('/images/zu-superman-splash.jpg')}
        style={styles.backgroundImage}
        resizeMode="cover"
      >
        <View style={styles.overlay}>
          {/* Top section: Pin + Brand Title cleanly in the clear upper sky (above character's head) */}
          <View style={styles.topSection}>
            <View style={styles.topPin}>
              <MapPin size={16} color="#ffffff" strokeWidth={2.5} />
            </View>

            <View style={styles.headerContainer}>
              <Text style={styles.brandTitle}>
                zu <Text style={styles.brandAccent}>online</Text>
              </Text>
              <Text style={styles.tagline}>ALL SERVICES • SUPER APP</Text>
            </View>
          </View>

          {/* Spacer keeps the superhero face, eyes, and chest emblem completely unobstructed */}
          <View style={{ flex: 1 }} />

          {/* Bottom Progress & CTA */}
          <View style={styles.bottomSection}>
            <View style={styles.progressContainer}>
              <View style={styles.progressTrack}>
                <Animated.View style={[styles.progressFill, { width: widthInterpolated }]} />
              </View>
            </View>

            <TouchableOpacity style={styles.enterBtn} onPress={onFinish} activeOpacity={0.85}>
              <Text style={styles.enterBtnText}>
                {isLoggedIn ? 'Enter Home' : 'Get Started'}
              </Text>
              <ArrowRight size={18} color="#fff" strokeWidth={3} />
            </TouchableOpacity>
          </View>
        </View>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0ea5e9',
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  overlay: {
    flex: 1,
    paddingHorizontal: 26,
    paddingTop: 52,
    paddingBottom: 44,
  },
  topSection: {
    alignItems: 'center',
  },
  topPin: {
    alignSelf: 'flex-end',
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  headerContainer: {
    alignItems: 'center',
    marginTop: 10,
  },
  brandTitle: {
    fontSize: 44,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -1.5,
    textShadowColor: 'rgba(2, 132, 199, 0.45)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  brandAccent: {
    color: '#e0f2fe',
  },
  tagline: {
    fontSize: 12,
    fontWeight: '800',
    color: '#ffffff',
    marginTop: 4,
    letterSpacing: 1.5,
    opacity: 0.95,
    textShadowColor: 'rgba(2, 132, 199, 0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  bottomSection: {
    width: '100%',
    alignItems: 'center',
  },
  progressContainer: {
    width: '100%',
    marginBottom: 20,
  },
  progressTrack: {
    width: '100%',
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.32)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 3,
  },
  enterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: 32,
    paddingVertical: 15,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    minWidth: 210,
  },
  enterBtnText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 16,
  },
});
