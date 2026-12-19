import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  PlusCircle,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';
import ScratchCardModal, { WonTrophySvg } from '../../src/components/ScratchCardModal';
import {
  calculateTopupWithBonus,
  formatScratchExpiry,
  getWalletRewardConfig,
  resolveScratchCardStatus,
} from '../../src/utils/walletRewards';
import { haptic } from '../../src/utils/haptics';

function PromoScratchBadgeSvg() {
  return (
    <Svg width={78} height={74} viewBox="0 0 84 80">
      <G transform="rotate(-10 42 40)">
        <Rect x="10" y="10" width="64" height="58" rx="14" fill="#F59E0B" />
        <Rect x="13" y="13" width="58" height="52" rx="12" fill="#FBBF24" />
        <Circle cx="26" cy="28" r="6" fill="#F59E0B" opacity="0.7" />
        <Path d="M46 22 H60 V33 H46 Z" rx="3" fill="#EA580C" opacity="0.75" />
        <Path d="M22 44 H35 V57 H22 Z" fill="#D97706" opacity="0.75" />
        <Circle cx="52" cy="49" r="9" fill="#007AFF" />
        <SvgText x="52" y="53" textAnchor="middle" fontSize="11" fontWeight="900" fill="#FFFFFF">
          €
        </SvgText>
        <Circle cx="39" cy="34" r="3" fill="#FFFFFF" opacity="0.9" />
      </G>
    </Svg>
  );
}

function PatternVoucherBg({ bgColor, accentColor, isExpired = false }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 160 160" style={StyleSheet.absoluteFillObject}>
      <Rect width="160" height="160" rx="20" fill={bgColor} />
      <G opacity={isExpired ? 0.25 : 0.28} fill={accentColor}>
        {/* Gift shapes & trophies pattern matching screenshot */}
        <Rect x="22" y="20" width="24" height="22" rx="4" />
        <Circle cx="82" cy="26" r="14" />
        <Rect x="116" y="22" width="24" height="20" rx="4" />
        <Circle cx="32" cy="76" r="13" />
        <Rect x="68" y="64" width="26" height="24" rx="5" />
        <Circle cx="128" cy="78" r="12" />
        <Rect x="24" y="114" width="22" height="22" rx="5" />
        <Circle cx="84" cy="126" r="14" />
        <Rect x="118" y="114" width="24" height="22" rx="4" />
      </G>
    </Svg>
  );
}

