export const DEFAULT_WALLET_REWARD_CONFIG = {
  walletCashbackEnabled: true,
  walletCashbackMinOrder: 299,
  walletCashbackPercent: 8,
  walletCashbackMaxReward: 0,
  walletScratchExpiryDays: 7,
  walletTopupBonusEnabled: true,
  walletTopupBonusPercent: 5,
};

function round2(n) {
  return Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;
}

export function getWalletRewardConfig(appFeatures = {}) {
  const f = appFeatures || {};
  return {
    walletCashbackEnabled: f.walletCashbackEnabled !== false,
    walletCashbackMinOrder: Math.max(
      0,
      Number(f.walletCashbackMinOrder ?? DEFAULT_WALLET_REWARD_CONFIG.walletCashbackMinOrder)
    ),
    walletCashbackPercent: Math.max(
      0,
      Math.min(
        100,
        Number(f.walletCashbackPercent ?? DEFAULT_WALLET_REWARD_CONFIG.walletCashbackPercent)
      )
    ),
    walletCashbackMaxReward: Math.max(0, Number(f.walletCashbackMaxReward ?? 0)),
    walletScratchExpiryDays: Math.max(
      0.04,
      Number(f.walletScratchExpiryDays ?? DEFAULT_WALLET_REWARD_CONFIG.walletScratchExpiryDays)
    ),
    walletTopupBonusEnabled: f.walletTopupBonusEnabled !== false,
    walletTopupBonusPercent: Math.max(
      0,
      Math.min(
        100,
        Number(f.walletTopupBonusPercent ?? DEFAULT_WALLET_REWARD_CONFIG.walletTopupBonusPercent)
      )
    ),
  };
}

export function calculateTopupWithBonus(rawAmount, appFeatures = {}) {
  const cfg = getWalletRewardConfig(appFeatures);
  const baseAmount = round2(Math.max(0, Number(rawAmount || 0)));
  const bonusPercent = cfg.walletTopupBonusEnabled ? cfg.walletTopupBonusPercent : 0;
  const bonusAmount =
    baseAmount > 0 && bonusPercent > 0 ? round2((baseAmount * bonusPercent) / 100) : 0;
  return {
    baseAmount,
    bonusEnabled: cfg.walletTopupBonusEnabled && bonusPercent > 0,
    bonusPercent,
    bonusAmount,
    totalCredited: round2(baseAmount + bonusAmount),
  };
}

export function resolveScratchCardStatus(card, nowMs = Date.now()) {
  if (!card) return 'expired';
  if (card.status === 'claimed') return 'claimed';
  const expMs = card.expiresAt ? new Date(card.expiresAt).getTime() : NaN;
  if (Number.isFinite(expMs) && nowMs >= expMs) {
    return 'expired';
  }
  return card.status === 'expired' ? 'expired' : 'unscratched';
}

export function formatScratchExpiry(expiresAt, nowMs = Date.now()) {
  const expMs = expiresAt ? new Date(expiresAt).getTime() : NaN;
  if (!Number.isFinite(expMs)) return 'Active';
  const diff = expMs - nowMs;
  if (diff <= 0) return 'Expired';
  const totalHours = Math.floor(diff / 3600000);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days >= 1) return `${days}d ${hours}h left`;
  if (hours >= 1) return `${hours}h left`;
  const mins = Math.max(1, Math.floor(diff / 60000));
  return `${mins}m left`;
}

export function doesOrderBelongToUser(order, user) {
  if (!order || !user) return false;
  if (order.customerId && user.id && order.customerId === user.id) return true;
  const uPhone = String(user.phone || '').trim();
  const uEmail = String(user.email || '').trim().toLowerCase();
  const uContact = String(user.contact || '').trim().toLowerCase();
  if (uPhone && order.customerPhone === uPhone) return true;
  if (uEmail && String(order.customerEmail || '').trim().toLowerCase() === uEmail) return true;
  if (uContact && String(order.customer || '').trim().toLowerCase() === uContact) return true;
  return false;
}

