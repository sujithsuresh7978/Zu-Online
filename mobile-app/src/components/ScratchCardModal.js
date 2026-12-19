import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { Sparkles, X } from 'lucide-react-native';
import { haptic } from '../utils/haptics';

const GRID_COLS = 6;
const GRID_ROWS = 6;
const TOTAL_CELLS = GRID_COLS * GRID_ROWS;
const CARD_SIZE = 256;

export function WonTrophySvg({ size = 82 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 88 88">
      <Circle cx="44" cy="46" r="29" fill="#007AFF" />
      <Circle cx="44" cy="46" r="29" fill="none" stroke="#BAE6FD" strokeWidth="2" />
      {/* Confetti accents */}
      <Path d="M16 20 L22 14 L25 23 Z" fill="#F43F5E" />
      <Path d="M72 20 L66 14 L63 23 Z" fill="#8B5CF6" />
      <Circle cx="44" cy="10" r="2.2" fill="#EC4899" />
      <Circle cx="36" cy="13" r="1.8" fill="#0EA5E9" />
      <Circle cx="52" cy="12" r="2" fill="#F59E0B" />
      <Circle cx="28" cy="17" r="1.6" fill="#10B981" />
      <Circle cx="60" cy="16" r="1.6" fill="#6366F1" />
      {/* Trophy cup */}
      <Path
        d="M32 32 H56 V41 C56 48 51 53 44 53 C37 53 32 48 32 41 Z"
        fill="#FACC15"
      />
      <Path
        d="M32 35 H26 C26 42 29 45 33 45"
        fill="none"
        stroke="#FACC15"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <Path
        d="M56 35 H62 C62 42 59 45 55 45"
        fill="none"
        stroke="#FACC15"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <Rect x="41.5" y="52" width="5" height="6" fill="#EAB308" />
      <Rect x="36" y="58" width="16" height="4" rx="2" fill="#FDE047" />
      <SvgText
        x="44"
        y="44"
        textAnchor="middle"
        fontSize="12"
        fontWeight="900"
        fill="#92400E"
      >
        €
      </SvgText>
    </Svg>
  );
}

const CONFETTI_PIECES = [
  { dx: -95, dy: -110, rot: '-35deg', color: '#007AFF', size: 10 },
  { dx: 92, dy: -105, rot: '40deg', color: '#FACC15', size: 11 },
  { dx: -68, dy: -132, rot: '25deg', color: '#10B981', size: 9 },
  { dx: 64, dy: -128, rot: '-25deg', color: '#F43F5E', size: 10 },
  { dx: -110, dy: -42, rot: '50deg', color: '#38BDF8', size: 9 },
  { dx: 112, dy: -46, rot: '-45deg', color: '#8B5CF6', size: 10 },
  { dx: 0, dy: -145, rot: '15deg', color: '#FB923C', size: 11 },
  { dx: -44, dy: 88, rot: '-20deg', color: '#0EA5E9', size: 8 },
  { dx: 48, dy: 92, rot: '30deg', color: '#F59E0B', size: 9 },
];

