import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Gamepad2, Gift, Sparkles } from 'lucide-react-native';
import { useApp } from '../src/context/AppContext';
import { haptic } from '../src/utils/haptics';

const REWARDS = [
  { label: '50% OFF Coupon: ZU50', code: 'ZU50', bonus: 0 },
  { label: 'Flat €2 OFF: SAVE2', code: 'SAVE2', bonus: 0 },
  { label: 'Free Delivery: FREEDEL', code: 'FREEDEL', bonus: 0 },
  { label: '+€1.50 Wallet Bonus!', code: '', bonus: 1.5 },
];

export default function GamesScreen() {
  const { user, setUser, setAppliedCoupon } = useApp();
  const [spinning, setSpinning] = useState(false);
  const [reward, setReward] = useState(null);

  const handleSpin = () => {
    if (spinning) return;
    haptic.medium();
    setSpinning(true);
    setReward(null);

    setTimeout(async () => {
      const picked = REWARDS[Math.floor(Math.random() * REWARDS.length)];
      setSpinning(false);
      setReward(picked);
      haptic.success();

      if (picked.code) {
        setAppliedCoupon(picked.code);
      }

      if (picked.bonus > 0 && user) {
        await setUser({
          ...user,
          walletBalance: Number(user.walletBalance || 0) + picked.bonus,
          walletHistory: [
            {
              id: `w-game-${Date.now()}`,
              title: 'zu Games Spin & Win Reward',
              amount: picked.bonus,
              type: 'credit',
              date: new Date().toISOString(),
            },
            ...(user.walletHistory || []),
          ],
        });
      }
    }, 1200);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.container}>
        <View style={styles.card}>
          <View style={styles.wheel}>
            <Gamepad2 size={46} color="#fff" />
          </View>
          <Text style={styles.title}>zu Spin & Win</Text>
          <Text style={styles.sub}>
            Play daily to win discount coupons & instant zu Wallet cash!
          </Text>

          <TouchableOpacity style={styles.spinBtn} onPress={handleSpin} disabled={spinning}>
            <Sparkles size={18} color="#fff" />
            <Text style={styles.spinBtnText}>
              {spinning ? 'Spinning the Wheel...' : 'Spin & Win Reward'}
            </Text>
          </TouchableOpacity>

          {reward && (
            <View style={styles.rewardBox}>
              <Gift size={22} color="#047857" />
              <Text style={styles.rewardTitle}>{reward.label}</Text>
              {!!reward.code && (
                <Text style={styles.rewardSub}>
                  Code {reward.code} has been auto-applied to your Cart!
                </Text>
              )}
            </View>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8fafc' },
  container: { flex: 1, padding: 18, justifyContent: 'center' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  wheel: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  title: { fontSize: 22, fontWeight: '900', color: '#0f172a', marginBottom: 6 },
  sub: { textAlign: 'center', color: '#64748b', fontSize: 13, marginBottom: 22 },
  spinBtn: {
    backgroundColor: 'rgba(0, 122, 255, 0.92)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.7)',
    borderColor: 'rgba(56, 189, 248, 0.48)',
    paddingHorizontal: 26,
    paddingVertical: 15,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  spinBtnText: { color: '#fff', fontWeight: '900', fontSize: 15 },
  rewardBox: {
    marginTop: 22,
    backgroundColor: '#dcfce7',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    width: '100%',
  },
  rewardTitle: { fontSize: 17, fontWeight: '900', color: '#047857', marginTop: 6 },
  rewardSub: { fontSize: 12, color: '#065f46', marginTop: 4, textAlign: 'center' },
});
