import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Send } from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';
import { mobileApi } from '../../src/services/api';
import { getTrackerStepIndex } from '../../src/components/BottomOrderTracker';

const STEPS = ['Preparing', 'Ready', 'Pickup', 'Flying', 'Delivered'];

export default function OrderTrackerScreen() {
  const { id } = useLocalSearchParams();
  const { orders, setOrders, user } = useApp();
  const [thread, setThread] = useState('customer');
  const [message, setMessage] = useState('');

  const order = orders.find((o) => o.id === id) || orders[0];
  if (!order) {
    return (
      <View style={styles.empty}>
        <Text style={{ fontWeight: '800', color: '#64748b' }}>Order not found</Text>
      </View>
    );
  }

  const currentStep = getTrackerStepIndex(order.status);
  const messages = order.chatThreads?.[thread] || [];

  const sendMessage = async () => {
    const txt = message.trim();
    if (!txt) return;
    setMessage('');

    const newMsg = {
      id: `m-${Date.now()}`,
      sender: user?.name || 'Customer',
      text: txt,
      timestamp: new Date().toISOString(),
    };

    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? {
              ...o,
              chatThreads: {
                ...(o.chatThreads || {}),
                [thread]: [...(o.chatThreads?.[thread] || []), newMsg],
              },
            }
          : o
      )
    );

    try {
      await mobileApi.orders.sendChat(order.id, thread, txt, user?.name || 'Customer');
    } catch {
      // keep local optimistic message
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
      <View style={styles.card}>
        <Text style={styles.orderId}>Order {order.id}</Text>
        <Text style={styles.shop}>{order.shopName}</Text>
        <Text style={styles.status}>Status: {order.status}</Text>

        <View style={styles.stepsRow}>
          {STEPS.map((step, idx) => {
            const active = idx <= currentStep;
            return (
              <View key={step} style={styles.stepCol}>
                <View style={[styles.stepDot, active && styles.stepDotActive]} />
                <Text style={[styles.stepText, active && styles.stepTextActive]}>{step}</Text>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.secTitle}>Order Summary</Text>
        {(order.items || []).map((it, idx) => (
          <View key={idx} style={styles.itemRow}>
            <Text style={styles.itemName}>
              {it.qty}x {it.name}
            </Text>
            <Text style={styles.itemPrice}>€{(Number(it.price) * it.qty).toFixed(2)}</Text>
          </View>
        ))}
        <View style={styles.divider} />
        <View style={styles.itemRow}>
          <Text style={styles.totalLabel}>Total Paid ({order.paymentMethod || 'COD'})</Text>
          <Text style={styles.totalVal}>€{Number(order.total || 0).toFixed(2)}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.secTitle}>Live Order Chat</Text>
        <View style={styles.threadTabs}>
          {[
            { id: 'customer', label: 'Support' },
            { id: 'shop', label: 'Kitchen' },
            { id: 'boy', label: 'Rider' },
          ].map((t) => (
            <TouchableOpacity
              key={t.id}
              style={[styles.threadTab, thread === t.id && styles.threadTabActive]}
              onPress={() => setThread(t.id)}
            >
              <Text style={[styles.threadText, thread === t.id && { color: '#fff' }]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.chatBox}>
          {messages.length === 0 ? (
            <Text style={styles.noMsg}>No messages yet. Say hello!</Text>
          ) : (
            messages.map((m) => (
              <View key={m.id} style={styles.msgBubble}>
                <Text style={styles.msgSender}>{m.sender}</Text>
                <Text style={styles.msgText}>{m.text}</Text>
              </View>
            ))
          )}
        </View>

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder={`Message ${thread}...`}
            value={message}
            onChangeText={setMessage}
            onSubmitEditing={sendMessage}
          />
          <TouchableOpacity style={styles.sendBtn} onPress={sendMessage}>
            <Send size={16} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  orderId: { fontSize: 18, fontWeight: '900', color: '#0f172a' },
  shop: { fontSize: 14, color: '#64748b', marginTop: 2 },
  status: { fontSize: 14, fontWeight: '800', color: '#0284c7', marginTop: 6 },
  stepsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  stepCol: { alignItems: 'center', flex: 1 },
  stepDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#cbd5e1', marginBottom: 4 },
  stepDotActive: { backgroundColor: '#0284c7' },
  stepText: { fontSize: 10, fontWeight: '700', color: '#94a3b8' },
  stepTextActive: { color: '#0284c7' },
  secTitle: { fontSize: 15, fontWeight: '900', color: '#0f172a', marginBottom: 10 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  itemName: { fontSize: 13, color: '#334155', flex: 1 },
  itemPrice: { fontSize: 13, fontWeight: '700', color: '#0f172a' },
  divider: { height: 1, backgroundColor: '#e2e8f0', marginVertical: 8 },
  totalLabel: { fontSize: 14, fontWeight: '800', color: '#0f172a' },
  totalVal: { fontSize: 15, fontWeight: '900', color: '#0284c7' },
  threadTabs: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  threadTab: { flex: 1, paddingVertical: 8, borderRadius: 10, backgroundColor: '#f1f5f9', alignItems: 'center' },
  threadTabActive: { backgroundColor: '#0284c7' },
  threadText: { fontWeight: '800', fontSize: 12, color: '#475569' },
  chatBox: { backgroundColor: '#f8fafc', borderRadius: 12, padding: 12, minHeight: 110, marginBottom: 10 },
  noMsg: { color: '#94a3b8', fontSize: 12, textAlign: 'center', marginTop: 32 },
  msgBubble: { backgroundColor: '#e0f2fe', padding: 9, borderRadius: 10, marginBottom: 6 },
  msgSender: { fontSize: 10, fontWeight: '800', color: '#0369a1' },
  msgText: { fontSize: 13, color: '#0f172a', marginTop: 2 },
  inputRow: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  sendBtn: {
    width: 42,
    borderRadius: 10,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