export default function ScratchCardModal({ visible, card, onClose, onClaimReward, isDark }) {
  const [scratchedMap, setScratchedMap] = useState(() => new Set());
  const [revealed, setRevealed] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const claimedRef = useRef(false);
  const lastHapticTickRef = useRef(0);

  const trophyScale = useRef(new Animated.Value(0.4)).current;
  const confettiAnim = useRef(new Animated.Value(0)).current;
  const foilOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (visible && card) {
      setScratchedMap(new Set());
      setRevealed(false);
      setClaiming(false);
      claimedRef.current = false;
      trophyScale.setValue(0.4);
      confettiAnim.setValue(0);
      foilOpacity.setValue(1);
    }
  }, [visible, card?.id, trophyScale, confettiAnim, foilOpacity]);

  const triggerReveal = async () => {
    if (claimedRef.current || !card) return;
    claimedRef.current = true;
    setRevealed(true);
    setClaiming(true);
    haptic.success();

    Animated.parallel([
      Animated.timing(foilOpacity, {
        toValue: 0,
        duration: 280,
        useNativeDriver: true,
      }),
      Animated.spring(trophyScale, {
        toValue: 1,
        friction: 4,
        tension: 85,
        useNativeDriver: true,
      }),
      Animated.timing(confettiAnim, {
        toValue: 1,
        duration: 850,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    try {
      await onClaimReward?.(card.id);
    } finally {
      setClaiming(false);
    }
  };

  const markPointScratched = (locX, locY) => {
    if (claimedRef.current) return;
    const col = Math.floor((locX / CARD_SIZE) * GRID_COLS);
    const row = Math.floor((locY / CARD_SIZE) * GRID_ROWS);
    if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return;

    const now = Date.now();
    if (now - lastHapticTickRef.current > 65) {
      lastHapticTickRef.current = now;
      haptic.selection();
    }

    setScratchedMap((prev) => {
      const next = new Set(prev);
      for (let dc = -1; dc <= 1; dc += 1) {
        for (let dr = -1; dr <= 1; dr += 1) {
          if (Math.abs(dc) + Math.abs(dr) <= 1) {
            const c = col + dc;
            const r = row + dr;
            if (c >= 0 && c < GRID_COLS && r >= 0 && r < GRID_ROWS) {
              next.add(`${r}-${c}`);
            }
          }
        }
      }
      if (next.size >= Math.ceil(TOTAL_CELLS * 0.45)) {
        setTimeout(() => triggerReveal(), 30);
      }
      return next;
    });
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          markPointScratched(locationX, locationY);
        },
        onPanResponderMove: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          markPointScratched(locationX, locationY);
        },
      }),
    [card?.id]
  );

  if (!card) return null;

  const pct = Math.min(100, Math.round((scratchedMap.size / TOTAL_CELLS) * 100));
  const sheetBg = isDark ? '#141B2D' : '#FFFFFF';
  const txt = isDark ? '#F8FAFC' : '#0F172A';
  const muted = isDark ? '#94A3B8' : '#64748B';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.dialog, { backgroundColor: sheetBg }]}>
          <View style={styles.topRow}>
            <View>
              <Text style={[styles.title, { color: txt }]}>Scratch &amp; Win Reward</Text>
              <Text style={[styles.sub, { color: muted }]}>
                Order {card.orderId} • {card.shopName} ({card.percent}% Cashback)
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                haptic.light();
                onClose();
              }}
              style={[styles.closeBtn, isDark && { backgroundColor: '#1E293B' }]}
            >
              <X size={18} color={muted} />
            </TouchableOpacity>
          </View>

          <View style={styles.cardStage}>
            {/* Reward underneath */}
            <View style={[styles.rewardBase, isDark && { backgroundColor: '#1E293B' }]}>
              {revealed &&
                CONFETTI_PIECES.map((p, idx) => (
                  <Animated.View
                    key={idx}
                    pointerEvents="none"
                    style={[
                      styles.confettiPiece,
                      {
                        width: p.size,
                        height: p.size * 0.6,
                        backgroundColor: p.color,
                        opacity: confettiAnim.interpolate({
                          inputRange: [0, 0.2, 1],
                          outputRange: [0, 1, 0],
                        }),
                        transform: [
                          {
                            translateX: confettiAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0, p.dx],
                            }),
                          },
                          {
                            translateY: confettiAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0, p.dy],
                            }),
                          },
                          { rotate: p.rot },
                          {
                            scale: confettiAnim.interpolate({
                              inputRange: [0, 0.4, 1],
                              outputRange: [0.4, 1.2, 0.8],
                            }),
                          },
                        ],
                      },
                    ]}
                  />
                ))}

              <Animated.View style={{ transform: [{ scale: revealed ? trophyScale : 1 }] }}>
                <WonTrophySvg size={94} />
              </Animated.View>
              <Text style={[styles.wonLabel, { color: muted }]}>
                {revealed ? 'Congratulations! You won' : 'Keep scratching...'}
              </Text>
              <Text style={[styles.wonAmount, { color: '#007AFF' }]}>
                €{Number(card.rewardAmount || 0).toFixed(2)}
              </Text>
              {revealed && (
                <View style={styles.creditedPill}>
                  <Text style={styles.creditedText}>
                    {claiming ? 'Crediting Wallet...' : '✓ Added to zu Wallet'}
                  </Text>
                </View>
              )}
            </View>

            {/* Interactive Foil Overlay */}
            {!revealed && (
              <Animated.View
                style={[styles.foilWrap, { opacity: foilOpacity }]}
                {...panResponder.panHandlers}
              >
                <View style={styles.foilGrid} pointerEvents="none">
                  {Array.from({ length: GRID_ROWS }).map((_, r) =>
                    Array.from({ length: GRID_COLS }).map((__, c) => {
                      const key = `${r}-${c}`;
                      const cleared = scratchedMap.has(key);
                      return (
                        <View
                          key={key}
                          style={[
                            styles.foilCell,
                            {
                              opacity: cleared ? 0 : 1,
                              backgroundColor: (r + c) % 2 === 0 ? '#007AFF' : '#0EA5E9',
                            },
                          ]}
                        />
                      );
                    })
                  )}
                </View>

                <View style={styles.foilOverlayBadge} pointerEvents="none">
                  <Sparkles size={26} color="#FEF08A" />
                  <Text style={styles.foilBadgeTitle}>RUB HERE TO SCRATCH</Text>
                  <Text style={styles.foilBadgeSub}>{pct}% revealed</Text>
                </View>
              </Animated.View>
            )}
          </View>

          {!revealed ? (
            <View style={styles.hintRow}>
              <Text style={[styles.hintText, { color: muted }]}>
                Swipe across the blue foil card above to unlock your cashback
              </Text>
              {pct >= 10 && (
                <TouchableOpacity style={styles.quickRevealBtn} onPress={triggerReveal}>
                  <Text style={styles.quickRevealText}>Finish Scratching</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <TouchableOpacity
              style={styles.doneBtn}
              onPress={() => {
                haptic.light();
                onClose();
              }}
            >
              <Text style={styles.doneBtnText}>Awesome! Back to Wallet</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.70)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  dialog: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 26,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 14,
  },
  topRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  title: { fontSize: 18, fontWeight: '900' },
  sub: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardStage: {
    width: CARD_SIZE,
    height: CARD_SIZE,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 2,
    borderColor: '#BAE6FD',
  },
  rewardBase: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  confettiPiece: {
    position: 'absolute',
    borderRadius: 3,
  },
  wonLabel: { fontSize: 14, fontWeight: '700', marginTop: 8 },
  wonAmount: { fontSize: 34, fontWeight: '900', marginTop: 2 },
  creditedPill: {
    marginTop: 10,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  creditedText: { color: '#15803D', fontWeight: '800', fontSize: 12 },
  foilWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  foilGrid: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  foilCell: {
    width: `${100 / GRID_COLS}%`,
    height: `${100 / GRID_ROWS}%`,
  },
  foilOverlayBadge: {
    backgroundColor: 'rgba(15, 23, 42, 0.36)',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.42)',
  },
  foilBadgeTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 13,
    letterSpacing: 0.6,
    marginTop: 6,
  },
  foilBadgeSub: {
    color: '#E0F2FE',
    fontWeight: '700',
    fontSize: 11,
    marginTop: 2,
  },
  hintRow: { marginTop: 14, alignItems: 'center', gap: 10 },
  hintText: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
  quickRevealBtn: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  quickRevealText: { color: '#0284C7', fontWeight: '800', fontSize: 12 },
  doneBtn: {
    marginTop: 16,
    width: '100%',
    backgroundColor: '#007AFF',
    paddingVertical: 13,
    borderRadius: 999,
    alignItems: 'center',
    borderWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.6)',
    borderColor: '#38BDF8',
  },
  doneBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
});
