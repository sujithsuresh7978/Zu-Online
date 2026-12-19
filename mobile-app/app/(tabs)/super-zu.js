import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Bot, Send, Sparkles } from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';
import { haptic } from '../../src/utils/haptics';

const QUICK_PROMPTS = [
  'Best Biryani near me',
  'Show €2 Deals',
  'Which shops are open?',
  'Track my last order',
  'Any coupon codes?',
  'Check my Wallet',
];

export default function SuperZuScreen() {
  const router = useRouter();
  const { user, shops, foodItems, orders, coupons } = useApp();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'bot',
      text: 'Hi! I am Super Zu, your smart assistant on zu online. Ask me about restaurants, Biryani, Mandhi, €2 deals, coupons, or your orders!',
      links: [],
    },
  ]);

  const buildReply = (query) => {
    const q = query.toLowerCase();
    const openShops = shops.filter((s) => s.isOpen);

    if (q.includes('wallet') || q.includes('balance')) {
      return {
        text: `Your current zu Wallet balance is €${Number(user?.walletBalance || 0).toFixed(2)}. You can apply it directly during Checkout!`,
        links: [{ label: 'Open Wallet', route: '/(tabs)/profile' }],
      };
    }

    if (q.includes('order') || q.includes('track') || q.includes('status')) {
      const latest = orders[0];
      if (!latest) {
        return {
          text: 'You have not placed an order yet. Explore open restaurants in Food Delivery!',
          links: [{ label: 'Browse Food', route: '/(tabs)/food' }],
        };
      }
      return {
        text: `Latest Order ${latest.id} from ${latest.shopName} is currently "${latest.status}".`,
        links: [{ label: `Track ${latest.id}`, route: `/order/${latest.id}` }],
      };
    }

    if (q.includes('coupon') || q.includes('promo') || q.includes('offer') || q.includes('discount')) {
      const list = coupons.map((c) => `${c.code} (${c.description || c.type})`).join('\n• ');
      return {
        text: `Active promo codes on zu online:\n• ${list}`,
        links: [{ label: 'Go to Cart', route: '/cart' }],
      };
    }

    if (q.includes('2') || q.includes('deal') || q.includes('cheap')) {
      const deals = foodItems.filter((f) => f.isTwoEuro || Number(f.price) <= 2.5).slice(0, 4);
      const list = deals.map((d) => `${d.name} (€${Number(d.price).toFixed(2)})`).join(', ');
      return {
        text: deals.length ? `Top €2 & budget deals: ${list}` : 'Check Food Delivery for Top Offers!',
        links: [{ label: 'Explore Food Deals', route: '/(tabs)/food' }],
      };
    }

    if (q.includes('open') || q.includes('shop') || q.includes('restaurant')) {
      const names = openShops.slice(0, 4).map((s) => `${s.name} (${s.time})`).join(', ');
      return {
        text: `${openShops.length} shops are open right now: ${names}`,
        links: openShops.slice(0, 2).map((s) => ({ label: s.name, route: `/shop/${s.id}` })),
      };
    }

    const matchingDishes = foodItems.filter(
      (f) => f.name.toLowerCase().includes(q) || (f.category || '').toLowerCase().includes(q)
    );
    if (matchingDishes.length > 0) {
      const top = matchingDishes.slice(0, 3);
      return {
        text: `Found ${matchingDishes.length} matching dishes: ${top
          .map((d) => `${d.name} (€${Number(d.price).toFixed(2)})`)
          .join(', ')}`,
        links: [{ label: `Order from ${top[0].restaurant}`, route: `/shop/${top[0].shopId}` }],
      };
    }

    return {
      text: `I found ${openShops.length} open restaurants and ${foodItems.length} dishes on zu online. Tap Food to browse menus or ask me about coupons, orders, or Biryani!`,
      links: [{ label: 'Browse Food', route: '/(tabs)/food' }],
    };
  };

  const sendMessage = (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text) return;
    const reply = buildReply(text);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text },
      { id: `b-${Date.now() + 1}`, sender: 'bot', text: reply.text, links: reply.links },
    ]);
    if (!textOverride) setInput('');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.botBadge}>
          <Bot size={20} color="#fff" />
        </View>
        <View>
          <Text style={styles.headerTitle}>Super Zu AI</Text>
          <Text style={styles.headerSub}>Smart Food, Deals & Order Assistant</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: '#f8fafc' }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.chatList}>
          {messages.map((m) => (
            <View key={m.id} style={[styles.bubble, m.sender === 'user' ? styles.userBubble : styles.botBubble]}>
              <Text style={[styles.bubbleText, m.sender === 'user' && { color: '#fff' }]}>{m.text}</Text>
              {m.links?.length > 0 && (
                <View style={styles.linksRow}>
                  {m.links.map((lk) => (
                    <TouchableOpacity
                      key={lk.label}
                      style={styles.linkChip}
                      onPress={() => {
                        haptic.light();
                        router.push(lk.route);
                      }}
                    >
                      <Sparkles size={12} color="#0284c7" />
                      <Text style={styles.linkChipText}>{lk.label} →</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          ))}
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickRow}>
          {QUICK_PROMPTS.map((qp) => (
            <TouchableOpacity
              key={qp}
              style={styles.quickChip}
              onPress={() => {
                haptic.selection();
                sendMessage(qp);
              }}
            >
              <Text style={styles.quickText}>{qp}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Ask Super Zu anything..."
            value={input}
            onChangeText={setInput}
            onSubmitEditing={() => {
              haptic.light();
              sendMessage();
            }}
          />
          <TouchableOpacity
            style={styles.sendBtn}
            onPress={() => {
              haptic.medium();
              sendMessage();
            }}
          >
            <Send size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0284c7' },
  header: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  botBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '900' },
  headerSub: { color: '#e0f2fe', fontSize: 11 },
  chatList: { padding: 16, gap: 10 },
  bubble: { maxWidth: '86%', borderRadius: 16, padding: 13 },
  botBubble: { alignSelf: 'flex-start', backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0' },
  userBubble: { alignSelf: 'flex-end', backgroundColor: '#0284c7' },
  bubbleText: { fontSize: 14, color: '#0f172a', lineHeight: 20 },
  linksRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  linkChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  linkChipText: { color: '#0284c7', fontWeight: '800', fontSize: 12 },
  quickRow: { paddingHorizontal: 14, paddingVertical: 8, gap: 8, maxHeight: 48 },
  quickChip: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#bae6fd',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  quickText: { color: '#0284c7', fontWeight: '700', fontSize: 12 },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  input: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
