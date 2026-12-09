import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  Copy,
  Gamepad2,
  Gift,
  Globe,
  Headphones,
  LogOut,
  MapPin,
  Package,
  Star,
  Trash2,
  User,
  Wallet,
} from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';

export default function ProfileScreen() {
  const router = useRouter();
  const {
    user,
    setUser,
    logout,
    location,
    setEditingLocation,
    orders,
    deleteCustomerOrder,
    shops,
    supportTickets,
    addSupportTicket,
    reviews,
    addReview,
    language,
    setLanguage,
  } = useApp();

  const [view, setView] = useState('menu'); // 'menu' | 'edit' | 'orders' | 'wallet' | 'refer' | 'support' | 'reviews'
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [idPassport, setIdPassport] = useState(user?.idPassportNumber || '');

  const [supportSubject, setSupportSubject] = useState('');
  const [supportMsg, setSupportMsg] = useState('');

  const [reviewShopId, setReviewShopId] = useState(shops[0]?.id || '');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const visibleOrders = orders.filter((o) => !o.customerHidden);
  const notificationsOn = user?.notificationsEnabled !== false;
  const referralCode = `ZU-${(user?.name || 'MALTA').replace(/\s+/g, '').slice(0, 5).toUpperCase()}25`;

  const saveProfile = async () => {
    await setUser({
      ...user,
      name: name.trim() || user?.name,
      email: email.trim(),
      phone: phone.trim(),
      idPassportNumber: idPassport.trim(),
    });
    Alert.alert('Saved', 'Your profile details have been updated.');
    setView('menu');
  };

  const renderSubHeader = (title) => (
    <View style={styles.subHeader}>
      <TouchableOpacity style={styles.backBtn} onPress={() => setView('menu')}>
        <ArrowLeft size={18} color="#fff" />
      </TouchableOpacity>
      <Text style={styles.subHeaderTitle}>{title}</Text>
    </View>
  );

  if (view === 'edit') {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        {renderSubHeader('Edit Personal Details')}
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          <View style={styles.card}>
            <Text style={styles.label}>Full Name</Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Your Name" />
            <Text style={styles.label}>Phone Number</Text>
            <TextInput style={styles.input} value={phone} onChangeText={setPhone} placeholder="+356 ..." />
            <Text style={styles.label}>Email Address</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="email@example.com"
              autoCapitalize="none"
            />
            <Text style={styles.label}>ID / Passport Number (Optional)</Text>
            <TextInput
              style={styles.input}
              value={idPassport}
              onChangeText={setIdPassport}
              placeholder="ID or Passport"
            />
            <TouchableOpacity style={styles.primaryBtn} onPress={saveProfile}>
              <Text style={styles.primaryBtnText}>Save Changes</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (view === 'orders') {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        {renderSubHeader(`My Orders (${visibleOrders.length})`)}
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          {visibleOrders.length === 0 ? (
            <View style={styles.card}>
              <Text style={{ textAlign: 'center', color: '#64748b', fontWeight: '700' }}>
                No orders yet. Explore Food to place your first order!
              </Text>
            </View>
          ) : (
            visibleOrders.map((ord) => (
              <TouchableOpacity
                key={ord.id}
                style={styles.orderCard}
                onPress={() => router.push(`/order/${ord.id}`)}
              >
                <View style={styles.orderTop}>
                  <Text style={styles.orderId}>{ord.id}</Text>
                  <View style={styles.statusPill}>
                    <Text style={styles.statusPillText}>{ord.status}</Text>
                  </View>
                </View>
                <Text style={styles.orderShop}>{ord.shopName}</Text>
                <View style={styles.orderBottom}>
                  <Text style={styles.orderTotal}>€{Number(ord.total || 0).toFixed(2)}</Text>
                  <TouchableOpacity
                    onPress={() => deleteCustomerOrder(ord.id)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                  >
                    <Trash2 size={14} color="#ef4444" />
                    <Text style={{ color: '#ef4444', fontSize: 12, fontWeight: '700' }}>Remove</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (view === 'wallet') {
    const history = user?.walletHistory || [];
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        {renderSubHeader('zu Wallet')}
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          <View style={styles.walletHero}>
            <Text style={styles.walletHeroLabel}>Available Balance</Text>
            <Text style={styles.walletHeroVal}>€{Number(user?.walletBalance || 0).toFixed(2)}</Text>
            <Text style={styles.walletHeroSub}>Apply directly at Checkout or win more in Spin & Win!</Text>
          </View>
          <Text style={styles.secTitle}>Recent Transactions</Text>
          {history.length === 0 ? (
            <View style={styles.card}>
              <Text style={{ color: '#64748b' }}>No wallet transactions yet.</Text>
            </View>
          ) : (
            history.map((tx) => (
              <View key={tx.id} style={styles.txRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.txTitle}>{tx.title}</Text>
                  <Text style={styles.txDate}>{new Date(tx.date).toLocaleDateString()}</Text>
                </View>
                <Text style={[styles.txAmt, tx.type === 'debit' && { color: '#dc2626' }]}>
                  {tx.type === 'debit' ? '-' : '+'}€{Number(tx.amount).toFixed(2)}
                </Text>
              </View>
            ))
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (view === 'refer') {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        {renderSubHeader('Refer & Earn')}
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          <View style={[styles.card, { alignItems: 'center' }]}>
            <Gift size={42} color="#0284c7" />
            <Text style={[styles.secTitle, { marginTop: 12 }]}>Invite Friends, Earn €5.00</Text>
            <Text style={{ textAlign: 'center', color: '#64748b', fontSize: 13, marginBottom: 16 }}>
              Share your referral code with friends in Malta. They get €5 off their first order and you earn €5 zu Wallet credit!
            </Text>
            <View style={styles.refBox}>
              <Text style={styles.refCode}>{referralCode}</Text>
              <TouchableOpacity
                style={styles.copyBtn}
                onPress={() => Alert.alert('Copied', `Referral code ${referralCode} ready to share!`)}
              >
                <Copy size={15} color="#fff" />
                <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>Share</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (view === 'support') {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        {renderSubHeader('Help & Support')}
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          <View style={styles.card}>
            <Text style={styles.secTitle}>Submit a Support Ticket</Text>
            <TextInput
              style={styles.input}
              placeholder="Subject (e.g., Missing item, Delivery delay)"
              value={supportSubject}
              onChangeText={setSupportSubject}
            />
            <TextInput
              style={[styles.input, { height: 90, textAlignVertical: 'top' }]}
              placeholder="Describe your issue..."
              multiline
              value={supportMsg}
              onChangeText={setSupportMsg}
            />
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => {
                if (!supportSubject.trim() || !supportMsg.trim()) return;
                addSupportTicket({ subject: supportSubject.trim(), message: supportMsg.trim() });
                setSupportSubject('');
                setSupportMsg('');
                Alert.alert('Submitted', 'Our Malta support team will reply shortly.');
              }}
            >
              <Text style={styles.primaryBtnText}>Send Ticket</Text>
            </TouchableOpacity>
          </View>

          {supportTickets.map((t) => (
            <View key={t.id} style={styles.card}>
              <View style={styles.orderTop}>
                <Text style={styles.orderId}>{t.id} • {t.subject}</Text>
                <Text style={{ color: '#0284c7', fontWeight: '800', fontSize: 12 }}>{t.status}</Text>
              </View>
              <Text style={{ color: '#475569', fontSize: 13, marginTop: 4 }}>{t.message}</Text>
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (view === 'reviews') {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        {renderSubHeader('Rate & Reviews')}
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          <View style={styles.card}>
            <Text style={styles.secTitle}>Rate a Partner Shop</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {shops.slice(0, 6).map((s) => (
                <TouchableOpacity
                  key={s.id}
                  style={[styles.shopChip, reviewShopId === s.id && styles.shopChipActive]}
                  onPress={() => setReviewShopId(s.id)}
                >
                  <Text style={[styles.shopChipText, reviewShopId === s.id && { color: '#fff' }]}>{s.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <TouchableOpacity key={n} onPress={() => setReviewRating(n)}>
                  <Star size={26} color="#f59e0b" fill={n <= reviewRating ? '#f59e0b' : 'transparent'} />
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={styles.input}
              placeholder="Write your review..."
              value={reviewComment}
              onChangeText={setReviewComment}
            />
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => {
                if (!reviewComment.trim()) return;
                const shop = shops.find((s) => s.id === reviewShopId);
                addReview({
                  shopId: reviewShopId,
                  shopName: shop?.name || 'Partner Shop',
                  rating: reviewRating,
                  comment: reviewComment.trim(),
                });
                setReviewComment('');
                Alert.alert('Thank you!', 'Your review has been posted.');
              }}
            >
              <Text style={styles.primaryBtnText}>Submit Review</Text>
            </TouchableOpacity>
          </View>

          {reviews.map((r) => (
            <View key={r.id} style={styles.card}>
              <Text style={{ fontWeight: '800', color: '#0f172a' }}>
                {r.shopName} • ⭐ {r.rating}/5
              </Text>
              <Text style={{ color: '#475569', fontSize: 13, marginTop: 4 }}>{r.comment}</Text>
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  const menuRows = [
    { icon: Package, label: 'My Orders', badge: `${visibleOrders.length}`, onPress: () => setView('orders') },
    { icon: Wallet, label: 'zu Wallet', badge: `€${Number(user?.walletBalance || 0).toFixed(2)}`, onPress: () => setView('wallet') },
    { icon: Gamepad2, label: 'zu Spin & Win', badge: 'Play', onPress: () => router.push('/games') },
    { icon: Gift, label: 'Refer & Earn', badge: '€5', onPress: () => setView('refer') },
    { icon: MapPin, label: 'Delivery Location', sub: location.label, onPress: () => setEditingLocation(true) },
    { icon: Headphones, label: 'Help & Support', onPress: () => setView('support') },
    { icon: Star, label: 'Rate & Reviews', onPress: () => setView('reviews') },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topHeader}>
        <Text style={styles.topHeaderTitle}>My Profile</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {/* User Summary Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(user?.name || 'Z')[0].toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.userName}>{user?.name || 'Zu Customer'}</Text>
            <Text style={styles.userSub}>{user?.phone || user?.email || user?.contact}</Text>
          </View>
          <TouchableOpacity style={styles.editPill} onPress={() => setView('edit')}>
            <User size={13} color="#0284c7" />
            <Text style={styles.editPillText}>Edit</Text>
          </TouchableOpacity>
        </View>

        {/* Menu List */}
        <View style={styles.menuCard}>
          {menuRows.map((row, idx) => {
            const Icon = row.icon;
            return (
              <TouchableOpacity
                key={row.label}
                style={[styles.menuRow, idx < menuRows.length - 1 && styles.menuBorder]}
                onPress={row.onPress}
              >
                <View style={styles.menuIconBox}>
                  <Icon size={18} color="#0284c7" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.menuLabel}>{row.label}</Text>
                  {!!row.sub && (
                    <Text style={styles.menuSub} numberOfLines={1}>
                      {row.sub}
                    </Text>
                  )}
                </View>
                {!!row.badge && (
                  <View style={styles.menuBadge}>
                    <Text style={styles.menuBadgeText}>{row.badge}</Text>
                  </View>
                )}
                <ChevronRight size={17} color="#94a3b8" />
              </TouchableOpacity>
            );
          })}

          <View style={[styles.menuRow, { borderTopWidth: 1, borderTopColor: '#f1f5f9' }]}>
            <View style={styles.menuIconBox}>
              <Globe size={18} color="#0284c7" />
            </View>
            <Text style={[styles.menuLabel, { flex: 1 }]}>App Language</Text>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {[
                { id: 'en', label: 'EN' },
                { id: 'ml', label: 'ML (മലയാളം)' },
              ].map((lang) => {
                const active = language === lang.id;
                return (
                  <TouchableOpacity
                    key={lang.id}
                    onPress={() => setLanguage(lang.id)}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 999,
                      backgroundColor: active ? '#0284c7' : '#f1f5f9',
                    }}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '800', color: active ? '#fff' : '#475569' }}>
                      {lang.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={[styles.menuRow, { borderTopWidth: 1, borderTopColor: '#f1f5f9' }]}>
            <View style={styles.menuIconBox}>
              <Bell size={18} color="#0284c7" />
            </View>
            <Text style={[styles.menuLabel, { flex: 1 }]}>Order Notifications</Text>
            <Switch
              value={notificationsOn}
              onValueChange={(val) => setUser({ ...user, notificationsEnabled: val })}
              trackColor={{ false: '#cbd5e1', true: '#7dd3fc' }}
              thumbColor={notificationsOn ? '#0284c7' : '#f8fafc'}
            />
          </View>
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <LogOut size={17} color="#dc2626" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0284c7' },
  topHeader: { backgroundColor: '#0284c7', paddingHorizontal: 16, paddingVertical: 14 },
  topHeaderTitle: { color: '#fff', fontSize: 20, fontWeight: '900' },
  subHeader: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: { padding: 4 },
  subHeaderTitle: { color: '#fff', fontSize: 18, fontWeight: '900' },
  scroll: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 16, paddingBottom: 40 },
  profileCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontSize: 22, fontWeight: '900' },
  userName: { fontSize: 17, fontWeight: '900', color: '#0f172a' },
  userSub: { fontSize: 12, color: '#64748b', marginTop: 2 },
  editPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  editPillText: { color: '#0284c7', fontWeight: '800', fontSize: 12 },
  menuCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
    marginBottom: 16,
  },
  menuRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  menuBorder: { borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  menuIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#f0f9ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: { fontSize: 14, fontWeight: '800', color: '#0f172a' },
  menuSub: { fontSize: 11, color: '#64748b', marginTop: 1 },
  menuBadge: { backgroundColor: '#e0f2fe', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  menuBadgeText: { color: '#0284c7', fontSize: 11, fontWeight: '800' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    paddingVertical: 14,
    borderRadius: 14,
  },
  logoutText: { color: '#dc2626', fontWeight: '900', fontSize: 15 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  label: { fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    padding: 11,
    marginBottom: 12,
    backgroundColor: '#f8fafc',
  },
  primaryBtn: { backgroundColor: '#0284c7', borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontWeight: '900', fontSize: 14 },
  secTitle: { fontSize: 16, fontWeight: '900', color: '#0f172a', marginBottom: 10 },
  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  orderTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderId: { fontWeight: '900', color: '#0f172a', fontSize: 14 },
  statusPill: { backgroundColor: '#e0f2fe', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  statusPillText: { color: '#0284c7', fontWeight: '800', fontSize: 11 },
  orderShop: { color: '#64748b', fontSize: 13, marginTop: 4 },
  orderBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  orderTotal: { fontWeight: '900', color: '#0f172a', fontSize: 15 },
  walletHero: { backgroundColor: '#0284c7', borderRadius: 18, padding: 20, marginBottom: 16 },
  walletHeroLabel: { color: '#bae6fd', fontSize: 12, fontWeight: '700' },
  walletHeroVal: { color: '#fff', fontSize: 32, fontWeight: '900', marginTop: 4 },
  walletHeroSub: { color: '#e0f2fe', fontSize: 12, marginTop: 6 },
  txRow: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 13,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  txTitle: { fontWeight: '800', color: '#0f172a', fontSize: 13 },
  txDate: { fontSize: 11, color: '#64748b', marginTop: 2 },
  txAmt: { fontWeight: '900', fontSize: 15, color: '#16a34a' },
  refBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    backgroundColor: '#f0f9ff',
    borderWidth: 1,
    borderColor: '#bae6fd',
    borderRadius: 12,
    padding: 12,
  },
  refCode: { fontSize: 17, fontWeight: '900', color: '#0284c7', letterSpacing: 1 },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0284c7',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
  },
  shopChip: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    marginRight: 8,
  },
  shopChipActive: { backgroundColor: '#0284c7' },
  shopChipText: { fontWeight: '700', fontSize: 12, color: '#334155' },
});
