import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowRight,
  Bell,
  Bot,
  Briefcase,
  Car,
  Leaf,
  MapPin,
  Package,
  Pill,
  ShoppingBag,
  ShoppingBasket,
  Sparkles,
  Store,
  UtensilsCrossed,
} from 'lucide-react-native';
import { DEFAULT_CATEGORIES } from '../data/initialData';
import { resolveImageSource } from '../utils/images';
import { haptic } from '../utils/haptics';

const { width: SCREEN_W } = Dimensions.get('window');

function renderCategoryIcon(cat, size = 22) {
  const key = `${cat?.id || ''} ${cat?.name || ''}`.toLowerCase();
  if (key.includes('food') || key.includes('biryani') || key.includes('restaurant')) {
    return <UtensilsCrossed size={size} color="#FFFFFF" strokeWidth={2.2} />;
  }
  if (key.includes('fresh') || key.includes('grocery') || key.includes('mart') || key.includes('veg')) {
    return <ShoppingBasket size={size} color="#FFFFFF" strokeWidth={2.2} />;
  }
  if (key.includes('pharm') || key.includes('med') || key.includes('health')) {
    return <Pill size={size} color="#FFFFFF" strokeWidth={2.2} />;
  }
  if (key.includes('taxi') || key.includes('ride') || key.includes('cab')) {
    return <Car size={size} color="#FFFFFF" strokeWidth={2.2} />;
  }
  if (key.includes('super') || key.includes('ai') || key.includes('bot')) {
    return <Bot size={size} color="#FFFFFF" strokeWidth={2.2} />;
  }
  if (key.includes('job') || key.includes('hire') || key.includes('work')) {
    return <Briefcase size={size} color="#FFFFFF" strokeWidth={2.2} />;
  }
  if (key.includes('second') || key.includes('sale') || key.includes('shop')) {
    return <ShoppingBag size={size} color="#FFFFFF" strokeWidth={2.2} />;
  }
  if (key.includes('room') || key.includes('hotel') || key.includes('stay')) {
    return <Store size={size} color="#FFFFFF" strokeWidth={2.2} />;
  }
  if (key.includes('leaf') || key.includes('organic')) {
    return <Leaf size={size} color="#FFFFFF" strokeWidth={2.2} />;
  }
  return <Package size={size} color="#FFFFFF" strokeWidth={2.2} />;
}

function formatCategorySubtitle(cat) {
  const key = `${cat?.id || ''} ${cat?.name || ''}`.toLowerCase();
  if (cat?.description && cat.description.trim()) {
    const clean = cat.description.trim();
    return clean.length > 18 ? clean.split(',')[0].slice(0, 18) : clean;
  }
  if (key.includes('food')) return 'Fast & Hot';
  if (key.includes('fresh') || key.includes('grocery')) return 'Fresh Daily';
  if (key.includes('pharm')) return 'Healthcare';
  if (key.includes('taxi') || key.includes('ride')) return 'Quick Rides';
  if (key.includes('super')) return 'AI Concierge';
  return 'Instant Service';
}

