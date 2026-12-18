import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  ImageBackground,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MapPin, Sparkles } from 'lucide-react-native';
import { resolveImageSource } from '../utils/images';

const { width: SCREEN_W } = Dimensions.get('window');

export default function SplashScreen({ isLoggedIn = false, ready = true, onFinish }) {
  const kenBurnsScale = useRef(new Animated.Value(1)).current;
  const headerSlide = useRef(new Animated.Value(18)).current;
  const headerFade = useRef(new Animated.Value(0)).current;
  const pillSlide = useRef(new Animated.Value(22)).current;
  const pillFade = useRef(new Animated.Value(0)).current;
  const sheenX = useRef(new Animated.Value(-160)).current;
  const pulseAura = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    // Cinematic smooth entrance + continuous subtle brand motion (hides any background boot/sync)
    Animated.parallel([
      Animated.timing(kenBurnsScale, {
        toValue: 1.07,
        duration: 3400,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(headerFade, {
        toValue: 1,
        duration: 620,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(headerSlide, {
        toValue: 0,
        friction: 7,
        tension: 65,
        useNativeDriver: true,
      }),
      Animated.timing(pillFade, {
        toValue: 1,
        duration: 720,
        delay: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(pillSlide, {
        toValue: 0,
        friction: 7,
        tension: 60,
        useNativeDriver: true,
      }),
    ]).start();

    const sheenLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(sheenX, {
          toValue: SCREEN_W,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(sheenX, {
          toValue: -160,
          duration: 0,
          useNativeDriver: true,
        }),
        Animated.delay(550),
      ])
    );

    const auraLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAura, {
          toValue: 0.72,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAura, {
          toValue: 0.35,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    sheenLoop.start();
    auraLoop.start();

    return () => {
      sheenLoop.stop();
      auraLoop.stop();
    };
  }, [headerFade, headerSlide, kenBurnsScale, pillFade, pillSlide, pulseAura, sheenX]);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      onFinish?.();
    }, 2700);
    return () => clearTimeout(timer);
  }, [ready, onFinish]);

  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />

      {/* Subtle cinematic Ken Burns motion on the Superhero artwork */}
      <Animated.View
        style={[
          styles.heroMotionWrap,
          { transform: [{ scale: kenBurnsScale }] },
        ]}
      >
        <ImageBackground
          source={resolveImageSource('/images/zu-superman-splash.jpg')}
          style={styles.backgroundImage}
          resizeMode="cover"
        />
      </Animated.View>

      {/* Atmospheric brand depth gradient overlay */}
      <View style={styles.scrimOverlay}>
        {/* Top-right subtle translucent Glass Pin */}
        <View style={styles.topPinRow}>
          <View style={styles.topGlassPin}>
            <MapPin size={15} color="rgba(255,255,255,0.92)" strokeWidth={2.2} />
          </View>
        </View>

        {/* Flagship Brand Lockup cleanly positioned in upper clear sky */}
        <Animated.View
          style={[
            styles.brandBlock,
            {
              opacity: headerFade,
              transform: [{ translateY: headerSlide }],
            },
          ]}
        >
          <View style={styles.superBadge}>
            <Sparkles size={11} color="#E0F2FE" />
            <Text style={styles.superBadgeText}>SUPER APP</Text>
          </View>
          <Text style={styles.brandWordmark}>
            zu <Text style={styles.brandAccent}>online</Text>
          </Text>
          <Text style={styles.tagline}>FOOD  •  FRESH  •  EVERYTHING FAST</Text>
        </Animated.View>

        <View style={{ flex: 1 }} />

        {/* Modern iPhone Transparent Liquid-Glass Pill CTA (with internal sheen animation, no arrow) */}
        <Animated.View
          style={[
            styles.bottomWrap,
            {
              opacity: pillFade,
              transform: [{ translateY: pillSlide }],
            },
          ]}
        >
          <TouchableOpacity
            style={styles.iphoneGlassBtn}
            onPress={() => {
              if (ready) onFinish?.();
            }}
            activeOpacity={0.84}
          >
            {/* Moving specular liquid-glass sheen (numeric-only native transform for Android release stability) */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.glassSheen,
                { transform: [{ translateX: sheenX }] },
              ]}
            />
            <Animated.View style={[styles.liveBeacon, { opacity: pulseAura }]} />
            <Text style={styles.iphoneGlassText}>
              {isLoggedIn ? 'Enter zu online' : 'Get Started'}
            </Text>
          </TouchableOpacity>
          <Text style={styles.poweredSub}>Instant Delivery Across Town</Text>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A84FF',
    overflow: 'hidden',
  },
  heroMotionWrap: {
    ...StyleSheet.absoluteFillObject,
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  scrimOverlay: {
    flex: 1,
    backgroundColor: 'rgba(6, 28, 54, 0.16)',
    paddingHorizontal: 26,
    paddingTop: 50,
    paddingBottom: 42,
  },
  topPinRow: {
    alignItems: 'flex-end',
  },
  topGlassPin: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.34)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandBlock: {
    alignItems: 'center',
    marginTop: 12,
  },
  superBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 4,
    marginBottom: 8,
  },
  superBadgeText: {
    color: '#F0F9FF',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 1.6,
  },
  brandWordmark: {
    fontSize: 44,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -1.4,
    textShadowColor: 'rgba(2, 32, 68, 0.38)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 12,
  },
  brandAccent: {
    color: '#E0F2FE',
  },
  tagline: {
    fontSize: 11,
    fontWeight: '800',
    color: 'rgba(240, 249, 255, 0.94)',
    marginTop: 5,
    letterSpacing: 1.8,
    textShadowColor: 'rgba(2, 32, 68, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 5,
  },
  bottomWrap: {
    width: '100%',
    alignItems: 'center',
  },
  iphoneGlassBtn: {
    width: '84%',
    maxWidth: 300,
    height: 54,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.65)',
    borderLeftColor: 'rgba(255, 255, 255, 0.38)',
    borderRightColor: 'rgba(255, 255, 255, 0.32)',
    borderBottomColor: 'rgba(255, 255, 255, 0.22)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    overflow: 'hidden',
    shadowColor: '#02152E',
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  glassSheen: {
    position: 'absolute',
    top: -10,
    bottom: -10,
    width: 68,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  liveBeacon: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  iphoneGlassText: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '800',
    letterSpacing: 0.4,
    textShadowColor: 'rgba(0, 0, 0, 0.25)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  poweredSub: {
    color: 'rgba(240, 249, 255, 0.8)',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 10,
    letterSpacing: 0.5,
  },
});
