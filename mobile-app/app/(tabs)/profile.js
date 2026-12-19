import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  Clock,
  Copy,
  Gamepad2,
  Gift,
  Heart,
  LogOut,
  MapPin,
  MessageCircle,
  Moon,
  RefreshCw,
  Star,
  Sun,
  User,
  Wallet,
  XCircle,
} from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';
import { haptic } from '../../src/utils/haptics';

// TODO: Set to false before live/production release so customers don't see sync diagnostics
const SHOW_TEST_SYNC_DIAGNOSTICS = true;

function orderBelongsToUser(ord, user) {
  if (!ord || !user) return false;
  if (user.id && ord.customerId && ord.customerId === user.id) return true;
  if (user.phone && ord.customerPhone && ord.customerPhone === user.phone) return true;
  if (
    user.email &&
    ord.customerEmail &&
    String(ord.customerEmail).toLowerCase() === String(user.email).toLowerCase()
  ) {
    return true;
  }
  if (user.contact && ord.customer && ord.customer === user.contact) return true;
  const uname = String(user.name || '').trim().toLowerCase();
  const cname = String(ord.customerName || '').trim().toLowerCase();
  const isGeneric = !uname || uname === 'customer' || uname === 'zu customer' || uname === 'guest';
  if (!isGeneric && !user.phone && !user.email && !user.contact && uname === cname) return true;
  return false;
}