export default function SplashScreen({
  isLoggedIn = false,
  ready = true,
  categories = DEFAULT_CATEGORIES,
  location = null,
  onFinish,
}) {
  const insets = useSafeAreaInsets();
  const [activeIdx, setActiveIdx] = useState(1);
  const [userInteracted, setUserInteracted] = useState(false);

  const kenBurnsScale = useRef(new Animated.Value(1)).current;
  const headerSlide = useRef(new Animated.Value(16)).current;
  const headerFade = useRef(new Animated.Value(0)).current;
  const wheelFade = useRef(new Animated.Value(0)).current;
  const wheelShift = useRef(new Animated.Value(0)).current;
  const centerPop = useRef(new Animated.Value(1)).current;
  const pillSlide = useRef(new Animated.Value(20)).current;
  const pillFade = useRef(new Animated.Value(0)).current;
  const sheenX = useRef(new Animated.Value(-160)).current;

  const activeCategories = useMemo(() => {
    const src = Array.isArray(categories) && categories.length > 0 ? categories : DEFAULT_CATEGORIES;
    const filtered = src.filter((c) => c && c.isVisible !== false);
    if (filtered.length >= 3) return filtered;
    const base = filtered.length > 0 ? filtered : DEFAULT_CATEGORIES;
    if (base.length === 1) return [base[0], base[0], base[0]];
    if (base.length === 2) return [base[0], base[1], base[0]];
    return base;
  }, [categories]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(kenBurnsScale, {
        toValue: 1.05,
        duration: 4200,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(headerFade, {
        toValue: 1,
        duration: 580,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(headerSlide, {
        toValue: 0,
        friction: 7,
        tension: 65,
        useNativeDriver: true,
      }),
      Animated.timing(wheelFade, {
        toValue: 1,
        duration: 680,
        delay: 140,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(pillFade, {
        toValue: 1,
        duration: 720,
        delay: 220,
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
          duration: 1850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(sheenX, {
          toValue: -160,
          duration: 0,
          useNativeDriver: true,
        }),
        Animated.delay(700),
      ])
    );
    sheenLoop.start();
    return () => sheenLoop.stop();
  }, [headerFade, headerSlide, kenBurnsScale, pillFade, pillSlide, sheenX, wheelFade]);

  // Animate continuous merry-go-round rotation across Admin categories
  const rotateStep = (delta = 1) => {
    wheelShift.setValue(delta > 0 ? 22 : -22);
    centerPop.setValue(0.9);
    setActiveIdx((prev) => {
      const len = activeCategories.length || 1;
      return (prev + delta + len) % len;
    });
    Animated.parallel([
      Animated.spring(wheelShift, {
        toValue: 0,
        friction: 7,
        tension: 75,
        useNativeDriver: true,
      }),
      Animated.spring(centerPop, {
        toValue: 1,
        friction: 6,
        tension: 90,
        useNativeDriver: true,
      }),
    ]).start();
  };

  useEffect(() => {
    if (activeCategories.length <= 1) return undefined;
    const rotTimer = setInterval(() => {
      rotateStep(1);
    }, 2200);
    return () => clearInterval(rotTimer);
  }, [activeCategories.length]);

  useEffect(() => {
    if (!ready || userInteracted) return undefined;
    const timer = setTimeout(() => {
      onFinish?.();
    }, 4600);
    return () => clearTimeout(timer);
  }, [ready, userInteracted, onFinish]);

  const len = activeCategories.length;
  const centerIdx = ((activeIdx % len) + len) % len;
  const leftIdx = (centerIdx - 1 + len) % len;
  const rightIdx = (centerIdx + 1) % len;

  const leftCat = activeCategories[leftIdx];
  const centerCat = activeCategories[centerIdx];
  const rightCat = activeCategories[rightIdx];

  const cityLabel =
    (location?.zone || location?.label || 'Town').split(',')[0].trim() || 'Town';

  const handleEnter = () => {
    haptic.medium();
    if (ready) onFinish?.();
  };

  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />

      {/* Clean Watermark-Free Sky-Blue Superhero Artwork */}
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

      <View
        style={[
          styles.scrimOverlay,
          {
            paddingTop: Math.max(insets.top, 20) + 10,
            paddingBottom: Math.max(insets.bottom, 16) + 14,
          },
        ]}
      >
        {/* Top Row: Delivering to Town + Notification Bell */}
        <View style={styles.topRow}>
          <TouchableOpacity
            style={styles.deliverPill}
            activeOpacity={0.82}
            onPress={() => {
              haptic.light();
              setUserInteracted(true);
            }}
          >
            <MapPin size={13} color="#FFFFFF" strokeWidth={2.4} />
            <Text style={styles.deliverText} numberOfLines={1}>
              Delivering to <Text style={styles.deliverBold}>{cityLabel}</Text>
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.bellGlassBtn}
            activeOpacity={0.82}
            onPress={() => {
              haptic.light();
              setUserInteracted(true);
            }}
          >
            <Bell size={16} color="#FFFFFF" strokeWidth={2.2} />
          </TouchableOpacity>
        </View>

        {/* Upper Clear-Sky Brand Header */}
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
            <Sparkles size={11} color="#FFFFFF" />
            <Text style={styles.superBadgeText}>SUPER APP</Text>
          </View>
          <Text style={styles.brandWordmark}>zu online</Text>
          <Text style={styles.tagline}>FOOD  •  FRESH  •  EVERYTHING FAST</Text>
        </Animated.View>

        {/* Center Clear Window for Chibi Superhero Illustration */}
        <View style={{ flex: 1 }} />

        {/* Dynamic Rotating 3-Card Category Merry-Go-Round from Admin */}
        <Animated.View
          style={[
            styles.carouselSection,
            {
              opacity: wheelFade,
              transform: [{ translateX: wheelShift }],
            },
          ]}
        >
          <View style={styles.cardsStage}>
            {/* Left Orbiting Card */}
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.sideCard}
              onPress={() => {
                haptic.selection();
                setUserInteracted(true);
                rotateStep(-1);
              }}
            >
              <View style={styles.sideIconCircle}>
                {renderCategoryIcon(leftCat, 20)}
              </View>
              <Text style={styles.sideTitle} numberOfLines={1}>
                {leftCat?.name || 'Food'}
              </Text>
              <Text style={styles.sideSub} numberOfLines={1}>
                {formatCategorySubtitle(leftCat)}
              </Text>
            </TouchableOpacity>

            {/* Center Elevated Spotlight Card */}
            <Animated.View style={{ transform: [{ scale: centerPop }], zIndex: 4 }}>
              <TouchableOpacity
                activeOpacity={0.9}
                style={styles.centerCard}
                onPress={handleEnter}
              >
                <View style={styles.centerIconCircle}>
                  {renderCategoryIcon(centerCat, 24)}
                </View>
                <Text style={styles.centerTitle} numberOfLines={1}>
                  {centerCat?.name || 'Grocery'}
                </Text>
                <Text style={styles.centerSub} numberOfLines={1}>
                  {formatCategorySubtitle(centerCat)}
                </Text>
              </TouchableOpacity>
            </Animated.View>

            {/* Right Orbiting Card */}
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.sideCard}
              onPress={() => {
                haptic.selection();
                setUserInteracted(true);
                rotateStep(1);
              }}
            >
              <View style={styles.sideIconCircle}>
                {renderCategoryIcon(rightCat, 20)}
              </View>
              <Text style={styles.sideTitle} numberOfLines={1}>
                {rightCat?.name || 'Pharmacy'}
              </Text>
              <Text style={styles.sideSub} numberOfLines={1}>
                {formatCategorySubtitle(rightCat)}
              </Text>
            </TouchableOpacity>
          </View>

          {activeCategories.length > 1 && (
            <View style={styles.dotsRow}>
              {activeCategories.slice(0, 8).map((c, idx) => (
                <View
                  key={c.id || idx}
                  style={[
                    styles.dot,
                    idx === centerIdx % Math.min(activeCategories.length, 8) && styles.dotActive,
                  ]}
                />
              ))}
            </View>
          )}
        </Animated.View>

        {/* Translucent Sky-Glass Pill CTA & Footer */}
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
            onPress={handleEnter}
            activeOpacity={0.84}
          >
            <Animated.View
              pointerEvents="none"
              style={[
                styles.glassSheen,
                { transform: [{ translateX: sheenX }] },
              ]}
            />
            <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.5} />
            <Text style={styles.iphoneGlassText}>
              {isLoggedIn ? 'Enter zu online' : 'Get Started'}
            </Text>
          </TouchableOpacity>

          <Text style={styles.bottomMainSub}>One app for food, groceries & more!</Text>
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
    backgroundColor: 'rgba(2, 56, 122, 0.10)',
    paddingHorizontal: 18,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  deliverPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '72%',
    backgroundColor: 'rgba(255, 255, 255, 0.20)',
    borderWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.65)',
    borderColor: 'rgba(255, 255, 255, 0.35)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  deliverText: {
    color: 'rgba(255, 255, 255, 0.94)',
    fontSize: 12,
    fontWeight: '600',
  },
  deliverBold: {
    fontWeight: '900',
    color: '#FFFFFF',
  },
  bellGlassBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.20)',
    borderWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.65)',
    borderColor: 'rgba(255, 255, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandBlock: {
    alignItems: 'center',
    marginTop: 4,
  },
  superBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.20)',
    borderWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.6)',
    borderColor: 'rgba(255, 255, 255, 0.35)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginBottom: 6,
  },
  superBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  brandWordmark: {
    fontSize: 44,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -1.4,
    textShadowColor: 'rgba(2, 42, 92, 0.28)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 10,
  },
  tagline: {
    fontSize: 11,
    fontWeight: '800',
    color: 'rgba(240, 249, 255, 0.96)',
    marginTop: 4,
    letterSpacing: 1.6,
    textShadowColor: 'rgba(2, 42, 92, 0.24)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },

  carouselSection: {
    alignItems: 'center',
    marginBottom: 18,
  },
  cardsStage: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  sideCard: {
    width: Math.min(100, Math.round((SCREEN_W - 60) * 0.29)),
    height: 110,
    borderRadius: 20,
    backgroundColor: 'rgba(240, 248, 255, 0.84)',
    borderWidth: 1.2,
    borderTopColor: '#FFFFFF',
    borderColor: 'rgba(255, 255, 255, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    shadowColor: '#02387A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 5,
  },
  sideIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#1E90FF',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 7,
  },
  sideTitle: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#0F172A',
    textAlign: 'center',
  },
  sideSub: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
    textAlign: 'center',
    marginTop: 1,
  },
  centerCard: {
    width: Math.min(122, Math.round((SCREEN_W - 60) * 0.36)),
    height: 128,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 1.6,
    borderTopColor: '#FFFFFF',
    borderColor: 'rgba(186, 230, 253, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    shadowColor: '#0047AB',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.24,
    shadowRadius: 16,
    elevation: 10,
  },
  centerIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#007AFF',
    borderWidth: 1.5,
    borderColor: '#7DD3FC',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  centerTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#0F172A',
    textAlign: 'center',
  },
  centerSub: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#475569',
    textAlign: 'center',
    marginTop: 2,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 10,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
  },
  dotActive: {
    width: 14,
    backgroundColor: '#FFFFFF',
  },

  bottomWrap: {
    width: '100%',
    alignItems: 'center',
  },
  iphoneGlassBtn: {
    width: '90%',
    maxWidth: 320,
    height: 54,
    borderRadius: 999,
    backgroundColor: 'rgba(125, 200, 255, 0.34)',
    borderWidth: 1.4,
    borderTopColor: 'rgba(255, 255, 255, 0.85)',
    borderLeftColor: 'rgba(255, 255, 255, 0.55)',
    borderRightColor: 'rgba(255, 255, 255, 0.50)',
    borderBottomColor: 'rgba(255, 255, 255, 0.35)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    overflow: 'hidden',
    shadowColor: '#003C8F',
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  glassSheen: {
    position: 'absolute',
    top: -10,
    bottom: -10,
    width: 68,
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
  },
  iphoneGlassText: {
    color: '#FFFFFF',
    fontSize: 16.5,
    fontWeight: '800',
    letterSpacing: 0.3,
    textShadowColor: 'rgba(0, 36, 92, 0.22)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  bottomMainSub: {
    color: 'rgba(255, 255, 255, 0.94)',
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 12,
  },
  poweredSub: {
    color: 'rgba(224, 242, 254, 0.82)',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 12,
    letterSpacing: 0.4,
  },
});
