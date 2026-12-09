import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AlertTriangle } from 'lucide-react-native';
import { useApp } from '../context/AppContext';

export default function ShopSwitchModal() {
  const { pendingShopSwitch, confirmShopSwitch, cancelShopSwitch } = useApp();
  if (!pendingShopSwitch) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={cancelShopSwitch}>
      <View style={styles.bg}>
        <View style={styles.card}>
          <View style={styles.iconWrap}>
            <AlertTriangle size={24} color="#f59e0b" />
          </View>
          <Text style={styles.title}>Replace cart items?</Text>
          <Text style={styles.sub}>
            Your cart contains items from <Text style={{ fontWeight: '800' }}>{pendingShopSwitch.existingShopName}</Text>.
            Do you want to clear it and add items from{' '}
            <Text style={{ fontWeight: '800' }}>{pendingShopSwitch.newShopName}</Text>?
          </Text>
          <View style={styles.row}>
            <TouchableOpacity style={styles.cancelBtn} onPress={cancelShopSwitch}>
              <Text style={styles.cancelText}>Keep Current</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.confirmBtn} onPress={confirmShopSwitch}>
              <Text style={styles.confirmText}>Yes, Replace</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', padding: 24 },
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 22, alignItems: 'center' },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fef3c7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: { fontSize: 18, fontWeight: '900', color: '#0f172a', marginBottom: 8 },
  sub: { fontSize: 13, color: '#475569', textAlign: 'center', lineHeight: 19, marginBottom: 18 },
  row: { flexDirection: 'row', gap: 10, width: '100%' },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
  },
  cancelText: { fontWeight: '800', color: '#475569' },
  confirmBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#0284c7',
    alignItems: 'center',
  },
  confirmText: { fontWeight: '800', color: '#fff' },
});
