import { useMemo, useState } from 'react';
import AddonGroupsEditor, { sanitizeAddonGroups } from './AddonGroupsEditor';
import StoreConfigSection from './StoreConfigSection';
import StoreReportsSection from './StoreReportsSection';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MessageCircle,
  PhoneCall,
  PlusCircle,
  RotateCcw,
  Settings,
  ShoppingBag,
  Store,
  Trash2,
  UtensilsCrossed,
  Wallet,
  XCircle,
} from 'lucide-react';
import { cropBannerImage, cropImageTo500x500 } from '../../shared/services/imageCrop';
import { maskSecret } from '../../shared/services/security';
import {
  WEEK_DAYS,
  createDefaultWeeklySchedule,
  isShopCurrentlyOpen,
} from '../../shared/services/timeSort';

function toWhatsappDigits(phone) {
  return String(phone || '').replace(/[^\d]/g, '');
}

export default function ShopWorkspacePage({
  shop,
  zones = [],
  orders = [],
  foodCategories = [],
  foodItems = [],
  onBack,
  onToggleShopOpen,
  onUpdateShop,
  onDeleteShop,
  onAddFoodItem,
  onUpdateFoodItem,
  onDeleteFoodItem,
  onToggleFoodAvailable,
  canEdit = true,
  canDelete = true,
}) {
  const [tab, setTab] = useState('statements');
  const [workspaceReportSub, setWorkspaceReportSub] = useState('transaction');
  const [revealSecrets, setRevealSecrets] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [copiedStmt, setCopiedStmt] = useState(false);

  // Date-by-date statement range state
  const todayIso = new Date().toISOString().slice(0, 10);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Withdrawals form state
  const [wdAmount, setWdAmount] = useState('');
  const [wdDate, setWdDate] = useState(todayIso);
  const [wdMethod, setWdMethod] = useState('Bank Transfer');
  const [wdNote, setWdNote] = useState('');
  const [pendingDeleteWd, setPendingDeleteWd] = useState(null);

  // Shop Products Menu CRUD state
  const [editingProductId, setEditingProductId] = useState(null);
  const [prodName, setProdName] = useState('');
  const [prodDescription, setProdDescription] = useState('');
  const [prodCatId, setProdCatId] = useState(foodCategories[0]?.id || '');
  const [prodSubCat, setProdSubCat] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodOfferType, setProdOfferType] = useState('none');
  const [prodOfferValue, setProdOfferValue] = useState('');
  const [prodSignature, setProdSignature] = useState(false);
  const [prodRecommended, setProdRecommended] = useState(false);
  const [prodSpecialOffer, setProdSpecialOffer] = useState(false);
  const [prodEmoji, setProdEmoji] = useState('🍽️');
  const [prodTwoEuro, setProdTwoEuro] = useState(false);
  const [prodAvailable, setProdAvailable] = useState(true);
  const [prodAllDay, setProdAllDay] = useState(true);
  const [prodAvailStart, setProdAvailStart] = useState('09:00');
  const [prodAvailEnd, setProdAvailEnd] = useState('23:00');
  const [prodImage, setProdImage] = useState('');
  const [prodQuarter, setProdQuarter] = useState('');
  const [prodHalf, setProdHalf] = useState('');
  const [prodFull, setProdFull] = useState('');
  const [prodDietaryNote, setProdDietaryNote] = useState('');
  const [prodPopular, setProdPopular] = useState(false);
  const [prodAddonGroups, setProdAddonGroups] = useState([]);
  const [pendingDeleteProd, setPendingDeleteProd] = useState(null);
  const [pendingDeleteShopConfirm, setPendingDeleteShopConfirm] = useState(false);

  // Edit profile state
  const [name, setName] = useState(shop.name || '');
  const [cuisine, setCuisine] = useState(shop.cuisine || '');
  const [zone, setZone] = useState(shop.zone || zones[0]?.name || 'Sliema');
  const [email, setEmail] = useState(shop.email || '');
  const [phone, setPhone] = useState(shop.phone || '');
  const [altPhone, setAltPhone] = useState(shop.altPhone || '');
  const [fssaiNumber, setFssaiNumber] = useState(shop.fssaiNumber || '');
  const [gstNumber, setGstNumber] = useState(shop.gstNumber || '');
  const [partnerLoginId, setPartnerLoginId] = useState(shop.partnerLoginId || '');
  const [partnerPassword, setPartnerPassword] = useState(shop.partnerPassword || '');
  const [mainImage, setMainImage] = useState(shop.mainImage || '');
  const [coverBannerImage, setCoverBannerImage] = useState(shop.coverBannerImage || '');
  const [approvalStatus, setApprovalStatus] = useState(shop.approvalStatus || 'approved');
  const [specialMention, setSpecialMention] = useState(shop.specialMention || '');
  const [offerBadge, setOfferBadge] = useState(shop.offerBadge || '');
  const [imageOfferText, setImageOfferText] = useState(shop.imageOfferText || '');
  const [distanceKm, setDistanceKm] = useState(String(shop.distanceKm ?? 1.5));
  const [sortOrder, setSortOrder] = useState(String(shop.sortOrder ?? 99));
  const [freeDelivery, setFreeDelivery] = useState(Boolean(shop.freeDelivery));
  const [hasTopOffer, setHasTopOffer] = useState(Boolean(shop.hasTopOffer));
  const [isBranded, setIsBranded] = useState(Boolean(shop.isBranded));
  const [isNewShop, setIsNewShop] = useState(shop.isNewShop !== false);
  const [lat, setLat] = useState(shop.lat || '35.9122');
  const [lng, setLng] = useState(shop.lng || '14.5041');

  // Settings & Financial Config + Weekly 2-Slot Schedule
  const [commissionPercent, setCommissionPercent] = useState(String(shop.commissionPercent ?? 15));
  const [gstPercent, setGstPercent] = useState(String(shop.gstPercent ?? 5));
  const [bankHolder, setBankHolder] = useState(shop.bankDetails?.holderName || shop.name || '');
  const [bankName, setBankName] = useState(shop.bankDetails?.bankName || '');
  const [bankAccount, setBankAccount] = useState(shop.bankDetails?.accountNumber || '');
  const [bankCode, setBankCode] = useState(shop.bankDetails?.ibanOrIfsc || '');
  const [scheduleMode, setScheduleMode] = useState(shop.scheduleMode || 'manual');
  const [weeklySchedule, setWeeklySchedule] = useState(
    shop.weeklySchedule ||
      createDefaultWeeklySchedule(shop.openTime || '09:00', shop.closeTime || '23:00')
  );

  const liveOpen = isShopCurrentlyOpen(shop);
  const withdrawals = shop.withdrawals || [];
  const shopProducts = useMemo(
    () => foodItems.filter((f) => f.shopId === shop.id),
    [foodItems, shop.id]
  );

  const shopOrdersAll = useMemo(
    () => orders.filter((o) => o.shopId === shop.id),
    [orders, shop.id]
  );

  const filteredOrders = useMemo(() => {
    return shopOrdersAll.filter((o) => {
      const d = (o.createdAt || '').slice(0, 10);
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      return true;
    });
  }, [shopOrdersAll, fromDate, toDate]);

  const filteredWithdrawals = useMemo(() => {
    return withdrawals.filter((w) => {
      const d = (w.date || '').slice(0, 10);
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      return true;
    });
  }, [withdrawals, fromDate, toDate]);

  const commRate = Number(shop.commissionPercent ?? 15);
  const calcBreakdown = (ordList, wdList) => {
    const valid = ordList.filter((o) => o.status !== 'Cancelled');
    const delivered = ordList.filter((o) => o.status === 'Delivered');
    const cancelled = ordList.filter((o) => o.status === 'Cancelled');
    const refunded = ordList.filter((o) => Number(o.refundedAmount || 0) > 0);
    const active = ordList.filter((o) => !['Delivered', 'Cancelled'].includes(o.status));
    const grossSales = valid.reduce((s, o) => s + Number(o.total || 0), 0);
    const commissionFee = +(grossSales * (commRate / 100)).toFixed(2);
    const netEarnings = +(grossSales - commissionFee).toFixed(2);
    const totalRefunded = ordList.reduce((s, o) => s + Number(o.refundedAmount || 0), 0);
    const wdTotal = wdList.reduce((s, w) => s + Number(w.amount || 0), 0);
    const payableBalance = +Math.max(0, netEarnings - wdTotal).toFixed(2);
    return {
      validCount: valid.length,
      deliveredCount: delivered.length,
      cancelledCount: cancelled.length,
      refundedCount: refunded.length,
      activeCount: active.length,
      grossSales,
      commissionFee,
      netEarnings,
      totalRefunded,
      wdTotal,
      payableBalance,
    };
  };

  const rangeStats = calcBreakdown(filteredOrders, filteredWithdrawals);
  const allStats = calcBreakdown(shopOrdersAll, withdrawals);
  const todayEarnings = shopOrdersAll
    .filter((o) => o.status !== 'Cancelled' && (o.createdAt || '').slice(0, 10) === todayIso)
    .reduce((s, o) => s + Number(o.total || 0), 0);

  const flashSaved = (msg) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(''), 3000);
  };

  const setQuickRange = (preset) => {
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    if (preset === 'today') {
      setFromDate(today);
      setToDate(today);
    } else if (preset === '7days') {
      const start = new Date(now.getTime() - 6 * 86400000).toISOString().slice(0, 10);
      setFromDate(start);
      setToDate(today);
    } else if (preset === 'month') {
      setFromDate(`${today.slice(0, 7)}-01`);
      setToDate(today);
    } else {
      setFromDate('');
      setToDate('');
    }
  };

  const dateLabel =
    fromDate || toDate ? `${fromDate || 'Start'} to ${toDate || 'Today'}` : 'All Dates';

  const statementText = [
    `*zu online — Shop Statement*`,
    `Shop: ${shop.name} (${shop.zone})`,
    `Period: ${dateLabel}`,
    ``,
    `Orders Summary:`,
    `• Total Valid Orders: ${rangeStats.validCount} (Delivered: ${rangeStats.deliveredCount}, Pending: ${rangeStats.activeCount}, Cancelled: ${rangeStats.cancelledCount})`,
    `• Gross Sales: €${rangeStats.grossSales.toFixed(2)}`,
    `• Platform Commission (${commRate}%): -€${rangeStats.commissionFee.toFixed(2)}`,
    `• Net Shop Earnings: €${rangeStats.netEarnings.toFixed(2)}`,
    `• Withdrawals Paid: -€${rangeStats.wdTotal.toFixed(2)}`,
    `--------------------------------`,
    `Payable Balance: €${rangeStats.payableBalance.toFixed(2)}`,
    ``,
    filteredOrders.length > 0 ? `Recent Orders (${Math.min(10, filteredOrders.length)}):` : '',
    ...filteredOrders
      .slice(0, 10)
      .map(
        (o) =>
          `- ${o.id} | ${(o.createdAt || '').slice(0, 10)} | €${Number(o.total || 0).toFixed(2)} | ${o.status}`
      ),
  ]
    .filter((l) => l !== '')
    .join('\n');

  const handleSendWhatsappStatement = () => {
    const digits = toWhatsappDigits(shop.phone);
    if (!digits) {
      alert('Shop phone number is missing. Add a mobile number in Profile tab first.');
      return;
    }
    const url = `https://wa.me/${digits}?text=${encodeURIComponent(statementText)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    flashSaved(`WhatsApp statement opened for ${shop.phone}`);
  };

  const handleSendEmailStatement = () => {
    const subj = `zu online Statement (${dateLabel}) — ${shop.name}`;
    window.location.href = `mailto:${encodeURIComponent(shop.email || '')}?subject=${encodeURIComponent(
      subj
    )}&body=${encodeURIComponent(statementText)}`;
    flashSaved(`Email statement prepared for ${shop.email || shop.name}`);
  };

  const handleCopyStatement = async () => {
    try {
      await navigator.clipboard.writeText(statementText);
      setCopiedStmt(true);
      setTimeout(() => setCopiedStmt(false), 2200);
    } catch {
      window.prompt('Copy Shop Statement:', statementText);
    }
  };

  const handleExportCsv = () => {
    const header = ['Order ID', 'Date', 'Customer', 'Payment', 'Items', 'Status', 'Total (€)'];
    const rows = filteredOrders.map((o) => [
      o.id,
      (o.createdAt || '').slice(0, 10),
      (o.customerName || 'Customer').replace(/,/g, ' '),
      o.paymentMethod || '',
      (o.items || []).map((i) => `${i.qty}x ${i.name}`).join(' / ').replace(/,/g, ' '),
      o.status,
      Number(o.total || 0).toFixed(2),
    ]);
    const csv = [header, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${shop.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-statement-${dateLabel.replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Withdrawals CRUD
  const handleAddWithdrawal = (e) => {
    e.preventDefault();
    const amt = Number(wdAmount || 0);
    if (!Number.isFinite(amt) || amt <= 0) return;
    const entry = {
      id: `WD-${Date.now()}`,
      amount: amt,
      date: wdDate || todayIso,
      method: wdMethod,
      note: wdNote.trim() || 'Shop Settlement Payout',
    };
    onUpdateShop(shop.id, {
      withdrawals: [entry, ...withdrawals],
    });
    setWdAmount('');
    setWdNote('');
    flashSaved(`Withdrawal €${amt.toFixed(2)} recorded for ${shop.name}!`);
  };

  const confirmDeleteWithdrawal = () => {
    if (!pendingDeleteWd) return;
    onUpdateShop(shop.id, {
      withdrawals: withdrawals.filter((w) => w.id !== pendingDeleteWd.id),
    });
    setPendingDeleteWd(null);
    flashSaved('Withdrawal entry removed.');
  };

  // Product Menu CRUD inside this Shop
  const resetProductForm = () => {
    setEditingProductId(null);
    setProdName('');
    setProdDescription('');
    setProdCatId(foodCategories[0]?.id || '');
    setProdSubCat('');
    setProdPrice('');
    setProdOfferType('none');
    setProdOfferValue('');
    setProdSignature(false);
    setProdRecommended(false);
    setProdSpecialOffer(false);
    setProdEmoji('🍽️');
    setProdTwoEuro(false);
    setProdAvailable(true);
    setProdAllDay(true);
    setProdAvailStart('09:00');
    setProdAvailEnd('23:00');
    setProdImage('');
    setProdQuarter('');
    setProdHalf('');
    setProdFull('');
    setProdDietaryNote('');
    setProdPopular(false);
    setProdAddonGroups([]);
  };

  const startEditProduct = (prod) => {
    setEditingProductId(prod.id);
    setProdName(prod.name || '');
    setProdDescription(prod.description || '');
    setProdCatId(prod.foodCategoryId || foodCategories[0]?.id || '');
    setProdSubCat(prod.subCategory || '');
    setProdPrice(String(prod.originalPrice ?? prod.price ?? ''));
    setProdOfferType(prod.offerType || 'none');
    setProdOfferValue(prod.offerValue ? String(prod.offerValue) : '');
    setProdSignature(Boolean(prod.isSignature));
    setProdRecommended(Boolean(prod.isRecommended));
    setProdSpecialOffer(Boolean(prod.isSpecialOffer || prod.isTopOffer));
    setProdEmoji(prod.emoji || '🍽️');
    setProdTwoEuro(Boolean(prod.isTwoEuro));
    setProdAvailable(prod.isAvailable !== false);
    const hasWindow = Boolean(prod.availableStart && prod.availableEnd);
    setProdAllDay(!hasWindow);
    setProdAvailStart(prod.availableStart || '09:00');
    setProdAvailEnd(prod.availableEnd || '23:00');
    setProdImage(prod.image || '');
    const q = prod.variants?.find((v) => v.label.toLowerCase() === 'quarter' || v.label.toLowerCase() === 'qtr');
    const h = prod.variants?.find((v) => v.label.toLowerCase() === 'half');
    const f = prod.variants?.find((v) => v.label.toLowerCase() === 'full');
    setProdQuarter(q ? String(q.price) : '');
    setProdHalf(h ? String(h.price) : '');
    setProdFull(f ? String(f.price) : '');
    setProdDietaryNote(prod.dietaryNote || '');
    setProdPopular(Boolean(prod.isPopular));
    setProdAddonGroups(Array.isArray(prod.addonGroups) ? prod.addonGroups : []);
  };

  const handleProductImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const cropped = await cropImageTo500x500(file);
      setProdImage(cropped);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') setProdImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleProductSubmit = (e) => {
    e.preventDefault();
    const numericPrice = prodTwoEuro ? 2 : Number(prodPrice || 0);
    if (!prodName.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) return;

    const ov = Number(prodOfferValue || 0);
    let finalPrice = numericPrice;
    if (prodOfferType === 'percentage' && ov > 0) {
      finalPrice = Math.max(0.1, Number((numericPrice * (1 - Math.min(95, ov) / 100)).toFixed(2)));
    } else if (prodOfferType === 'amount' && ov > 0) {
      finalPrice = Math.max(0.1, Number((numericPrice - ov).toFixed(2)));
    }

    const catObj = foodCategories.find((c) => c.id === prodCatId);
    const variants = [];
    if (Number(prodQuarter) > 0) variants.push({ label: 'Quarter', price: Number(prodQuarter) });
    if (Number(prodHalf) > 0) variants.push({ label: 'Half', price: Number(prodHalf) });
    if (Number(prodFull) > 0) variants.push({ label: 'Full', price: Number(prodFull) });

    const payload = {
      name: prodName.trim(),
      description: prodDescription.trim(),
      shopId: shop.id,
      restaurant: shop.name,
      foodCategoryId: prodCatId,
      category: catObj?.name || 'Special',
      subCategory: prodSubCat.trim(),
      price: finalPrice,
      originalPrice: prodOfferType !== 'none' && ov > 0 ? numericPrice : undefined,
      offerType: prodOfferType !== 'none' && ov > 0 ? prodOfferType : 'none',
      offerValue: prodOfferType !== 'none' && ov > 0 ? ov : 0,
      isSignature: prodSignature,
      isRecommended: prodRecommended,
      isSpecialOffer: prodSpecialOffer,
      isTopOffer: prodSpecialOffer || (prodOfferType !== 'none' && ov > 0),
      emoji: prodEmoji || '🍽️',
      isTwoEuro: prodTwoEuro || finalPrice === 2,
      isAvailable: prodAvailable,
      availableStart: prodAllDay ? '' : prodAvailStart,
      availableEnd: prodAllDay ? '' : prodAvailEnd,
      image: prodImage,
      variants: variants.length > 0 ? variants : undefined,
      dietaryNote: prodDietaryNote.trim(),
      isPopular: prodPopular,
      addonGroups: sanitizeAddonGroups(prodAddonGroups),
    };

    if (editingProductId && onUpdateFoodItem) {
      onUpdateFoodItem(editingProductId, payload);
      flashSaved(`Product "${payload.name}" updated!`);
    } else if (onAddFoodItem) {
      onAddFoodItem({
        id: `food-${Date.now()}`,
        vertical: shop.vertical || 'food',
        ...payload,
      });
      flashSaved(`Product "${payload.name}" added to ${shop.name}!`);
    }
    resetProductForm();
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    onUpdateShop(shop.id, {
      name: name.trim() || shop.name,
      cuisine: cuisine.trim() || shop.cuisine,
      zone,
      email: email.trim(),
      phone: phone.trim(),
      altPhone: altPhone.trim(),
      fssaiNumber: fssaiNumber.trim(),
      gstNumber: gstNumber.trim(),
      partnerLoginId: partnerLoginId.trim().toUpperCase(),
      partnerPassword,
      mainImage,
      coverBannerImage,
      approvalStatus,
      specialMention: specialMention.trim(),
      imageOfferText: imageOfferText.trim(),
      offerBadge: offerBadge.trim(),
      distanceKm: Math.max(0.1, Number(distanceKm || 1.5)),
      sortOrder: Number(sortOrder || 99),
      freeDelivery,
      hasTopOffer,
      isBranded,
      isNewShop,
      lat: lat.trim(),
      lng: lng.trim(),
    });
    flashSaved('Restaurant details updated & synced!');
  };

  const handleSaveSettings = (e) => {
    e.preventDefault();
    onUpdateShop(shop.id, {
      commissionPercent: Number(commissionPercent || 15),
      gstPercent: Number(gstPercent || 5),
      bankDetails: {
        holderName: bankHolder.trim(),
        bankName: bankName.trim(),
        accountNumber: bankAccount.trim(),
        ibanOrIfsc: bankCode.trim().toUpperCase(),
      },
      scheduleMode,
      weeklySchedule,
    });
    flashSaved('Settings, Bank Vault & Weekly Schedule saved!');
  };

  const updateDayField = (dayKey, field, value) => {
    setWeeklySchedule((prev) => ({
      ...prev,
      [dayKey]: {
        ...(prev[dayKey] || {}),
        [field]: value,
      },
    }));
  };

  const copyMondayToWeekdays = () => {
    const mon = weeklySchedule.mon;
    setWeeklySchedule((prev) => ({
      ...prev,
      tue: { ...mon },
      wed: { ...mon },
      thu: { ...mon },
      fri: { ...mon },
      sat: { ...mon },
    }));
  };

  return (
    <div>
      {/* Top Full-Page Header Bar */}
      <div
        className="panel-card"
        style={{
          marginBottom: 14,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 14,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <button type="button" className="nav-btn" onClick={onBack}>
            <ArrowLeft size={15} /> Back to Shops
          </button>

          {shop.mainImage ? (
            <img
              src={shop.mainImage}
              alt={shop.name}
              style={{ width: 54, height: 54, borderRadius: 14, objectFit: 'cover' }}
            />
          ) : (
            <div className="brand-badge" style={{ width: 54, height: 54, fontSize: 24 }}>
              {shop.emoji || <Store size={22} />}
            </div>
          )}

          <div>
            <h1 style={{ fontSize: 22, fontWeight: 900, margin: 0 }}>{shop.name}</h1>
            <div style={{ fontSize: 12.5, color: '#64748b', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <span>{shop.zone} • {shop.cuisine}</span>
              <span className={`status-badge ${liveOpen ? 'open' : 'soon'}`}>
                {liveOpen ? 'LIVE OPEN' : 'CLOSED'} ({shop.scheduleMode === 'auto' ? 'Auto Schedule' : 'Manual'})
              </span>
              <span>• Products: <b>{shopProducts.length}</b></span>
              {shop.partnerLoginId && (
                <a
                  href={`/vendor/${shop.partnerLoginId}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    background: '#ecfeff',
                    color: '#0e7490',
                    padding: '2px 8px',
                    borderRadius: 6,
                    fontSize: 11.5,
                    fontWeight: 700,
                    textDecoration: 'none',
                  }}
                >
                  Vendor Panel: /vendor ({shop.partnerLoginId})
                </a>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {shop.approvalStatus === 'pending' && canEdit && (
            <button
              type="button"
              className="btn-primary"
              style={{ width: 'auto', background: '#16a34a', padding: '7px 14px', fontSize: 12 }}
              onClick={() => {
                setApprovalStatus('approved');
                onUpdateShop(shop.id, { approvalStatus: 'approved', isOpen: true });
                flashSaved(`${shop.name} Approved & Live on Customer Website!`);
              }}
            >
              ✓ Approve & Go Live
            </button>
          )}
          {onToggleShopOpen && (
            <button
              type="button"
              className={`status-moving-toggle ${liveOpen ? 'on' : 'off'}`}
              onClick={() => onToggleShopOpen(shop.id)}
              title="Toggle Shop ON/OFF"
            >
              <span className="status-moving-knob" />
              <span className="status-moving-text">{liveOpen ? 'ON' : 'OFF'}</span>
            </button>
          )}
          {shop.phone && (
            <a href={`tel:${shop.phone}`} className="nav-btn" style={{ textDecoration: 'none' }}>
              <PhoneCall size={14} /> {shop.phone}
            </a>
          )}
          {canDelete && onDeleteShop && (
            <button
              type="button"
              className="danger-btn"
              onClick={() => setPendingDeleteShopConfirm(true)}
            >
              <Trash2 size={14} /> Delete Shop
            </button>
          )}
        </div>
      </div>

      {savedNotice && (
        <div
          className="otp-demo-box"
          style={{ background: '#ecfdf5', borderColor: '#10b981', color: '#065f46', marginBottom: 14 }}
        >
          ✓ <b>{savedNotice}</b>
        </div>
      )}

      {/* Workspace Navigation Tabs */}
      <div className="subtab-bar" style={{ marginBottom: 14 }}>
        <button
          type="button"
          className={`nav-btn ${tab === 'statements' ? 'active' : ''}`}
          onClick={() => setTab('statements')}
        >
          <ShoppingBag size={14} /> Orders & Date Statements ({shopOrdersAll.length})
        </button>
        <button
          type="button"
          className={`nav-btn ${tab === 'products' ? 'active' : ''}`}
          onClick={() => setTab('products')}
        >
          <UtensilsCrossed size={14} /> Products Menu CRUD ({shopProducts.length})
        </button>
        <button
          type="button"
          className={`nav-btn ${tab === 'withdrawals' ? 'active' : ''}`}
          onClick={() => setTab('withdrawals')}
        >
          <Wallet size={14} /> Earnings & Withdrawals
        </button>
        <button
          type="button"
          className={`nav-btn ${tab === 'reports' ? 'active' : ''}`}
          onClick={() => setTab('reports')}
        >
          <BarChart3 size={14} /> Store Reports
        </button>
        {canEdit && (
          <>
            <button
              type="button"
              className={`nav-btn ${tab === 'edit' ? 'active' : ''}`}
              onClick={() => setTab('edit')}
            >
              <Edit2 size={14} /> Profile & Docs
            </button>
            <button
              type="button"
              className={`nav-btn ${tab === 'settings' ? 'active' : ''}`}
              onClick={() => setTab('settings')}
            >
              <Settings size={14} /> Store Config & Timing
            </button>
          </>
        )}
      </div>

      {/* ========================================================
          TAB 1: DAILY ORDERS, DATE-BY-DATE STATEMENTS, WHATSAPP & MAIL
         ======================================================== */}
      {tab === 'statements' && (
        <div style={{ display: 'grid', gap: 14 }}>
          <div className="panel-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                <div>
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Calendar size={12} /> From Date
                  </label>
                  <input
                    type="date"
                    className="form-input"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="form-label">To Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button type="button" className="nav-btn" onClick={() => setQuickRange('today')}>
                    Today
                  </button>
                  <button type="button" className="nav-btn" onClick={() => setQuickRange('7days')}>
                    Last 7 Days
                  </button>
                  <button type="button" className="nav-btn" onClick={() => setQuickRange('month')}>
                    This Month
                  </button>
                  <button type="button" className="nav-btn" onClick={() => setQuickRange('all')}>
                    All Dates
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ width: 'auto', background: '#16a34a', padding: '9px 14px', fontSize: 12 }}
                  onClick={handleSendWhatsappStatement}
                >
                  <MessageCircle size={14} /> Send on WhatsApp
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ width: 'auto', padding: '9px 14px', fontSize: 12 }}
                  onClick={handleSendEmailStatement}
                >
                  <Mail size={14} /> Send via Email
                </button>
                <button type="button" className="nav-btn" onClick={handleCopyStatement}>
                  {copiedStmt ? <Check size={14} /> : <Copy size={14} />}
                  {copiedStmt ? 'Copied!' : 'Copy Statement'}
                </button>
                <button type="button" className="nav-btn" onClick={handleExportCsv}>
                  <Download size={14} /> CSV
                </button>
              </div>
            </div>

            <div className="categories-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
              <div className="detail-subcard">
                <div className="sb-kpi-label">Daily Earnings (Today)</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#0284c7' }}>€{todayEarnings.toFixed(2)}</div>
              </div>
              <div className="detail-subcard">
                <div className="sb-kpi-label">Gross Sales ({dateLabel})</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#10b981' }}>€{rangeStats.grossSales.toFixed(2)}</div>
              </div>
              <div className="detail-subcard">
                <div className="sb-kpi-label">Commission ({commRate}%)</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#f59e0b' }}>€{rangeStats.commissionFee.toFixed(2)}</div>
              </div>
              <div className="detail-subcard">
                <div className="sb-kpi-label">Net Shop Payout</div>
                <div style={{ fontSize: 22, fontWeight: 800 }}>€{rangeStats.netEarnings.toFixed(2)}</div>
              </div>
              <div className="detail-subcard">
                <div className="sb-kpi-label">Balance Due ({dateLabel})</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#0369a1' }}>€{rangeStats.payableBalance.toFixed(2)}</div>
              </div>
            </div>

            <div className="categories-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', marginTop: 12 }}>
              <div className="detail-subcard" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <CheckCircle2 size={18} color="#16a34a" />
                <div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Delivered</div>
                  <div style={{ fontWeight: 800, fontSize: 16 }}>{rangeStats.deliveredCount}</div>
                </div>
              </div>
              <div className="detail-subcard" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Clock size={18} color="#d97706" />
                <div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Active / Pending</div>
                  <div style={{ fontWeight: 800, fontSize: 16 }}>{rangeStats.activeCount}</div>
                </div>
              </div>
              <div className="detail-subcard" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <XCircle size={18} color="#dc2626" />
                <div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Cancelled</div>
                  <div style={{ fontWeight: 800, fontSize: 16 }}>{rangeStats.cancelledCount}</div>
                </div>
              </div>
              <div className="detail-subcard" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <RotateCcw size={18} color="#0284c7" />
                <div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Refunded ({rangeStats.refundedCount})</div>
                  <div style={{ fontWeight: 800, fontSize: 16 }}>€{rangeStats.totalRefunded.toFixed(2)}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="panel-card">
            <h3 style={{ marginBottom: 10 }}>
              Orders Statement ({filteredOrders.length}) — {dateLabel}
            </h3>
            {filteredOrders.length === 0 ? (
              <p className="section-subtitle">No orders found in this date range.</p>
            ) : (
              filteredOrders.map((o) => (
                <div key={o.id} className="banner-list-item">
                  <div>
                    <b>{o.id}</b> — {o.customerName} ({o.paymentMethod})
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      {new Date(o.createdAt).toLocaleString()} •{' '}
                      {(o.items || []).map((i) => `${i.qty}× ${i.name}`).join(', ')}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <b>€{Number(o.total || 0).toFixed(2)}</b>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#0284c7' }}>{o.status}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ========================================================
          TAB 2: SHOP FOOD PRODUCTS MENU (ADD / EDIT / UPDATE / DELETE)
         ======================================================== */}
      {tab === 'products' && (
        <div className="admin-grid" style={{ marginTop: 0 }}>
          <div className="panel-card">
            <h3 style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <PlusCircle size={17} color="#0284c7" />
              {editingProductId ? `Edit Product in ${shop.name}` : `Add Product to ${shop.name}`}
            </h3>

            <form onSubmit={handleProductSubmit} style={{ display: 'grid', gap: 10 }}>
              <div>
                <label className="form-label">Product Name *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Kerala Beef Biryani"
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="form-label">Description</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Short description / ingredients..."
                  value={prodDescription}
                  onChange={(e) => setProdDescription(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="form-label">Food Category</label>
                  <select
                    className="form-input"
                    value={prodCatId}
                    onChange={(e) => setProdCatId(e.target.value)}
                  >
                    {foodCategories.map((fc) => (
                      <option key={fc.id} value={fc.id}>
                        {fc.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">Subcategory</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Dum Biryani"
                    value={prodSubCat}
                    onChange={(e) => setProdSubCat(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px', gap: 10 }}>
                <div>
                  <label className="form-label">Price (€) *</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    className="form-input"
                    placeholder="e.g. 9.50"
                    value={prodTwoEuro ? '2.00' : prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    disabled={prodTwoEuro}
                    required={!prodTwoEuro}
                  />
                </div>
                <div>
                  <label className="form-label">Icon</label>
                  <input
                    type="text"
                    className="form-input"
                    value={prodEmoji}
                    onChange={(e) => setProdEmoji(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="form-label">Offer Type</label>
                  <select
                    className="form-input"
                    value={prodOfferType}
                    onChange={(e) => setProdOfferType(e.target.value)}
                  >
                    <option value="none">No Offer</option>
                    <option value="percentage">Percentage (% OFF)</option>
                    <option value="amount">Amount (€ OFF)</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Offer Value</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    className="form-input"
                    placeholder={prodOfferType === 'percentage' ? '% off' : '€ off'}
                    value={prodOfferValue}
                    onChange={(e) => setProdOfferValue(e.target.value)}
                    disabled={prodOfferType === 'none'}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                <label className="perm-check" style={{ fontWeight: 700, color: prodSignature ? '#b45309' : undefined }}>
                  <input
                    type="checkbox"
                    checked={prodSignature}
                    onChange={(e) => setProdSignature(e.target.checked)}
                  />
                  ★ Signature Product (Top of Menu)
                </label>
                <label className="perm-check" style={{ fontWeight: 700, color: prodRecommended ? '#0284c7' : undefined }}>
                  <input
                    type="checkbox"
                    checked={prodRecommended}
                    onChange={(e) => setProdRecommended(e.target.checked)}
                  />
                  Recommended for you
                </label>
                <label className="perm-check" style={{ fontWeight: 700, color: prodSpecialOffer ? '#ea580c' : undefined }}>
                  <input
                    type="checkbox"
                    checked={prodSpecialOffer}
                    onChange={(e) => setProdSpecialOffer(e.target.checked)}
                  />
                  Special Offer
                </label>
                <label className="perm-check">
                  <input
                    type="checkbox"
                    checked={prodTwoEuro}
                    onChange={(e) => setProdTwoEuro(e.target.checked)}
                  />
                  €2 Deal Item
                </label>
                <label className="perm-check">
                  <input
                    type="checkbox"
                    checked={prodAvailable}
                    onChange={(e) => setProdAvailable(e.target.checked)}
                  />
                  Available In Stock
                </label>
                <label className="perm-check">
                  <input
                    type="checkbox"
                    checked={prodPopular}
                    onChange={(e) => setProdPopular(e.target.checked)}
                  />
                  Popular Badge
                </label>
                <label className="perm-check">
                  <input
                    type="checkbox"
                    checked={prodAllDay}
                    onChange={(e) => setProdAllDay(e.target.checked)}
                  />
                  Available All Day
                </label>
              </div>

              <div>
                <label className="form-label">Dietary / Combo Highlight Note</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Halal • * SUPER DEAL! * Fries + Soft Drink ONLY €4"
                  value={prodDietaryNote}
                  onChange={(e) => setProdDietaryNote(e.target.value)}
                />
              </div>

              <AddonGroupsEditor addonGroups={prodAddonGroups} onChange={setProdAddonGroups} />

              {!prodAllDay && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="form-label">Available From</label>
                    <input
                      type="time"
                      className="form-input"
                      value={prodAvailStart}
                      onChange={(e) => setProdAvailStart(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="form-label">Available To</label>
                    <input
                      type="time"
                      className="form-input"
                      value={prodAvailEnd}
                      onChange={(e) => setProdAvailEnd(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div className="otp-demo-box" style={{ marginBottom: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Optional Portion Prices (Quarter / Half / Full)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                  <input
                    type="number"
                    step="0.1"
                    className="form-input"
                    placeholder="Quarter €"
                    value={prodQuarter}
                    onChange={(e) => setProdQuarter(e.target.value)}
                  />
                  <input
                    type="number"
                    step="0.1"
                    className="form-input"
                    placeholder="Half €"
                    value={prodHalf}
                    onChange={(e) => setProdHalf(e.target.value)}
                  />
                  <input
                    type="number"
                    step="0.1"
                    className="form-input"
                    placeholder="Full €"
                    value={prodFull}
                    onChange={(e) => setProdFull(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="form-label">Food Photo (500×500 Auto-Crop)</label>
                <input type="file" accept="image/*" onChange={handleProductImageUpload} style={{ fontSize: 12 }} />
                {prodImage && (
                  <img
                    src={prodImage}
                    alt="Preview"
                    style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover', marginTop: 8 }}
                  />
                )}
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="btn-primary">
                  {editingProductId ? 'Update Product' : `Add Product to ${shop.name}`}
                </button>
                {editingProductId && (
                  <button type="button" className="nav-btn" onClick={resetProductForm}>
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="panel-card">
            <h3 style={{ marginBottom: 12 }}>
              {shop.name} — Menu Products ({shopProducts.length})
            </h3>
            {shopProducts.length === 0 ? (
              <p className="section-subtitle">
                No food products added to {shop.name} yet. Use the form on the left to add products directly into this shop!
              </p>
            ) : (
              shopProducts.map((item) => {
                const isAvail = item.isAvailable !== false;
                return (
                  <div key={item.id} className="banner-list-item">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          style={{ width: 48, height: 48, borderRadius: 10, objectFit: 'cover' }}
                        />
                      ) : (
                        <span style={{ fontSize: 28 }}>{item.emoji || '🍽️'}</span>
                      )}
                      <div>
                        <b>{item.name}</b>{' '}
                        <span style={{ color: '#0284c7', fontWeight: 800 }}>
                          €{Number(item.price || 0).toFixed(2)}
                        </span>
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                          {item.category}
                          {item.subCategory ? ` • ${item.subCategory}` : ''}
                          {item.variants?.length ? ` • ${item.variants.length} portions` : ''}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                      {onUpdateFoodItem && (
                        <>
                          <button
                            type="button"
                            className="nav-btn"
                            style={{
                              padding: '4px 9px',
                              fontSize: 11,
                              background: item.isRecommended ? '#0284c7' : '#f1f5f9',
                              color: item.isRecommended ? '#fff' : '#475569',
                              borderColor: item.isRecommended ? '#0284c7' : '#cbd5e1',
                            }}
                            onClick={() =>
                              onUpdateFoodItem(item.id, { isRecommended: !item.isRecommended })
                            }
                            title="Toggle Recommended for you"
                          >
                            {item.isRecommended ? '✓ Rec' : '+ Rec'}
                          </button>
                          <button
                            type="button"
                            className="nav-btn"
                            style={{
                              padding: '4px 9px',
                              fontSize: 11,
                              background:
                                item.isSpecialOffer || item.isTopOffer ? '#ea580c' : '#f1f5f9',
                              color:
                                item.isSpecialOffer || item.isTopOffer ? '#fff' : '#475569',
                              borderColor:
                                item.isSpecialOffer || item.isTopOffer ? '#ea580c' : '#cbd5e1',
                            }}
                            onClick={() => {
                              const next = !(item.isSpecialOffer || item.isTopOffer);
                              onUpdateFoodItem(item.id, {
                                isSpecialOffer: next,
                                isTopOffer: next,
                              });
                            }}
                            title="Toggle Special Offer"
                          >
                            {item.isSpecialOffer || item.isTopOffer ? '✓ Offer' : '+ Offer'}
                          </button>
                        </>
                      )}
                      {onToggleFoodAvailable && (
                        <button
                          type="button"
                          className={`status-moving-toggle ${isAvail ? 'on' : 'off'}`}
                          onClick={() => onToggleFoodAvailable(item.id)}
                          title="Toggle Stock"
                        >
                          <span className="status-moving-knob" />
                          <span className="status-moving-text">{isAvail ? 'ON' : 'OFF'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="nav-btn"
                        style={{ padding: '5px 10px', fontSize: 12 }}
                        onClick={() => startEditProduct(item)}
                      >
                        <Edit2 size={13} /> Edit
                      </button>
                      {onDeleteFoodItem && (
                        <button
                          type="button"
                          className="danger-btn"
                          style={{ padding: '5px 10px', fontSize: 12 }}
                          onClick={() => setPendingDeleteProd(item)}
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ========================================================
          TAB 3: EARNINGS & SHOP WITHDRAWALS / PAYOUTS
         ======================================================== */}
      {tab === 'withdrawals' && (
        <div className="admin-grid" style={{ marginTop: 0 }}>
          <div className="panel-card">
            <h3 style={{ marginBottom: 12 }}>Record Shop Withdrawal / Payout</h3>
            <div className="categories-grid" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: 14 }}>
              <div className="detail-subcard">
                <div className="sb-kpi-label">Total Net Earnings</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#10b981' }}>
                  €{allStats.netEarnings.toFixed(2)}
                </div>
              </div>
              <div className="detail-subcard">
                <div className="sb-kpi-label">Remaining Payable</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#0284c7' }}>
                  €{allStats.payableBalance.toFixed(2)}
                </div>
              </div>
            </div>

            <form onSubmit={handleAddWithdrawal} style={{ display: 'grid', gap: 10 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="form-label">Withdrawal Amount (€) *</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    className="form-input"
                    placeholder="e.g. 250"
                    value={wdAmount}
                    onChange={(e) => setWdAmount(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Payout Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={wdDate}
                    onChange={(e) => setWdDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="form-label">Payment Method</label>
                <select className="form-input" value={wdMethod} onChange={(e) => setWdMethod(e.target.value)}>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cash">Cash</option>
                  <option value="UPI / Instant">UPI / Instant</option>
                </select>
              </div>

              <div>
                <label className="form-label">Reference / Note</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Weekly payout ref #401"
                  value={wdNote}
                  onChange={(e) => setWdNote(e.target.value)}
                />
              </div>

              <button type="submit" className="btn-primary">
                Record Shop Withdrawal
              </button>
            </form>
          </div>

          <div className="panel-card">
            <h3 style={{ marginBottom: 12 }}>
              Withdrawals & Settlement Ledger ({withdrawals.length}) — Paid: €{allStats.wdTotal.toFixed(2)}
            </h3>
            {withdrawals.length === 0 ? (
              <p className="section-subtitle">No withdrawals recorded for {shop.name} yet.</p>
            ) : (
              withdrawals.map((w) => (
                <div key={w.id} className="banner-list-item">
                  <div>
                    <b style={{ color: '#0369a1' }}>€{Number(w.amount).toFixed(2)}</b> • {w.method}
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      {w.date} • {w.note}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="danger-btn"
                    style={{ padding: '5px 10px', fontSize: 12 }}
                    onClick={() => setPendingDeleteWd(w)}
                  >
                    <Trash2 size={13} /> Delete
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ========================================================
          TAB 4: EDIT PROFILE & DOCUMENTS
         ======================================================== */}
      {tab === 'edit' && canEdit && (
        <div className="panel-card">
          <form onSubmit={handleSaveProfile} style={{ display: 'grid', gap: 12 }}>
            <div className="otp-demo-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 0 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                <Lock size={14} /> Protected Document & Password Vault
              </span>
              <button
                type="button"
                className="nav-btn"
                style={{ padding: '4px 10px', fontSize: 12 }}
                onClick={() => setRevealSecrets((r) => !r)}
              >
                {revealSecrets ? <EyeOff size={13} /> : <Eye size={13} />}
                {revealSecrets ? 'Mask Secrets' : 'Reveal Passwords / IDs'}
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label className="form-label">Shop Name *</label>
                <input type="text" className="form-input" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div>
                <label className="form-label">Cuisine / Tagline</label>
                <input type="text" className="form-input" value={cuisine} onChange={(e) => setCuisine(e.target.value)} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
              <div>
                <label className="form-label">Email ID</label>
                <input type="email" className="form-input" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div>
                <label className="form-label">Mobile Number *</label>
                <input type="tel" className="form-input" value={phone} onChange={(e) => setPhone(e.target.value)} required />
              </div>
              <div>
                <label className="form-label">Alt Mobile</label>
                <input type="tel" className="form-input" value={altPhone} onChange={(e) => setAltPhone(e.target.value)} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
              <div>
                <label className="form-label">Zone</label>
                <select className="form-input" value={zone} onChange={(e) => setZone(e.target.value)}>
                  {zones.map((z) => (
                    <option key={z.id} value={z.name}>
                      {z.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">FSSAI Number</label>
                <input
                  type={revealSecrets ? 'text' : 'password'}
                  className="form-input"
                  value={fssaiNumber}
                  onChange={(e) => setFssaiNumber(e.target.value)}
                />
              </div>
              <div>
                <label className="form-label">GST Number (Optional)</label>
                <input
                  type={revealSecrets ? 'text' : 'password'}
                  className="form-input"
                  value={gstNumber}
                  onChange={(e) => setGstNumber(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
              <div>
                <label className="form-label">Partner Login ID</label>
                <input type="text" className="form-input" value={partnerLoginId} onChange={(e) => setPartnerLoginId(e.target.value)} />
              </div>
              <div>
                <label className="form-label">Partner Password</label>
                <input
                  type={revealSecrets ? 'text' : 'password'}
                  className="form-input"
                  value={partnerPassword}
                  onChange={(e) => setPartnerPassword(e.target.value)}
                />
              </div>
              <div>
                <label className="form-label">Coords (Lat / Lng)</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input type="text" className="form-input" value={lat} onChange={(e) => setLat(e.target.value)} />
                  <input type="text" className="form-input" value={lng} onChange={(e) => setLng(e.target.value)} />
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, alignItems: 'start' }}>
              <div className="detail-subcard">
                <label className="form-label">Outside Card Cover Image (500×500)</label>
                <input
                  type="file"
                  accept="image/*"
                  style={{ fontSize: 12, marginBottom: 6 }}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const cropped = await cropImageTo500x500(file);
                    setMainImage(cropped);
                  }}
                />
                <input
                  type="url"
                  className="form-input"
                  placeholder="Or paste Image URL (https://...)"
                  value={mainImage.startsWith('data:') ? '' : mainImage}
                  onChange={(e) => setMainImage(e.target.value)}
                  style={{ fontSize: 12, padding: '6px 10px' }}
                />
                {mainImage && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
                    <img src={mainImage} alt="Outside cover" style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 10 }} />
                    <button type="button" className="danger-btn" style={{ padding: '4px 10px', fontSize: 11 }} onClick={() => setMainImage('')}>
                      Remove
                    </button>
                  </div>
                )}
              </div>
              <div className="detail-subcard">
                <label className="form-label">Shop Top Banner Image (Shown inside Shop Page)</label>
                <input
                  type="file"
                  accept="image/*"
                  style={{ fontSize: 12, marginBottom: 6 }}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const banner = await cropBannerImage(file);
                    setCoverBannerImage(banner);
                  }}
                />
                <input
                  type="url"
                  className="form-input"
                  placeholder="Or paste Banner Image URL (https://...)"
                  value={coverBannerImage.startsWith('data:') ? '' : coverBannerImage}
                  onChange={(e) => setCoverBannerImage(e.target.value)}
                  style={{ fontSize: 12, padding: '6px 10px' }}
                />
                {coverBannerImage && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
                    <img src={coverBannerImage} alt="Top banner" style={{ width: 150, height: 60, objectFit: 'cover', borderRadius: 10 }} />
                    <button type="button" className="danger-btn" style={{ padding: '4px 10px', fontSize: 11 }} onClick={() => setCoverBannerImage('')}>
                      Remove
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'center' }}>
              <label className="perm-check">
                <input type="checkbox" checked={freeDelivery} onChange={(e) => setFreeDelivery(e.target.checked)} />
                Free Delivery Enabled
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700 }}>
                Approval Status:
                <select
                  className="form-input"
                  style={{ width: 'auto', padding: '5px 10px', fontSize: 12 }}
                  value={approvalStatus}
                  onChange={(e) => setApprovalStatus(e.target.value)}
                >
                  <option value="approved">Approved (Live)</option>
                  <option value="pending">Pending Review</option>
                </select>
              </label>
            </div>

            <div>
              <label className="form-label">Shop Special Mention</label>
              <input type="text" className="form-input" value={specialMention} onChange={(e) => setSpecialMention(e.target.value)} />
            </div>

            <div className="detail-subcard">
              <b style={{ display: 'block', marginBottom: 10 }}>Shop Offers, Card Overlays & Customer-Facing Visibility</b>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                <div>
                  <label className="form-label">Photo Overlay Promo Text (bottom-left of image)</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. FREE ITEM or 40% OFF UPTO €70"
                    value={imageOfferText}
                    onChange={(e) => setImageOfferText(e.target.value)}
                  />
                </div>
                <div>
                  <label className="form-label">Cashback / Offer Pill Text</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. 20% cashback upto €30"
                    value={offerBadge}
                    onChange={(e) => setOfferBadge(e.target.value)}
                  />
                </div>
                <div>
                  <label className="form-label">Distance (km) & Sort Priority (1 = Top)</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      className="form-input"
                      placeholder="km"
                      value={distanceKm}
                      onChange={(e) => setDistanceKm(e.target.value)}
                    />
                    <input
                      type="number"
                      step="1"
                      min="1"
                      className="form-input"
                      placeholder="Priority"
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value)}
                    />
                  </div>
                </div>
                <label className="perm-check">
                  <input type="checkbox" checked={hasTopOffer} onChange={(e) => setHasTopOffer(e.target.checked)} />
                  Mark as Top Offer
                </label>
                <label className="perm-check">
                  <input type="checkbox" checked={isBranded} onChange={(e) => setIsBranded(e.target.checked)} />
                  Show in "Top brands for you"
                </label>
                <label className="perm-check">
                  <input type="checkbox" checked={isNewShop} onChange={(e) => setIsNewShop(e.target.checked)} />
                  Show in "New on zu online"
                </label>
              </div>
            </div>

            <button type="submit" className="btn-primary" style={{ maxWidth: 300 }}>
              Save Shop Profile Changes
            </button>
          </form>
        </div>
      )}

      {/* ========================================================
          TAB 3B: STORE REPORTS (Expense, Disbursement, Transaction)
         ======================================================== */}
      {tab === 'reports' && (
        <StoreReportsSection
          activeSubPage={workspaceReportSub}
          onChangeSubPage={setWorkspaceReportSub}
          orders={shopOrdersAll}
          shops={[shop]}
          foodItems={shopProducts}
          isVendorScoped
        />
      )}

      {/* ========================================================
          TAB 5: STORE CONFIGURATION (Store Setup, Meta Data, Daily Time Schedule) + BANK & COMMISSION
         ======================================================== */}
      {tab === 'settings' && canEdit && (
        <div style={{ display: 'grid', gap: 18 }}>
          <StoreConfigSection shop={shop} onUpdateShop={onUpdateShop} />

          <div className="panel-card">
            <h3 style={{ marginTop: 0, marginBottom: 12, fontSize: 16, fontWeight: 800 }}>
              Platform Commission & Bank Payout Vault
            </h3>
            <form onSubmit={handleSaveSettings} style={{ display: 'grid', gap: 14 }}>
              <div>
                <label className="form-label">Platform Commission (%)</label>
                <input
                  type="number"
                  min="0"
                  max="50"
                  className="form-input"
                  style={{ maxWidth: 260 }}
                  value={commissionPercent}
                  onChange={(e) => setCommissionPercent(e.target.value)}
                />
              </div>

              <div className="detail-subcard">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <b style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Lock size={14} color="#0284c7" /> Bank Payout Details (Secured Vault)
                  </b>
                  <button
                    type="button"
                    className="nav-btn"
                    style={{ padding: '4px 10px', fontSize: 12 }}
                    onClick={() => setRevealSecrets((r) => !r)}
                  >
                    {revealSecrets ? 'Hide Bank Numbers' : 'Reveal Bank Numbers'}
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Account Holder Name"
                    value={bankHolder}
                    onChange={(e) => setBankHolder(e.target.value)}
                  />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Bank Name"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                  />
                  <input
                    type={revealSecrets ? 'text' : 'password'}
                    className="form-input"
                    placeholder="Account Number"
                    value={bankAccount}
                    onChange={(e) => setBankAccount(e.target.value)}
                  />
                  <input
                    type={revealSecrets ? 'text' : 'password'}
                    className="form-input"
                    placeholder="IFSC / IBAN Code"
                    value={bankCode}
                    onChange={(e) => setBankCode(e.target.value)}
                  />
                </div>
                {!revealSecrets && bankAccount && (
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 6 }}>
                    Stored Protected Account: <code>{maskSecret(bankAccount, 4)}</code>
                  </div>
                )}
              </div>

              <button type="submit" className="btn-primary" style={{ maxWidth: 280 }}>
                Save Commission & Bank Vault
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Product Popup */}
      {pendingDeleteProd && (
        <div className="modal-backdrop" onClick={() => setPendingDeleteProd(null)} style={{ zIndex: 120 }}>
          <div className="auth-card" style={{ maxWidth: 410 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <AlertTriangle size={22} color="#dc2626" />
              <h3 style={{ fontSize: 18, fontWeight: 800 }}>Delete Product?</h3>
            </div>
            <p className="section-subtitle" style={{ marginBottom: 16 }}>
              Remove <b>{pendingDeleteProd.name}</b> (€{Number(pendingDeleteProd.price || 0).toFixed(2)}) from{' '}
              <b>{shop.name}</b>?
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button type="button" className="btn-secondary" onClick={() => setPendingDeleteProd(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="danger-btn"
                onClick={() => {
                  onDeleteFoodItem(pendingDeleteProd.id);
                  if (editingProductId === pendingDeleteProd.id) resetProductForm();
                  setPendingDeleteProd(null);
                  flashSaved('Product deleted cleanly!');
                }}
              >
                Yes, Delete Product
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Withdrawal Popup */}
      {pendingDeleteWd && (
        <div className="modal-backdrop" onClick={() => setPendingDeleteWd(null)} style={{ zIndex: 120 }}>
          <div className="auth-card" style={{ maxWidth: 410 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <AlertTriangle size={22} color="#dc2626" />
              <h3 style={{ fontSize: 18, fontWeight: 800 }}>Delete Withdrawal Record?</h3>
            </div>
            <p className="section-subtitle" style={{ marginBottom: 16 }}>
              Delete withdrawal of <b>€{Number(pendingDeleteWd.amount).toFixed(2)}</b> ({pendingDeleteWd.date})?
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button type="button" className="btn-secondary" onClick={() => setPendingDeleteWd(null)}>
                Cancel
              </button>
              <button type="button" className="danger-btn" onClick={confirmDeleteWithdrawal}>
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Shop Popup */}
      {pendingDeleteShopConfirm && (
        <div className="modal-backdrop" onClick={() => setPendingDeleteShopConfirm(false)} style={{ zIndex: 120 }}>
          <div className="auth-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <AlertTriangle size={22} color="#dc2626" />
              <h3 style={{ fontSize: 18, fontWeight: 800 }}>Delete Restaurant?</h3>
            </div>
            <p className="section-subtitle" style={{ marginBottom: 16 }}>
              Delete <b>{shop.name}</b> ({shop.zone}) and all of its products from Admin Panel & Customer Website?
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button type="button" className="btn-secondary" onClick={() => setPendingDeleteShopConfirm(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="danger-btn"
                onClick={() => {
                  onDeleteShop(shop.id);
                  setPendingDeleteShopConfirm(false);
                  onBack();
                }}
              >
                Yes, Delete Shop
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
