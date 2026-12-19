import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AlertTriangle } from 'lucide-react-native';
import { useApp } from '../context/AppContext';
import { haptic } from '../utils/haptics';

export default function ShopSwitchModal() {
  const { pendingShopSwitch, confirmShopSwitch, cancelShopSwitch, isDark } = useApp();
  if (!pendingShopSwitch) return null;

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={cancelShopSwitch}>
      <View style={styles.bg}>
        <View style={[styles.card, isDark && styles.cardDark]}>
          <View style={[styles.iconWrap, isDark && { backgroundColor: 'rgba(245, 158, 11, 0.2)' }]}>
            <AlertTriangle size={26} color="#F59E0B" />
          </View>
          <Text style={[styles.title, isDark && { color: '#F8FAFC' }]}>Replace cart items?</Text>
          <Text style={[styles.sub, isDark && { color: '#CBD5E1' }]}>
            Your cart contains items from <Text style={{ fontWeight: '800' }}>{pendingShopSwitch.existingShopName}</Text>.
            Do you want to clear it and add items from{' '}
            <Text style={{ fontWeight: '800' }}>{pendingShopSwitch.newShopName}</Text>?
          </Text>
          <View style={styles.row}>
            <TouchableOpacity
              style={[styles.cancelBtn, isDark && styles.cancelBtnDark]}
              onPress={() => {
                haptic.light();
                cancelShopSwitch();
              }}
              activeOpacity={0.82}
            >
              <Text style={[styles.cancelText, isDark && { color: '#E2E8F0' }]}>Keep Current</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.confirmBtn}
              onPress={() => {
                haptic.medium();
                confirmShopSwitch();
              }}
              activeOpacity={0.85}
            >
              <Text style={styles.confirmText}>Yes, Replace</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: 'rgba(2, 6, 23, 0.54)', justifyContent: 'center', padding: 24 },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: 28,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1.3,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    shadowColor: '#020617',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.28,
    shadowRadius: 26,
    elevation: 16,
  },
  cardDark: {
    backgroundColor: 'rgba(20, 26, 38, 0.94)',
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: { fontSize: 19, fontWeight: '900', color: '#0F172A', marginBottom: 8 },
  sub: { fontSize: 13.5, color: '#475569', textAlign: 'center', lineHeight: 20, marginBottom: 20 },
  row: { flexDirection: 'row', gap: 10, width: '100%' },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 999,
    backgroundColor: 'rgba(241, 245, 249, 0.85)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.95)',
    borderColor: 'rgba(203, 213, 225, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnDark: {
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  cancelText: { fontWeight: '800', color: '#334155', fontSize: 13.5 },
  confirmBtn: {
    flex: 1,
    height: 46,
    borderRadius: 999,
    backgroundColor: 'rgba(0, 122, 255, 0.92)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.72)',
    borderColor: 'rgba(56, 189, 248, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 5,
  },
  confirmText: { fontWeight: '900', color: '#FFFFFF', fontSize: 13.5 },
});