export default function WalletScreen() {
  const { user, appFeatures, isDark, showDialog, claimScratchCard, topupWalletOnline } = useApp();

  const [topupOpen, setTopupOpen] = useState(false);
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [activeScratchCard, setActiveScratchCard] = useState(null);
  const [topupInput, setTopupInput] = useState('100');
  const [onlineMethod, setOnlineMethod] = useState('Google Pay (UPI)');

  const cfg = useMemo(() => getWalletRewardConfig(appFeatures), [appFeatures]);
  const balance = Number(user?.walletBalance || 0);
  const history = Array.isArray(user?.walletHistory) ? user.walletHistory : [];
  const nowMs = Date.now();

  const { activeCards, pastCards } = useMemo(() => {
    const rawCards = Array.isArray(user?.scratchCards) ? user.scratchCards : [];
    const active = [];
    const past = [];
    rawCards.forEach((c) => {
      const resolved = resolveScratchCardStatus(c, nowMs);
      const item = { ...c, resolvedStatus: resolved };
      if (resolved === 'unscratched') active.push(item);
      else past.push(item);
    });
    return { activeCards: active, pastCards: past };
  }, [user?.scratchCards, nowMs]);

  const topupCalc = useMemo(
    () => calculateTopupWithBonus(topupInput, appFeatures),
    [topupInput, appFeatures]
  );

  const bg = isDark ? '#0B1120' : '#F2F7FF';
  const cardBg = isDark ? '#141B2D' : '#FFFFFF';
  const txt = isDark ? '#F8FAFC' : '#0F172A';
  const muted = isDark ? '#94A3B8' : '#64748B';
  const borderCol = isDark ? '#23304A' : '#E2E8F0';

  const handleConfirmOnlineTopup = async () => {
    if (topupCalc.baseAmount <= 0) {
      haptic.error();
      showDialog({
        title: 'Enter Valid Amount',
        message: 'Please enter a positive amount to add via Online Payment.',
        tone: 'warning',
      });
      return;
    }
    const res = await topupWalletOnline(topupCalc.baseAmount, onlineMethod);
    if (!res.ok) {
      haptic.error();
      showDialog({ title: 'Top-Up Failed', message: res.reason, tone: 'danger' });
      return;
    }
    haptic.success();
    setTopupOpen(false);
    showDialog({
      title: 'Online Top-Up Successful!',
      message:
        res.bonusAmount > 0
          ? `Paid €${res.baseAmount.toFixed(2)} via ${onlineMethod} + €${res.bonusAmount.toFixed(2)} (${res.bonusPercent}% Bonus) = €${res.totalCredited.toFixed(2)} added to Wallet!`
          : `Paid €${res.baseAmount.toFixed(2)} via ${onlineMethod}. €${res.totalCredited.toFixed(2)} credited to Wallet.`,
      tone: 'success',
      confirmText: 'Great!',
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Top Sky-Blue Gradient Hero Section matching exact reference layout */}
        <View style={styles.heroWrap}>
          <Svg
            width="100%"
            height="100%"
            preserveAspectRatio="none"
            style={StyleSheet.absoluteFillObject}
          >
            <Defs>
              <LinearGradient id="skyWalletGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={isDark ? '#02458A' : '#007AFF'} />
                <Stop offset="52%" stopColor={isDark ? '#0C4A6E' : '#38BDF8'} />
                <Stop offset="100%" stopColor={bg} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#skyWalletGrad)" />
          </Svg>

          <SafeAreaView edges={['top']} style={styles.heroInner}>
            <Text style={styles.topTitle}>Wallet</Text>

            <View style={styles.balanceRow}>
              <View>
                <Text style={styles.balanceSubLabel}>Wallet Balance</Text>
                <Text style={styles.balanceBig}>€{balance.toFixed(balance % 1 === 0 ? 0 : 2)}</Text>
              </View>

              <TouchableOpacity
                style={styles.addMoneyPill}
                activeOpacity={0.88}
                onPress={() => {
                  haptic.light();
                  setTopupOpen(true);
                }}
              >
                <PlusCircle size={18} color="#0F172A" />
                <Text style={styles.addMoneyText}>Add Money</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.heroDivider} />

            {/* SCRATCH & WIN REWARDS Banner */}
            <View style={styles.promoRow}>
              <PromoScratchBadgeSvg />
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={[styles.promoHeading, isDark && { color: '#F8FAFC' }]}>
                  SCRATCH &amp; WIN{'\n'}REWARDS!
                </Text>
                {cfg.walletCashbackEnabled && cfg.walletCashbackPercent > 0 && (
                  <Text style={[styles.promoCaption, isDark && { color: '#BAE6FD' }]}>
                    {cfg.walletCashbackPercent}% cashback card on orders ≥ €{cfg.walletCashbackMinOrder}
                  </Text>
                )}
              </View>
            </View>
          </SafeAreaView>
        </View>

        {/* ACTIVE UNSCRATCHED VOUCHERS */}
        {activeCards.length > 0 && (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionLabelRow}>
              <Text style={[styles.sectionEyebrow, { color: muted }]}>ACTIVE SCRATCH CARDS</Text>
              <View style={[styles.sectionHairline, { backgroundColor: borderCol }]} />
            </View>

            <View style={styles.grid}>
              {activeCards.map((card) => (
                <TouchableOpacity
                  key={card.id}
                  activeOpacity={0.9}
                  style={styles.voucherCard}
                  onPress={() => {
                    haptic.medium();
                    setActiveScratchCard(card);
                  }}
                >
                  <PatternVoucherBg
                    bgColor={isDark ? '#0369A1' : '#007AFF'}
                    accentColor={isDark ? '#38BDF8' : '#BAE6FD'}
                  />
                  <View style={styles.activeOverlay}>
                    <Sparkles size={22} color="#FEF08A" />
                    <View style={styles.scratchNowPill}>
                      <Text style={styles.scratchNowText}>TAP TO SCRATCH</Text>
                    </View>
                    <Text style={styles.expiryHintText}>
                      {formatScratchExpiry(card.expiresAt, nowMs)}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* CLAIMED & EXPIRED VOUCHERS (Exact 2-column grid from reference!) */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionLabelRow}>
            <Text style={[styles.sectionEyebrow, { color: muted }]}>
              {activeCards.length > 0 ? 'VOUCHERS & REWARDS' : 'EXPIRED & CLAIMED VOUCHERS'}
            </Text>
            <View style={[styles.sectionHairline, { backgroundColor: borderCol }]} />
          </View>

          {pastCards.length === 0 && activeCards.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
              <WonTrophySvg size={64} />
              <Text style={[styles.emptyTitle, { color: txt }]}>No Scratch Cards Yet</Text>
              <Text style={[styles.emptySub, { color: muted }]}>
                {cfg.walletCashbackEnabled
                  ? `Complete a delivered order of €${cfg.walletCashbackMinOrder} or more to unlock an ${cfg.walletCashbackPercent}% cashback scratch card (expires in ${cfg.walletScratchExpiryDays} days if unscratched).`
                  : 'Delivered cashback offers will appear here when active.'}
              </Text>
            </View>
          ) : pastCards.length === 0 ? (
            <Text style={[styles.hintOnlyText, { color: muted }]}>
              Scratch your active card above to claim your cashback reward!
            </Text>
          ) : (
            <View style={styles.grid}>
              {pastCards.map((card) => {
                if (card.resolvedStatus === 'expired') {
                  return (
                    <View key={card.id} style={styles.voucherCard}>
                      <PatternVoucherBg
                        bgColor={isDark ? '#1E293B' : '#CBD5E1'}
                        accentColor={isDark ? '#475569' : '#94A3B8'}
                        isExpired
                      />
                      <View style={styles.expiredBadge}>
                        <Text style={styles.expiredBadgeText}>EXPIRED</Text>
                      </View>
                    </View>
                  );
                }

                return (
                  <View
                    key={card.id}
                    style={[
                      styles.voucherCard,
                      styles.claimedCard,
                      { backgroundColor: cardBg, borderColor: borderCol },
                    ]}
                  >
                    <WonTrophySvg size={82} />
                    <Text style={[styles.wonCardSub, { color: muted }]}>You won</Text>
                    <Text style={[styles.wonCardAmt, { color: txt }]}>
                      €{Number(card.rewardAmount || 0).toFixed(card.rewardAmount % 1 === 0 ? 0 : 2)}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Floating Bottom "View Transactions >" Glass Pill matching reference */}
      <TouchableOpacity
        style={[
          styles.viewTxFloatingPill,
          isDark && {
            backgroundColor: 'rgba(20, 27, 45, 0.92)',
            borderColor: 'rgba(56, 189, 248, 0.35)',
          },
        ]}
        activeOpacity={0.9}
        onPress={() => {
          haptic.light();
          setTxModalOpen(true);
        }}
      >
        <ReceiptText size={17} color={txt} />
        <Text style={[styles.viewTxText, { color: txt }]}>View Transactions</Text>
        <ChevronRight size={17} color={muted} />
      </TouchableOpacity>

      {/* Interactive Scratch Modal */}
      <ScratchCardModal
        visible={Boolean(activeScratchCard)}
        card={activeScratchCard}
        isDark={isDark}
        onClose={() => setActiveScratchCard(null)}
        onClaimReward={claimScratchCard}
      />

      {/* Online-Only Add Money Modal with Admin Bonus % */}
      <Modal
        visible={topupOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setTopupOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <View style={[styles.sheetCard, { backgroundColor: cardBg }]}>
            <View style={styles.sheetHeader}>
              <View>
                <Text style={[styles.sheetTitle, { color: txt }]}>Add Money to Wallet</Text>
                <View style={styles.onlineOnlyBadge}>
                  <ShieldCheck size={12} color="#007AFF" />
                  <Text style={styles.onlineOnlyText}>Online Payment Only • No COD</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setTopupOpen(false)}>
                <X size={20} color={muted} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.fieldLabel, { color: muted }]}>Enter Amount (€)</Text>
            <TextInput
              style={[
                styles.amountInput,
                { color: txt, borderColor: borderCol, backgroundColor: isDark ? '#0B1120' : '#F8FAFC' },
              ]}
              keyboardType="numeric"
              value={topupInput}
              onChangeText={setTopupInput}
              placeholder="100"
              placeholderTextColor={muted}
            />

            <View style={styles.quickAmtRow}>
              {[25, 50, 100, 200].map((amt) => (
                <TouchableOpacity
                  key={amt}
                  style={[
                    styles.quickAmtChip,
                    Number(topupInput) === amt && styles.quickAmtChipActive,
                  ]}
                  onPress={() => {
                    haptic.selection();
                    setTopupInput(String(amt));
                  }}
                >
                  <Text
                    style={[
                      styles.quickAmtText,
                      Number(topupInput) === amt && { color: '#FFFFFF' },
                    ]}
                  >
                    +€{amt}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Admin Bonus Preview Box */}
            <View
              style={[
                styles.bonusPreviewBox,
                isDark && { backgroundColor: '#1E293B', borderColor: '#334155' },
              ]}
            >
              <View style={styles.bonusRow}>
                <Text style={[styles.bonusLabel, { color: muted }]}>Top-Up Amount</Text>
                <Text style={[styles.bonusVal, { color: txt }]}>€{topupCalc.baseAmount.toFixed(2)}</Text>
              </View>
              {topupCalc.bonusEnabled && (
                <View style={styles.bonusRow}>
                  <Text style={[styles.bonusLabel, { color: '#0284C7', fontWeight: '700' }]}>
                    Admin Bonus (+{topupCalc.bonusPercent}%)
                  </Text>
                  <Text style={[styles.bonusVal, { color: '#16A34A' }]}>
                    +€{topupCalc.bonusAmount.toFixed(2)}
                  </Text>
                </View>
              )}
              <View style={[styles.dividerLine, { backgroundColor: borderCol }]} />
              <View style={styles.bonusRow}>
                <Text style={[styles.bonusTotalLabel, { color: txt }]}>Total Credited to Wallet</Text>
                <Text style={styles.bonusTotalVal}>€{topupCalc.totalCredited.toFixed(2)}</Text>
              </View>
            </View>

            <Text style={[styles.fieldLabel, { color: muted }]}>Select Online Payment Method</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
              {['Google Pay (UPI)', 'PhonePe (UPI)', 'Card / NetBanking'].map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[
                    styles.methodChip,
                    onlineMethod === m && styles.methodChipActive,
                  ]}
                  onPress={() => {
                    haptic.selection();
                    setOnlineMethod(m);
                  }}
                >
                  <Text
                    style={[
                      styles.methodText,
                      onlineMethod === m && { color: '#FFFFFF' },
                    ]}
                  >
                    {m}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.payOnlineBtn} onPress={handleConfirmOnlineTopup}>
              <Text style={styles.payOnlineText}>
                Pay €{topupCalc.baseAmount.toFixed(2)} Online • Add €{topupCalc.totalCredited.toFixed(2)}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Transactions Sheet Modal */}
      <Modal
        visible={txModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setTxModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.sheetCard, { backgroundColor: cardBg, maxHeight: '78%' }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: txt }]}>Wallet Transactions ({history.length})</Text>
              <TouchableOpacity onPress={() => setTxModalOpen(false)}>
                <X size={20} color={muted} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {history.length === 0 ? (
                <Text style={[styles.emptySub, { color: muted, paddingVertical: 24 }]}>
                  No wallet transactions recorded yet.
                </Text>
              ) : (
                history.map((tx, idx) => {
                  const isDebit = tx.type === 'debit';
                  return (
                    <View
                      key={tx.id || idx}
                      style={[styles.txRow, idx > 0 && { borderTopWidth: 1, borderTopColor: borderCol }]}
                    >
                      <View
                        style={[
                          styles.txIcon,
                          { backgroundColor: isDebit ? '#FEE2E2' : '#DCFCE7' },
                        ]}
                      >
                        {isDebit ? (
                          <ArrowUpRight size={16} color="#EF4444" />
                        ) : (
                          <ArrowDownLeft size={16} color="#16A34A" />
                        )}
                      </View>
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={[styles.txTitle, { color: txt }]}>{tx.title}</Text>
                        <Text style={[styles.txDate, { color: muted }]}>
                          {tx.date ? new Date(tx.date).toLocaleString() : 'Recent'}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.txAmount,
                          { color: isDebit ? '#EF4444' : '#16A34A' },
                        ]}
                      >
                        {isDebit ? '-' : '+'}€{Number(tx.amount || 0).toFixed(2)}
                      </Text>
                    </View>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingBottom: 108 },
  heroWrap: { overflow: 'hidden' },
  heroInner: { paddingHorizontal: 18, paddingBottom: 18 },
  topTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 16,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  balanceSubLabel: { color: '#0F172A', opacity: 0.72, fontSize: 14, fontWeight: '700' },
  balanceBig: { color: '#0F172A', fontSize: 34, fontWeight: '900', marginTop: 2 },
  addMoneyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
  },
  addMoneyText: { color: '#0F172A', fontWeight: '800', fontSize: 14 },
  heroDivider: { height: 1, backgroundColor: 'rgba(15, 23, 42, 0.10)', marginBottom: 14 },
  promoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  promoHeading: {
    color: '#0F172A',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 0.5,
    lineHeight: 25,
  },
  promoCaption: {
    color: '#0369A1',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 3,
  },
  sectionBlock: { paddingHorizontal: 16, marginTop: 14 },
  sectionLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  sectionEyebrow: { fontSize: 11.5, fontWeight: '800', letterSpacing: 1.1 },
  sectionHairline: { flex: 1, height: 1 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  voucherCard: {
    width: '48%',
    aspectRatio: 1,
    borderRadius: 20,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  scratchNowPill: {
    marginTop: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  scratchNowText: { color: '#FFFFFF', fontWeight: '900', fontSize: 11, letterSpacing: 0.6 },
  expiryHintText: {
    color: '#E0F2FE',
    fontWeight: '700',
    fontSize: 11,
    marginTop: 6,
  },
  expiredBadge: {
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    paddingHorizontal: 18,
    paddingVertical: 7,
    borderRadius: 10,
  },
  expiredBadgeText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 12,
    letterSpacing: 1,
  },
  claimedCard: {
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
    padding: 12,
  },
  wonCardSub: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  wonCardAmt: { fontSize: 22, fontWeight: '900', marginTop: 2 },
  emptyCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },
  emptyTitle: { fontSize: 16, fontWeight: '800', marginTop: 10 },
  emptySub: { fontSize: 12.5, textAlign: 'center', marginTop: 6, lineHeight: 18 },
  hintOnlyText: { fontSize: 12.5, fontWeight: '600', paddingVertical: 8 },
  viewTxFloatingPill: {
    position: 'absolute',
    bottom: 14,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 6,
  },
  viewTxText: { fontSize: 14, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 20,
    paddingBottom: 28,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  sheetTitle: { fontSize: 18, fontWeight: '900' },
  onlineOnlyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
    backgroundColor: '#E0F2FE',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  onlineOnlyText: { color: '#0369A1', fontWeight: '800', fontSize: 11 },
  fieldLabel: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  amountInput: {
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 20,
    fontWeight: '900',
    marginBottom: 10,
  },
  quickAmtRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  quickAmtChip: {
    flex: 1,
    borderRadius: 999,
    paddingVertical: 8,
    alignItems: 'center',
    backgroundColor: '#E0F2FE',
  },
  quickAmtChipActive: { backgroundColor: '#007AFF' },
  quickAmtText: { color: '#0284C7', fontWeight: '800', fontSize: 12.5 },
  bonusPreviewBox: {
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
  },
  bonusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 2,
  },
  bonusLabel: { fontSize: 12.5, fontWeight: '600' },
  bonusVal: { fontSize: 13, fontWeight: '800' },
  dividerLine: { height: 1, marginVertical: 6 },
  bonusTotalLabel: { fontSize: 13.5, fontWeight: '800' },
  bonusTotalVal: { fontSize: 16, fontWeight: '900', color: '#007AFF' },
  methodChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
  },
  methodChipActive: { backgroundColor: '#007AFF' },
  methodText: { color: '#334155', fontWeight: '700', fontSize: 12 },
  payOnlineBtn: {
    backgroundColor: '#007AFF',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.65)',
    borderColor: '#38BDF8',
  },
  payOnlineText: { color: '#FFFFFF', fontWeight: '900', fontSize: 14 },
  txRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  txIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txTitle: { fontWeight: '700', fontSize: 13.5 },
  txDate: { fontSize: 11, marginTop: 2 },
  txAmount: { fontWeight: '900', fontSize: 14 },
});