export default function ProfileScreen() {
  const router = useRouter();
  const {
    user,
    setUser,
    logout,
    location,
    setEditingLocation,
    orders,
    cancelCustomerOrder,
    shops,
    foodCategories,
    favShopIds,
    toggleFavShop,
    supportTickets,
    addSupportTicket,
    reviews,
    addReview,
    refreshAll,
    refreshOrdersOnly,
    backendOnline,
    syncSource,
    apiBaseUrl,
    loading,
    themeMode,
    setThemeMode,
    isDark,
    showDialog,
  } = useApp();

  const [view, setView] = useState('menu'); // 'menu' | 'edit' | 'orders' | 'favorites' | 'refer' | 'support' | 'reviews'
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [idPassport, setIdPassport] = useState(user?.idPassportNumber || '');

  const [supportSubject, setSupportSubject] = useState('');
  const [supportMsg, setSupportMsg] = useState('');

  const [reviewShopId, setReviewShopId] = useState(shops[0]?.id || '');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  // Intercept Android hardware back inside Profile sub-views so Back returns to Profile menu instead of Home tab
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (view !== 'menu') {
          haptic.light();
          setView('menu');
          return true;
        }
        return false;
      };
      const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => sub.remove();
    }, [view])
  );

  const visibleOrders = React.useMemo(() => {
    const raw = (orders || []).filter((o) => !o.customerHidden);
    const list = user ? raw.filter((o) => orderBelongsToUser(o, user)) : raw;
    return [...list].sort((a, b) => {
      const ta = new Date(a.statusUpdatedAt || a.createdAt || 0).getTime() || 0;
      const tb = new Date(b.statusUpdatedAt || b.createdAt || 0).getTime() || 0;
      return tb - ta;
    });
  }, [orders, user]);
  const favShops = shops.filter((s) => favShopIds.includes(s.id));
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
    showDialog({
      title: 'Profile Updated',
      message: 'Your personal details have been saved successfully.',
      tone: 'success',
      confirmText: 'Done',
    });
    setView('menu');
  };

  const renderSubHeader = (title, rightAction = null) => (
    <View style={styles.subHeader}>
      <TouchableOpacity style={styles.backBtn} onPress={() => setView('menu')}>
        <ArrowLeft size={20} color="#FFFFFF" />
      </TouchableOpacity>
      <Text style={[styles.subHeaderTitle, { flex: 1 }]}>{title}</Text>
      {rightAction}
    </View>
  );

  if (view === 'edit') {
    return (
      <SafeAreaView style={styles.safeBlue} edges={['top']}>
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
    const bgOrdPage = isDark ? '#0D0F11' : '#F8FAFC';
    const bgOrdCard = isDark ? '#181B1F' : '#FFFFFF';
    const ordBorder = isDark ? '#2A3040' : '#E2E8F0';
    const ordTitleCol = isDark ? '#F8FAFC' : '#0F172A';
    const ordSubCol = isDark ? '#9CA3AF' : '#64748B';

    return (
      <SafeAreaView style={styles.safeBlue} edges={['top']}>
        {renderSubHeader(
          `Order History (${visibleOrders.length})`,
          <TouchableOpacity
            style={styles.refreshPill}
            onPress={() => refreshOrdersOnly?.()}
          >
            <RefreshCw size={13} color="#fff" />
            <Text style={styles.refreshText}>Refresh</Text>
          </TouchableOpacity>
        )}
        <ScrollView style={[styles.scroll, { backgroundColor: bgOrdPage }]} contentContainerStyle={styles.content}>
          {visibleOrders.length === 0 ? (
            <View style={[styles.card, { backgroundColor: bgOrdCard, borderColor: ordBorder }]}>
              <Text style={[styles.emptyText, { color: ordSubCol }]}>
                No orders yet. Explore Food to place your first order!
              </Text>
            </View>
          ) : (
            visibleOrders.map((ord) => {
              const isDelivered = ord.status === 'Delivered';
              const isCancelled = ord.status === 'Cancelled' || ord.status === 'Rejected';
              const statusBg = isDelivered
                ? isDark
                  ? 'rgba(16, 185, 129, 0.2)'
                  : '#DCFCE7'
                : isCancelled
                ? isDark
                  ? 'rgba(239, 68, 68, 0.2)'
                  : '#FEE2E2'
                : isDark
                ? 'rgba(14, 165, 233, 0.2)'
                : '#E0F2FE';
              const statusTextCol = isDelivered
                ? isDark
                  ? '#6EE7B7'
                  : '#047857'
                : isCancelled
                ? isDark
                  ? '#FCA5A5'
                  : '#DC2626'
                : isDark
                ? '#7DD3FC'
                : '#0284c7';
              const itemsSummary = Array.isArray(ord.items)
                ? ord.items.map((it) => `${it.qty}× ${it.name}`).join(', ')
                : '';
              const stampStr = ord.deliveredAt || ord.settledAt || ord.createdAt;
              const stampLabel = stampStr ? new Date(stampStr).toLocaleString() : '';

              return (
                <TouchableOpacity
                  key={ord.id}
                  style={[styles.card, { backgroundColor: bgOrdCard, borderColor: ordBorder }]}
                  onPress={() => router.push(`/order/${ord.id}`)}
                  activeOpacity={0.85}
                >
                  <View style={styles.rowBetween}>
                    <Text style={[styles.orderId, { color: ordTitleCol }]}>{ord.id}</Text>
                    <View style={[styles.statusPill, { backgroundColor: statusBg }]}>
                      <Text style={[styles.statusPillText, { color: statusTextCol }]}>
                        {isDelivered ? `✓ ${ord.status}` : ord.status || 'Pending'}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.orderShop, { color: ordSubCol }]}>
                    {ord.shopName || 'zu Kitchen'} • {ord.paymentMethod || 'COD'}
                  </Text>
                  {!!itemsSummary && (
                    <Text
                      style={{ color: ordTitleCol, fontSize: 12.5, marginTop: 6, fontWeight: '600' }}
                      numberOfLines={2}
                    >
                      {itemsSummary}
                    </Text>
                  )}
                  {!!stampLabel && (
                    <Text style={{ color: ordSubCol, fontSize: 11, marginTop: 4 }}>
                      {isDelivered ? `Delivered • ${stampLabel}` : stampLabel}
                    </Text>
                  )}
                  <View style={[styles.rowBetween, { marginTop: 10 }]}>
                    <Text style={[styles.orderTotal, { color: ordTitleCol }]}>
                      €{Number(ord.total || 0).toFixed(2)}
                    </Text>
                    {!isDelivered && !isCancelled && (
                      <TouchableOpacity
                        onPress={() =>
                          showDialog({
                            title: 'Cancel Order?',
                            message: `Are you sure you want to cancel order ${ord.id} from ${ord.shopName || 'this store'}?`,
                            highlightNote: 'Any zu Wallet amount used will be refunded automatically.',
                            tone: 'danger',
                            cancelText: 'Keep Order',
                            confirmText: 'Yes, Cancel',
                            onConfirm: () => cancelCustomerOrder(ord.id),
                          })
                        }
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                      >
                        <XCircle size={14} color="#EF4444" />
                        <Text style={{ color: '#EF4444', fontSize: 12, fontWeight: '700' }}>Cancel Order</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (view === 'favorites') {
    return (
      <SafeAreaView style={styles.safeBlue} edges={['top']}>
        {renderSubHeader(`Favorite Shops (${favShops.length})`)}
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          {favShops.length === 0 ? (
            <View style={styles.card}>
              <Text style={styles.emptyText}>No favorite shops yet. Tap the heart on any restaurant!</Text>
            </View>
          ) : (
            favShops.map((shop) => (
              <TouchableOpacity
                key={shop.id}
                style={[styles.card, styles.rowBetween]}
                onPress={() => router.push(`/shop/${shop.id}`)}
              >
                <View>
                  <Text style={styles.orderId}>{shop.name}</Text>
                  <Text style={styles.orderShop}>
                    {shop.cuisine} • {shop.time}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => toggleFavShop(shop.id)}>
                  <Heart size={20} color="#EF4444" fill="#EF4444" />
                </TouchableOpacity>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (view === 'refer') {
    return (
      <SafeAreaView style={styles.safeBlue} edges={['top']}>
        {renderSubHeader('Refer & Earn')}
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          <View style={[styles.card, { alignItems: 'center' }]}>
            <Gift size={42} color="#0284c7" />
            <Text style={[styles.secTitle, { marginTop: 12 }]}>Invite Friends, Earn €5.00</Text>
            <Text style={styles.emptyText}>
              Share your referral code with friends in Malta. They get €5 off their first order and you earn €5 zu Wallet credit!
            </Text>
            <View style={styles.refBox}>
              <Text style={styles.refCode}>{referralCode}</Text>
              <TouchableOpacity
                style={styles.copyBtn}
                onPress={() =>
                  showDialog({
                    title: 'Referral Code Ready',
                    message: `Share your code ${referralCode} with friends in Malta to earn €5.00 zu Wallet credit.`,
                    tone: 'success',
                    confirmText: 'Got It',
                  })
                }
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
      <SafeAreaView style={styles.safeBlue} edges={['top']}>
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
                showDialog({
                  title: 'Ticket Submitted',
                  message: 'Our Malta support team has received your request and will reply shortly.',
                  tone: 'success',
                  confirmText: 'OK',
                });
              }}
            >
              <Text style={styles.primaryBtnText}>Send Ticket</Text>
            </TouchableOpacity>
          </View>

          {supportTickets.map((t) => (
            <View key={t.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.orderId}>
                  {t.id} • {t.subject}
                </Text>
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
      <SafeAreaView style={styles.safeBlue} edges={['top']}>
        {renderSubHeader('Rate & Reviews')}
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          <View style={styles.card}>
            <Text style={styles.secTitle}>Rate a Partner Shop</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {shops.slice(0, 8).map((s) => (
                <TouchableOpacity
                  key={s.id}
                  style={[styles.shopChip, reviewShopId === s.id && styles.shopChipActive]}
                  onPress={() => setReviewShopId(s.id)}
                >
                  <Text style={[styles.shopChipText, reviewShopId === s.id && { color: '#fff' }]}>
                    {s.name}
                  </Text>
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
                showDialog({
                  title: 'Thank You!',
                  message: 'Your review has been published for this store.',
                  tone: 'success',
                  confirmText: 'Great',
                });
              }}
            >
              <Text style={styles.primaryBtnText}>Submit Review</Text>
            </TouchableOpacity>
          </View>

          {reviews.map((r) => (
            <View key={r.id} style={styles.card}>
              <Text style={styles.orderId}>
                {r.shopName} • ⭐ {r.rating}/5
              </Text>
              <Text style={{ color: '#475569', fontSize: 13, marginTop: 4 }}>{r.comment}</Text>
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  const menuItems = [
    {
      icon: Clock,
      title: 'Order History',
      sub: 'Live tracking & past delivered orders',
      badge: visibleOrders.length,
      onPress: () => {
        refreshOrdersOnly?.();
        setView('orders');
      },
    },
    { icon: Heart, title: 'Favorites', badge: favShops.length, onPress: () => setView('favorites') },
    { icon: Wallet, title: 'zu Wallet', sub: `€${Number(user?.walletBalance || 0).toFixed(2)}`, onPress: () => router.push('/(tabs)/wallet') },
    { icon: Gamepad2, title: 'zu Spin & Win', sub: 'Win coupons & wallet cash', onPress: () => router.push('/games') },
    { icon: Gift, title: 'Refer & Earn', sub: 'Earn €5 per invite', onPress: () => setView('refer') },
    { icon: MapPin, title: 'Delivery Location', sub: location.label, onPress: () => setEditingLocation(true) },
    { icon: Star, title: 'Rate & Reviews', onPress: () => setView('reviews') },
    { icon: MessageCircle, title: 'Help & Support', onPress: () => setView('support') },
  ];

  const bgPage = isDark ? '#0D0F11' : '#F8FAFC';
  const bgCard = isDark ? '#181B1F' : '#FFFFFF';
  const borderCol = isDark ? '#2A3040' : '#E2E8F0';
  const textCol = isDark ? '#F8FAFC' : '#0F172A';
  const subCol = isDark ? '#9CA3AF' : '#64748B';

  return (
    <SafeAreaView style={styles.safeBlue} edges={['top']}>
      <View style={styles.topHeader}>
        <Text style={styles.topHeaderTitle}>My Profile</Text>
        <TouchableOpacity style={styles.refreshPill} onPress={refreshAll}>
          <RefreshCw size={14} color="#fff" />
          <Text style={styles.refreshText}>Sync</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={[styles.scroll, { backgroundColor: bgPage }]} contentContainerStyle={{ paddingBottom: 36 }}>
        <View style={[styles.profileCard, { backgroundColor: bgCard, borderColor: borderCol }]}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(user?.name || 'Z').charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={[styles.userName, { color: textCol }]}>{user?.name || 'Zu Customer'}</Text>
          <Text style={[styles.userPhone, { color: subCol }]}>{user?.phone || user?.email || user?.contact}</Text>
          <TouchableOpacity style={styles.editPill} onPress={() => setView('edit')}>
            <User size={13} color="#0284c7" />
            <Text style={styles.editPillText}>Edit Profile</Text>
          </TouchableOpacity>
          <View style={[styles.profileStats, { borderTopColor: borderCol }]}>
            <View style={styles.stat}>
              <Text style={[styles.statNum, { color: textCol }]}>{visibleOrders.length}</Text>
              <Text style={[styles.statLabel, { color: subCol }]}>Orders</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: borderCol }]} />
            <View style={styles.stat}>
              <Text style={[styles.statNum, { color: textCol }]}>€{Number(user?.walletBalance || 0).toFixed(2)}</Text>
              <Text style={[styles.statLabel, { color: subCol }]}>Wallet</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: borderCol }]} />
            <View style={styles.stat}>
              <Text style={[styles.statNum, { color: textCol }]}>{favShops.length}</Text>
              <Text style={[styles.statLabel, { color: subCol }]}>Favorites</Text>
            </View>
          </View>
        </View>

        <View style={[styles.menuCard, { backgroundColor: bgCard, borderColor: borderCol }]}>
          {menuItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <TouchableOpacity
                key={item.title}
                style={[styles.menuRow, idx < menuItems.length - 1 && { borderBottomWidth: 1, borderBottomColor: borderCol }]}
                onPress={item.onPress}
              >
                <View style={[styles.menuIconBox, isDark && { backgroundColor: '#1E293B' }]}>
                  <Icon size={18} color="#38bdf8" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.menuLabel, { color: textCol }]}>{item.title}</Text>
                  {!!item.sub && (
                    <Text style={[styles.menuSub, { color: subCol }]} numberOfLines={1}>
                      {item.sub}
                    </Text>
                  )}
                </View>
                {item.badge !== undefined && item.badge > 0 && (
                  <View style={styles.menuBadge}>
                    <Text style={styles.menuBadgeText}>{item.badge}</Text>
                  </View>
                )}
                <ChevronRight size={17} color={subCol} />
              </TouchableOpacity>
            );
          })}

          {/* Theme / Dark Mode Switcher */}
          <View style={[styles.menuRow, { borderTopWidth: 1, borderTopColor: borderCol }]}>
            <View style={[styles.menuIconBox, isDark && { backgroundColor: '#1E293B' }]}>
              {isDark ? <Moon size={18} color="#38bdf8" /> : <Sun size={18} color="#0284c7" />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.menuLabel, { color: textCol }]}>Appearance</Text>
              <Text style={[styles.menuSub, { color: subCol }]}>
                {themeMode === 'system' ? 'Auto (Device)' : themeMode === 'dark' ? 'Dark Mode' : 'Light Mode'}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {[
                { id: 'light', label: 'Light' },
                { id: 'dark', label: 'Dark' },
                { id: 'system', label: 'Auto' },
              ].map((opt) => {
                const active = themeMode === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    onPress={() => {
                      haptic.selection();
                      setThemeMode(opt.id);
                    }}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 999,
                      backgroundColor: active ? '#007AFF' : isDark ? '#272D3A' : '#F1F5F9',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '800',
                        color: active ? '#FFFFFF' : subCol,
                      }}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={[styles.menuRow, { borderTopWidth: 1, borderTopColor: borderCol }]}>
            <View style={[styles.menuIconBox, isDark && { backgroundColor: '#1E293B' }]}>
              <Bell size={18} color="#0284c7" />
            </View>
            <Text style={[styles.menuLabel, { flex: 1, color: textCol }]}>Order Notifications</Text>
            <Switch
              value={notificationsOn}
              onValueChange={(val) => setUser({ ...user, notificationsEnabled: val })}
              trackColor={{ false: '#CBD5E1', true: '#7DD3FC' }}
              thumbColor={notificationsOn ? '#0284c7' : '#F8FAFC'}
            />
          </View>
        </View>

        {SHOW_TEST_SYNC_DIAGNOSTICS && (
          <View
            style={[
              styles.menuCard,
              {
                backgroundColor: bgCard,
                borderColor: borderCol,
                marginTop: 12,
                padding: 14,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              },
            ]}
          >
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={[styles.syncBadge, backendOnline ? styles.syncOk : styles.syncOff]}>
                  <Text
                    style={[
                      styles.syncBadgeText,
                      { color: backendOnline ? '#166534' : '#991B1B' },
                    ]}
                  >
                    {backendOnline ? 'Live Synced' : 'Offline Catalog'}
                  </Text>
                </View>
                <Text style={{ fontSize: 12, fontWeight: '700', color: subCol }}>
                  {shops.length} stores • {foodCategories?.length || 0} categories
                </Text>
              </View>
              <Text style={{ fontSize: 11, color: subCol, marginTop: 4 }} numberOfLines={1}>
                {backendOnline ? `Server (${syncSource || 'live'}): ${apiBaseUrl}` : `Endpoint: ${apiBaseUrl}`}
              </Text>
            </View>
            <TouchableOpacity
              style={[
                styles.copyBtn,
                { paddingHorizontal: 12, paddingVertical: 8, opacity: loading ? 0.6 : 1 },
              ]}
              disabled={loading}
              onPress={() => {
                haptic.light();
                refreshAll?.();
              }}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <RefreshCw size={14} color="#fff" />
              )}
            </TouchableOpacity>
          </View>
        )}

        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() => {
            haptic.warning();
            logout();
          }}
        >
          <LogOut size={17} color="#DC2626" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeBlue: { flex: 1, backgroundColor: '#007AFF' },
  topHeader: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topHeaderTitle: { color: '#fff', fontSize: 20, fontWeight: '900' },
  refreshPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  refreshText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#007AFF',
  },
  backBtn: { padding: 4 },
  subHeaderTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  scroll: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, paddingBottom: 40 },
  profileCard: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    borderRadius: 22,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  avatarText: { color: '#fff', fontSize: 28, fontWeight: '900' },
  userName: { color: '#0F172A', fontSize: 20, fontWeight: '800' },
  userPhone: { color: '#64748B', fontSize: 13, marginTop: 2 },
  editPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 10,
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  editPillText: { color: '#0284c7', fontSize: 12, fontWeight: '800' },
  profileStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    width: '100%',
  },
  stat: { flex: 1, alignItems: 'center' },
  statNum: { color: '#0F172A', fontSize: 17, fontWeight: '800' },
  statLabel: { color: '#64748B', fontSize: 11, marginTop: 2 },
  statDivider: { width: 1, height: 26, backgroundColor: '#E2E8F0' },
  menuCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    marginBottom: 16,
  },
  menuRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  menuBorder: { borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  menuIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F0F9FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  menuSub: { fontSize: 11, color: '#64748B', marginTop: 1 },
  menuBadge: { backgroundColor: '#E0F2FE', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  menuBadgeText: { color: '#0284c7', fontSize: 11, fontWeight: '800' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: 16,
    backgroundColor: 'rgba(254, 226, 226, 0.72)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.85)',
    borderColor: 'rgba(248, 113, 113, 0.45)',
    paddingVertical: 14,
    borderRadius: 999,
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 2,
  },
  logoutText: { color: '#DC2626', fontWeight: '800', fontSize: 15 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  label: { fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 11,
    marginBottom: 12,
    backgroundColor: '#F8FAFC',
    color: '#0F172A',
  },
  hintText: { fontSize: 11, color: '#64748B', marginBottom: 12 },
  primaryBtn: {
    backgroundColor: 'rgba(2, 132, 199, 0.90)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.65)',
    borderColor: 'rgba(56, 189, 248, 0.45)',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 4,
  },
  primaryBtnText: { color: '#fff', fontWeight: '900', fontSize: 14.5 },
  secTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A', marginBottom: 10 },
  emptyText: { textAlign: 'center', color: '#64748B', fontSize: 13, marginBottom: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderId: { fontWeight: '800', color: '#0F172A', fontSize: 14 },
  statusPill: { backgroundColor: '#E0F2FE', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  statusPillText: { color: '#0284c7', fontWeight: '800', fontSize: 11 },
  orderShop: { color: '#64748B', fontSize: 13, marginTop: 4 },
  orderTotal: { fontWeight: '800', color: '#0F172A', fontSize: 15 },
  refBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    borderRadius: 12,
    padding: 12,
  },
  refCode: { fontSize: 17, fontWeight: '900', color: '#0284c7', letterSpacing: 1 },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(2, 132, 199, 0.90)',
    borderWidth: 1.1,
    borderTopColor: 'rgba(255, 255, 255, 0.65)',
    borderColor: 'rgba(56, 189, 248, 0.45)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  shopChip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    marginRight: 8,
  },
  shopChipActive: { backgroundColor: '#0284c7' },
  shopChipText: { fontWeight: '700', fontSize: 12, color: '#334155' },
  syncBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  syncOk: { backgroundColor: '#DCFCE7' },
  syncOff: { backgroundColor: '#FEE2E2' },
  syncBadgeText: { fontSize: 11, fontWeight: '800' },
  metaLine: { fontSize: 13, color: '#334155', marginTop: 4 },
  errLine: { fontSize: 12, color: '#DC2626', marginTop: 6 },
});
