import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowDownLeft, ArrowUpRight, CreditCard, Gamepad2, Plus, Wallet, X } from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';

export default function WalletScreen() {
  const router = useRouter();
  const { user, setUser, isDark, showDialog } = useApp();
  const [topupOpen, setTopupOpen] = useState(false);

  const bg = isDark ? '#0D0F11' : '#F8FAFC';
  const cardBg = isDark ? '#181B1F' : '#FFFFFF';
  const cardBorder = isDark ? '#2A3040' : '#E2E8F0';
  const txt = isDark ? '#F8FAFC' : '#0F172A';
  const muted = isDark ? '#9CA3AF' : '#64748B';

  const balance = Number(user?.walletBalance || 0);
  const history = user?.walletHistory || [];

  const handleAddMoney = async (amount) => {
    if (!user) return;
    await setUser({
      ...user,
      walletBalance: Number((balance + amount).toFixed(2)),
      walletHistory: [
        {
          id: `w-topup-${Date.now()}`,
          title: 'Wallet Top-up',
          amount,
          type: 'credit',
          date: new Date().toISOString(),
        },
        ...history,
      ],
    });
    setTopupOpen(false);
    showDialog({
      title: 'Money Added',
      message: `€${amount.toFixed(2)} has been credited to your zu Wallet balance.`,
      tone: 'success',
      confirmText: 'Awesome',
    });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={[styles.walletHeader, { backgroundColor: cardBg, borderColor: cardBorder }]}>
          <View style={[styles.walletIcon, isDark && { backgroundColor: '#1E293B' }]}>
            <Wallet size={30} color={isDark ? '#38bdf8' : '#0284c7'} />
          </View>
          <Text style={[styles.balanceLabel, { color: muted }]}>zu Wallet Balance</Text>
          <Text style={[styles.balanceAmount, { color: txt }]}>€{balance.toFixed(2)}</Text>
          <View style={styles.walletActions}>
            <TouchableOpacity style={styles.actionBtn} onPress={() => setTopupOpen(true)}>
              <Plus size={16} color="#FFFFFF" />
              <Text style={styles.actionText}>Add Money</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnSecondary]}
              onPress={() => router.push('/games')}
            >
              <Gamepad2 size={16} color="#0284c7" />
              <Text style={[styles.actionText, { color: '#0284c7' }]}>Spin & Win</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: txt }]}>Recent Transactions</Text>
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
          {history.length === 0 ? (
            <Text style={[styles.emptyTx, { color: muted }]}>No wallet transactions yet.</Text>
          ) : (
            history.map((tx, idx) => {
              const isDebit = tx.type === 'debit';
              return (
                <View key={tx.id || idx}>
                  {idx > 0 && <View style={[styles.divider, { backgroundColor: cardBorder }]} />}
                  <View style={styles.txRow}>
                    <View style={styles.txIcon}>
                      {isDebit ? (
                        <ArrowUpRight size={16} color="#EF4444" />
                      ) : (
                        <ArrowDownLeft size={16} color="#16A34A" />
                      )}
                    </View>
                    <View style={styles.txInfo}>
                      <Text style={[styles.txTitle, { color: txt }]}>{tx.title}</Text>
                      <Text style={[styles.txDate, { color: muted }]}>
                        {tx.date ? new Date(tx.date).toLocaleDateString() : 'Recent'}
                      </Text>
                    </View>
                    <Text style={[styles.txAmount, { color: isDebit ? '#EF4444' : '#16A34A' }]}>
                      {isDebit ? '-' : '+'}€{Number(tx.amount || 0).toFixed(2)}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </View>

        <Text style={[styles.sectionTitle, { color: txt }]}>Payment Methods</Text>
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
          <View style={styles.row}>
            <CreditCard size={22} color={isDark ? '#38bdf8' : '#0284c7'} />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={[styles.rowTitle, { color: txt }]}>Cash on Delivery (COD)</Text>
              <Text style={[styles.rowSub, { color: muted }]}>Pay when your order arrives</Text>
            </View>
            <Text style={styles.radioActive}>✓</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: cardBorder }]} />
          <View style={styles.row}>
            <Wallet size={22} color={isDark ? '#38bdf8' : '#0284c7'} />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={[styles.rowTitle, { color: txt }]}>zu Wallet Pay</Text>
              <Text style={[styles.rowSub, { color: muted }]}>Apply balance directly at checkout</Text>
            </View>
            <Text style={styles.radioActive}>✓</Text>
          </View>
        </View>
      </ScrollView>

      <Modal visible={topupOpen} transparent animationType="fade" onRequestClose={() => setTopupOpen(false)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Add Money to zu Wallet</Text>
              <TouchableOpacity onPress={() => setTopupOpen(false)}>
                <X size={20} color="#64748B" />
              </TouchableOpacity>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {[10, 25, 50].map((amt) => (
                <TouchableOpacity key={amt} style={styles.topupChip} onPress={() => handleAddMoney(amt)}>
                  <Text style={styles.topupChipText}>+€{amt}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  walletHeader: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 20,
  },
  walletIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  balanceLabel: { color: '#64748B', fontSize: 14, fontWeight: '600' },
  balanceAmount: { color: '#0F172A', fontSize: 36, fontWeight: '900', marginTop: 4 },
  walletActions: { flexDirection: 'row', gap: 12, marginTop: 18 },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(2, 132, 199, 0.90)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.68)',
    borderColor: 'rgba(56, 189, 248, 0.45)',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 4,
  },
  actionBtnSecondary: {
    backgroundColor: 'rgba(224, 242, 254, 0.80)',
    borderTopColor: 'rgba(255, 255, 255, 0.95)',
    borderColor: 'rgba(125, 211, 252, 0.55)',
    shadowColor: '#0284C7',
    shadowOpacity: 0.08,
  },
  actionText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A', marginBottom: 10 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 20,
  },
  emptyTx: { color: '#64748B', textAlign: 'center', paddingVertical: 12 },
  txRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  txIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  txInfo: { flex: 1, marginLeft: 12 },
  txTitle: { color: '#0F172A', fontWeight: '700', fontSize: 14 },
  txDate: { color: '#64748B', fontSize: 11, marginTop: 2 },
  txAmount: { fontWeight: '800', fontSize: 14 },
  divider: { height: 1, backgroundColor: '#F1F5F9', marginVertical: 8 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  rowTitle: { color: '#0F172A', fontWeight: '700', fontSize: 14 },
  rowSub: { color: '#64748B', fontSize: 12, marginTop: 1 },
  radioActive: { color: '#16A34A', fontWeight: '900', fontSize: 16 },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'center', padding: 24 },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20 },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { color: '#0F172A', fontSize: 16, fontWeight: '800' },
  topupChip: {
    flex: 1,
    backgroundColor: 'rgba(2, 132, 199, 0.90)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.65)',
    borderColor: 'rgba(56, 189, 248, 0.45)',
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
  },
  topupChipText: { color: '#fff', fontWeight: '900', fontSize: 16 },
});