export function syncDeliveredScratchCards(user, orders = [], appFeatures = {}, nowMs = Date.now()) {
  if (!user) return { changed: false, nextUser: user, newCardsCount: 0 };
  const cfg = getWalletRewardConfig(appFeatures);
  const existing = Array.isArray(user.scratchCards) ? user.scratchCards : [];

  let changed = false;
  const normalized = existing.map((card) => {
    const resolvedStatus = resolveScratchCardStatus(card, nowMs);
    if (resolvedStatus !== card.status) {
      changed = true;
      return { ...card, status: resolvedStatus };
    }
    return card;
  });

  let newCardsCount = 0;
  const seenOrderIds = new Set(normalized.map((c) => c.orderId).filter(Boolean));
  const additions = [];

  if (cfg.walletCashbackEnabled && cfg.walletCashbackPercent > 0) {
    (orders || []).forEach((ord) => {
      if (!ord || ord.status !== 'Delivered') return;
      if (seenOrderIds.has(ord.id)) return;
      if (!doesOrderBelongToUser(ord, user)) return;

      const orderAmount = round2(Math.max(Number(ord.total || 0), Number(ord.subtotal || 0)));
      if (orderAmount < cfg.walletCashbackMinOrder) return;

      let reward = round2((orderAmount * cfg.walletCashbackPercent) / 100);
      if (cfg.walletCashbackMaxReward > 0) {
        reward = round2(Math.min(reward, cfg.walletCashbackMaxReward));
      }
      if (reward <= 0) return;

      const deliveredAt =
        ord.deliveredAt || ord.settledAt || ord.statusUpdatedAt || ord.createdAt || new Date(nowMs).toISOString();
      const deliveredMs = new Date(deliveredAt).getTime() || nowMs;
      const expiresAtMs = deliveredMs + cfg.walletScratchExpiryDays * 86400000;
      const isAlreadyExpired = nowMs >= expiresAtMs;

      seenOrderIds.add(ord.id);
      newCardsCount += 1;
      changed = true;
      additions.push({
        id: `SCR-${ord.id}`,
        orderId: ord.id,
        shopName: ord.shopName || 'zu online',
        orderAmount,
        percent: cfg.walletCashbackPercent,
        rewardAmount: reward,
        status: isAlreadyExpired ? 'expired' : 'unscratched',
        createdAt: new Date(deliveredMs).toISOString(),
        expiresAt: new Date(expiresAtMs).toISOString(),
        scratchedAt: null,
      });
    });
  }

  if (!changed) return { changed: false, nextUser: user, newCardsCount: 0 };

  const merged = [...additions, ...normalized].sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );

  return {
    changed: true,
    newCardsCount,
    nextUser: {
      ...user,
      scratchCards: merged,
    },
  };
}

export function claimScratchCardForUser(user, cardId, nowMs = Date.now()) {
  if (!user) return { ok: false, reason: 'User session missing.', nextUser: user };
  const cards = Array.isArray(user.scratchCards) ? user.scratchCards : [];
  const target = cards.find((c) => c.id === cardId);
  if (!target) return { ok: false, reason: 'Scratch card not found.', nextUser: user };

  const currentStatus = resolveScratchCardStatus(target, nowMs);
  if (currentStatus === 'claimed') {
    return { ok: false, reason: 'This reward has already been claimed.', nextUser: user };
  }
  if (currentStatus === 'expired') {
    const expiredCards = cards.map((c) => (c.id === cardId ? { ...c, status: 'expired' } : c));
    return {
      ok: false,
      reason: 'This scratch card has expired.',
      nextUser: { ...user, scratchCards: expiredCards },
    };
  }

  const rewardAmt = round2(Number(target.rewardAmount || 0));
  const nowIso = new Date(nowMs).toISOString();
  const claimedCard = { ...target, status: 'claimed', scratchedAt: nowIso };
  const nextCards = cards.map((c) => (c.id === cardId ? claimedCard : c));
  const nextBalance = round2(Number(user.walletBalance || 0) + rewardAmt);
  const nextHistory = [
    {
      id: `w-scr-${Date.now()}`,
      title: `Scratch Card Cashback (${target.orderId})`,
      amount: rewardAmt,
      type: 'credit',
      date: nowIso,
    },
    ...(Array.isArray(user.walletHistory) ? user.walletHistory : []),
  ];

  return {
    ok: true,
    claimedCard,
    nextUser: {
      ...user,
      walletBalance: nextBalance,
      walletHistory: nextHistory,
      scratchCards: nextCards,
    },
  };
}

export function applyOnlineTopupForUser(
  user,
  rawAmount,
  paymentMethodLabel = 'Online UPI / Card',
  appFeatures = {}
) {
  if (!user) return { ok: false, reason: 'Please log in first.', nextUser: user };
  const calc = calculateTopupWithBonus(rawAmount, appFeatures);
  if (calc.baseAmount <= 0) {
    return { ok: false, reason: 'Enter a valid top-up amount greater than 0.', nextUser: user };
  }

  const nowIso = new Date().toISOString();
  const nextBalance = round2(Number(user.walletBalance || 0) + calc.totalCredited);
  const title =
    calc.bonusAmount > 0
      ? `Online Top-Up (${paymentMethodLabel}) • €${calc.baseAmount.toFixed(2)} + €${calc.bonusAmount.toFixed(2)} (${calc.bonusPercent}% Bonus)`
      : `Online Top-Up (${paymentMethodLabel})`;

  return {
    ok: true,
    ...calc,
    nextUser: {
      ...user,
      walletBalance: nextBalance,
      walletHistory: [
        {
          id: `w-topup-${Date.now()}`,
          title,
          amount: calc.totalCredited,
          type: 'credit',
          date: nowIso,
        },
        ...(Array.isArray(user.walletHistory) ? user.walletHistory : []),
      ],
    },
  };
}
