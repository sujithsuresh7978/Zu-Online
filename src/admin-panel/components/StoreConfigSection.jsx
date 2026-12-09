import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  ImagePlus,
  Info,
  LayoutGrid,
  Plus,
  Settings,
  Store,
  XCircle,
} from 'lucide-react';
import { cropImageTo500x500 } from '../../shared/services/imageCrop';
import {
  WEEK_DAYS,
  createDefaultWeeklySchedule,
} from '../../shared/services/timeSort';

function StoreSwitch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={label}
      onClick={onChange}
      style={{
        width: 44,
        height: 24,
        borderRadius: 999,
        border: 'none',
        padding: 3,
        cursor: 'pointer',
        background: checked ? '#0891b2' : '#cbd5e1',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: checked ? 'flex-end' : 'flex-start',
        transition: 'background 0.18s ease',
        flexShrink: 0,
      }}
    >
      <span
        style={{
          width: 18,
          height: 18,
          borderRadius: '50%',
          background: '#ffffff',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.25)',
        }}
      />
    </button>
  );
}

function parseDeliveryRange(timeStr = '20-25 min') {
  const nums = String(timeStr || '').match(/\d+/g);
  const unit = String(timeStr || '').toLowerCase().includes('hr') ? 'Hours' : 'Minutes';
  return {
    min: nums?.[0] || '10',
    max: nums?.[1] || nums?.[0] || '25',
    unit,
  };
}

const META_LANG_TABS = [
  { id: 'default', label: 'Default' },
  { id: 'en', label: 'English(EN)' },
  { id: 'ml', label: 'Malayalam - മലയാളം(ML)' },
];

export default function StoreConfigSection({
  shop,
  shops = [],
  selectedShopId,
  onSelectShop,
  onUpdateShop,
}) {
  const activeShop =
    shop || shops.find((s) => s.id === selectedShopId) || shops[0] || null;

  const [toastMsg, setToastMsg] = useState('');
  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3000);
  };

  // 1. Store Temporarily Closed Title
  const [tempClosed, setTempClosed] = useState(Boolean(activeShop?.tempClosed));
  const [tempClosedTitle, setTempClosedTitle] = useState(
    activeShop?.tempClosedTitle || 'Temporarily closed — back soon!'
  );

  // 2. Store Settings toggles (6 switches)
  const [allowScheduledOrder, setAllowScheduledOrder] = useState(
    Boolean(activeShop?.allowScheduledOrder)
  );
  const [allowDelivery, setAllowDelivery] = useState(
    activeShop?.allowDelivery !== false
  );
  const [allowTakeAway, setAllowTakeAway] = useState(
    activeShop?.allowTakeAway !== false
  );
  const [servesVeg, setServesVeg] = useState(activeShop?.servesVeg !== false);
  const [servesNonVeg, setServesNonVeg] = useState(
    activeShop?.servesNonVeg !== false
  );
  const [allowCutlery, setAllowCutlery] = useState(
    Boolean(activeShop?.allowCutlery)
  );

  // 3. Basic Settings
  const [minOrderAmount, setMinOrderAmount] = useState(
    String(activeShop?.minOrderAmount ?? 0)
  );
  const parsedTime = parseDeliveryRange(activeShop?.time);
  const [deliveryMin, setDeliveryMin] = useState(
    String(activeShop?.deliveryTimeMin ?? parsedTime.min)
  );
  const [deliveryMax, setDeliveryMax] = useState(
    String(activeShop?.deliveryTimeMax ?? parsedTime.max)
  );
  const [deliveryUnit, setDeliveryUnit] = useState(
    activeShop?.deliveryTimeUnit || parsedTime.unit
  );
  const [gstEnabled, setGstEnabled] = useState(
    activeShop?.gstEnabled !== undefined
      ? Boolean(activeShop.gstEnabled)
      : Number(activeShop?.gstPercent ?? 5) > 0
  );
  const [gstPercent, setGstPercent] = useState(
    String(activeShop?.gstPercent ?? 5)
  );

  // 4. Store Meta Data & Meta Image (1:1)
  const [metaLang, setMetaLang] = useState('default');
  const [metaTitleDefault, setMetaTitleDefault] = useState(
    activeShop?.metaData?.default?.title || ''
  );
  const [metaDescDefault, setMetaDescDefault] = useState(
    activeShop?.metaData?.default?.description || ''
  );
  const [metaTitleEn, setMetaTitleEn] = useState(
    activeShop?.metaData?.en?.title || ''
  );
  const [metaDescEn, setMetaDescEn] = useState(
    activeShop?.metaData?.en?.description || ''
  );
  const [metaTitleMl, setMetaTitleMl] = useState(
    activeShop?.metaData?.ml?.title || ''
  );
  const [metaDescMl, setMetaDescMl] = useState(
    activeShop?.metaData?.ml?.description || ''
  );
  const [metaImage, setMetaImage] = useState(activeShop?.metaImage || '');

  // 5. Daily Time Schedule
  const [scheduleMode, setScheduleMode] = useState(
    activeShop?.scheduleMode || 'auto'
  );
  const [weeklySchedule, setWeeklySchedule] = useState(() =>
    activeShop?.weeklySchedule ||
    createDefaultWeeklySchedule(
      activeShop?.openTime || '09:00',
      activeShop?.closeTime || '23:00'
    )
  );

  useEffect(() => {
    if (!activeShop) return;
    const pTime = parseDeliveryRange(activeShop.time);
    setTempClosed(Boolean(activeShop.tempClosed));
    setTempClosedTitle(
      activeShop.tempClosedTitle || 'Temporarily closed — back soon!'
    );
    setAllowScheduledOrder(Boolean(activeShop.allowScheduledOrder));
    setAllowDelivery(activeShop.allowDelivery !== false);
    setAllowTakeAway(activeShop.allowTakeAway !== false);
    setServesVeg(activeShop.servesVeg !== false);
    setServesNonVeg(activeShop.servesNonVeg !== false);
    setAllowCutlery(Boolean(activeShop.allowCutlery));
    setMinOrderAmount(String(activeShop.minOrderAmount ?? 0));
    setDeliveryMin(String(activeShop.deliveryTimeMin ?? pTime.min));
    setDeliveryMax(String(activeShop.deliveryTimeMax ?? pTime.max));
    setDeliveryUnit(activeShop.deliveryTimeUnit || pTime.unit);
    setGstEnabled(
      activeShop.gstEnabled !== undefined
        ? Boolean(activeShop.gstEnabled)
        : Number(activeShop.gstPercent ?? 5) > 0
    );
    setGstPercent(String(activeShop.gstPercent ?? 5));
    setMetaTitleDefault(activeShop.metaData?.default?.title || '');
    setMetaDescDefault(activeShop.metaData?.default?.description || '');
    setMetaTitleEn(activeShop.metaData?.en?.title || '');
    setMetaDescEn(activeShop.metaData?.en?.description || '');
    setMetaTitleMl(activeShop.metaData?.ml?.title || '');
    setMetaDescMl(activeShop.metaData?.ml?.description || '');
    setMetaImage(activeShop.metaImage || '');
    setScheduleMode(activeShop.scheduleMode || 'auto');
    setWeeklySchedule(
      activeShop.weeklySchedule ||
        createDefaultWeeklySchedule(
          activeShop.openTime || '09:00',
          activeShop.closeTime || '23:00'
        )
    );
  }, [activeShop?.id]);

  if (!activeShop) {
    return (
      <div className="panel-card" style={{ padding: 24 }}>
        <p style={{ margin: 0, color: '#64748b' }}>
          No shops available yet. Add a restaurant first to configure Store Setup.
        </p>
      </div>
    );
  }

  const handleToggleTempClosed = () => {
    const next = !tempClosed;
    setTempClosed(next);
    onUpdateShop(activeShop.id, {
      tempClosed: next,
      tempClosedTitle: tempClosedTitle.trim() || 'Temporarily closed — back soon!',
    });
    showToast(
      next
        ? `${activeShop.name} marked Temporarily Closed on Customer App`
        : `${activeShop.name} reopened for Customer Orders`
    );
  };

  const handleResetBasicAndSettings = () => {
    const pTime = parseDeliveryRange(activeShop.time);
    setAllowScheduledOrder(Boolean(activeShop.allowScheduledOrder));
    setAllowDelivery(activeShop.allowDelivery !== false);
    setAllowTakeAway(activeShop.allowTakeAway !== false);
    setServesVeg(activeShop.servesVeg !== false);
    setServesNonVeg(activeShop.servesNonVeg !== false);
    setAllowCutlery(Boolean(activeShop.allowCutlery));
    setMinOrderAmount(String(activeShop.minOrderAmount ?? 0));
    setDeliveryMin(String(activeShop.deliveryTimeMin ?? pTime.min));
    setDeliveryMax(String(activeShop.deliveryTimeMax ?? pTime.max));
    setDeliveryUnit(activeShop.deliveryTimeUnit || pTime.unit);
    setGstEnabled(
      activeShop.gstEnabled !== undefined
        ? Boolean(activeShop.gstEnabled)
        : Number(activeShop.gstPercent ?? 5) > 0
    );
    setGstPercent(String(activeShop.gstPercent ?? 5));
    showToast('Form values reset to saved store config.');
  };

  const handleUpdateBasicAndSettings = (e) => {
    e.preventDefault();
    const minVal = Math.max(0, Number(deliveryMin || 10));
    const maxVal = Math.max(minVal, Number(deliveryMax || 25));
    const unitSuffix = deliveryUnit === 'Hours' ? 'hr' : 'min';

    onUpdateShop(activeShop.id, {
      tempClosed,
      tempClosedTitle: tempClosedTitle.trim() || 'Temporarily closed — back soon!',
      allowScheduledOrder,
      allowDelivery,
      allowTakeAway,
      servesVeg,
      servesNonVeg,
      allowCutlery,
      minOrderAmount: Math.max(0, Number(minOrderAmount || 0)),
      deliveryTimeMin: minVal,
      deliveryTimeMax: maxVal,
      deliveryTimeUnit: deliveryUnit,
      time: `${minVal}-${maxVal} ${unitSuffix}`,
      gstEnabled,
      gstPercent: gstEnabled ? Math.max(0, Number(gstPercent || 0)) : 0,
      metaData: {
        default: {
          title: metaTitleDefault.trim(),
          description: metaDescDefault.trim(),
        },
        en: {
          title: (metaTitleEn || metaTitleDefault).trim(),
          description: (metaDescEn || metaDescDefault).trim(),
        },
        ml: {
          title: metaTitleMl.trim(),
          description: metaDescMl.trim(),
        },
      },
      metaImage: metaImage.trim(),
    });
    showToast(`Store Setup & Basic Settings updated for ${activeShop.name}!`);
  };

  const handleMetaImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const cropped = await cropImageTo500x500(file);
      setMetaImage(cropped);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') setMetaImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveMetaData = () => {
    onUpdateShop(activeShop.id, {
      metaData: {
        default: {
          title: metaTitleDefault.trim(),
          description: metaDescDefault.trim(),
        },
        en: {
          title: (metaTitleEn || metaTitleDefault).trim(),
          description: (metaDescEn || metaDescDefault).trim(),
        },
        ml: {
          title: metaTitleMl.trim(),
          description: metaDescMl.trim(),
        },
      },
      metaImage: metaImage.trim(),
    });
    showToast(`Store Meta Data & Meta Image saved for ${activeShop.name}!`);
  };

  const persistSchedule = (nextSchedule, nextMode = scheduleMode) => {
    setWeeklySchedule(nextSchedule);
    setScheduleMode(nextMode);
    onUpdateShop(activeShop.id, {
      scheduleMode: nextMode,
      weeklySchedule: nextSchedule,
    });
  };

  const handleRemoveSlot = (dayKey, slotNum) => {
    const cur = weeklySchedule[dayKey] || {};
    let nextDay;
    if (slotNum === 1) {
      if (cur.slot2Start && cur.slot2End) {
        nextDay = {
          enabled: true,
          slot1Start: cur.slot2Start,
          slot1End: cur.slot2End,
          slot2Start: '',
          slot2End: '',
        };
      } else {
        nextDay = {
          enabled: false,
          slot1Start: '',
          slot1End: '',
          slot2Start: '',
          slot2End: '',
        };
      }
    } else {
      nextDay = {
        ...cur,
        slot2Start: '',
        slot2End: '',
      };
    }
    const next = { ...weeklySchedule, [dayKey]: nextDay };
    persistSchedule(next);
    showToast('Schedule slot updated.');
  };

  const handleAddSlot = (dayKey) => {
    const cur = weeklySchedule[dayKey] || {};
    let nextDay;
    if (!cur.enabled || !cur.slot1Start || !cur.slot1End) {
      nextDay = {
        enabled: true,
        slot1Start: '12:00',
        slot1End: '22:54',
        slot2Start: '',
        slot2End: '',
      };
    } else if (!cur.slot2Start || !cur.slot2End) {
      nextDay = {
        ...cur,
        enabled: true,
        slot2Start: '18:00',
        slot2End: '23:00',
      };
    } else {
      showToast('Maximum 2 split time slots per day reached.');
      return;
    }
    const next = { ...weeklySchedule, [dayKey]: nextDay };
    persistSchedule(next);
    showToast('Time slot added!');
  };

  const handleChangeSlotTime = (dayKey, field, val) => {
    const cur = weeklySchedule[dayKey] || { enabled: true };
    const next = {
      ...weeklySchedule,
      [dayKey]: {
        ...cur,
        enabled: true,
        [field]: val,
      },
    };
    persistSchedule(next);
  };

  const currentMetaTitle =
    metaLang === 'en'
      ? metaTitleEn
      : metaLang === 'ml'
      ? metaTitleMl
      : metaTitleDefault;
  const currentMetaDesc =
    metaLang === 'en'
      ? metaDescEn
      : metaLang === 'ml'
      ? metaDescMl
      : metaDescDefault;

  const setCurrentMetaTitle = (val) => {
    if (metaLang === 'en') setMetaTitleEn(val);
    else if (metaLang === 'ml') setMetaTitleMl(val);
    else setMetaTitleDefault(val);
  };
  const setCurrentMetaDesc = (val) => {
    if (metaLang === 'en') setMetaDescEn(val);
    else if (metaLang === 'ml') setMetaDescMl(val);
    else setMetaDescDefault(val);
  };

  const metaLangSuffix =
    metaLang === 'en' ? 'EN' : metaLang === 'ml' ? 'ML' : 'Default';

  const settingToggles = [
    {
      key: 'scheduled',
      label: 'Scheduled Order',
      hint: 'Allow customers to schedule orders for a future date and time at checkout.',
      checked: allowScheduledOrder,
      onToggle: () => setAllowScheduledOrder((v) => !v),
    },
    {
      key: 'delivery',
      label: 'Delivery',
      hint: 'Enable home delivery option for this store.',
      checked: allowDelivery,
      onToggle: () => setAllowDelivery((v) => !v),
    },
    {
      key: 'takeaway',
      label: 'Take Away',
      hint: 'Allow customers to self-pickup orders directly from your store.',
      checked: allowTakeAway,
      onToggle: () => setAllowTakeAway((v) => !v),
    },
    {
      key: 'veg',
      label: 'Veg',
      hint: 'Mark this store as serving Vegetarian dishes.',
      checked: servesVeg,
      onToggle: () => setServesVeg((v) => !v),
    },
    {
      key: 'nonveg',
      label: 'Non Veg',
      hint: 'Mark this store as serving Non-Vegetarian dishes.',
      checked: servesNonVeg,
      onToggle: () => setServesNonVeg((v) => !v),
    },
    {
      key: 'cutlery',
      label: 'Cutlery',
      hint: 'Let customers request disposable cutlery at Cart / Checkout.',
      checked: allowCutlery,
      onToggle: () => setAllowCutlery((v) => !v),
    },
  ];

  const cardStyle = {
    background: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: 12,
    padding: 20,
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
    marginBottom: 18,
  };

  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 8,
    border: '1px solid #e2e8f0',
    fontSize: 13.5,
    color: '#0f172a',
    background: '#ffffff',
  };

  return (
    <div>
      {/* Header Row matching Store Setup screenshot */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          marginBottom: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Settings size={21} color="#0f172a" />
          <h1 className="sb-page-heading" style={{ margin: 0, fontSize: 20 }}>
            Store Setup
          </h1>
          <span
            style={{
              background: '#ecfeff',
              color: '#0e7490',
              border: '1px solid #a5f3fc',
              borderRadius: 999,
              padding: '3px 10px',
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            {activeShop.name}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {typeof onSelectShop === 'function' && shops.length > 1 && (
            <select
              className="form-input"
              style={{ minWidth: 210, padding: '8px 12px', fontSize: 13, fontWeight: 600 }}
              value={activeShop.id}
              onChange={(e) => onSelectShop(e.target.value)}
              aria-label="Select store to configure"
            >
              {shops.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.zone})
                </option>
              ))}
            </select>
          )}

          {toastMsg && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 14px',
                borderRadius: 8,
                background: '#ecfdf5',
                border: '1px solid #a7f3d0',
                color: '#065f46',
                fontSize: 12.5,
                fontWeight: 700,
              }}
            >
              <CheckCircle2 size={14} />
              {toastMsg}
            </div>
          )}
        </div>
      </div>

      {/* Card 1: Store Temporarily Closed Title */}
      <div style={cardStyle}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 14.5, color: '#0f172a' }}>
            <Store size={17} color="#334155" />
            Store Temporarily Closed Title
          </div>
          <StoreSwitch
            checked={tempClosed}
            onChange={handleToggleTempClosed}
            label="Toggle Store Temporarily Closed"
          />
        </div>
        {tempClosed && (
          <div style={{ marginTop: 12 }}>
            <input
              type="text"
              style={inputStyle}
              placeholder="e.g. Closed for kitchen maintenance — back in 30 mins"
              value={tempClosedTitle}
              onChange={(e) => {
                const val = e.target.value;
                setTempClosedTitle(val);
                onUpdateShop(activeShop.id, { tempClosed: true, tempClosedTitle: val });
              }}
            />
          </div>
        )}
      </div>

      {/* Form wrapping Card 2 (Store Settings) + Card 3 (Basic Settings) */}
      <form onSubmit={handleUpdateBasicAndSettings}>
        {/* Card 2: Store Settings (6-toggle grid) */}
        <div style={cardStyle}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontWeight: 700,
              fontSize: 15,
              color: '#0f172a',
              paddingBottom: 12,
              borderBottom: '1px solid #f1f5f9',
              marginBottom: 16,
            }}
          >
            <Settings size={17} color="#334155" />
            Store Settings
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
              gap: 14,
            }}
          >
            {settingToggles.map((item) => (
              <div
                key={item.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '10px 14px',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  background: '#ffffff',
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 13.5,
                    fontWeight: 600,
                    color: '#334155',
                  }}
                >
                  {item.label}
                  <span title={item.hint} style={{ display: 'inline-flex', color: '#64748b', cursor: 'help' }}>
                    <Info size={13} />
                  </span>
                </span>
                <StoreSwitch
                  checked={item.checked}
                  onChange={item.onToggle}
                  label={item.label}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Card 3: Basic Settings */}
        <div style={cardStyle}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontWeight: 700,
              fontSize: 15,
              color: '#0f172a',
              paddingBottom: 12,
              borderBottom: '1px solid #f1f5f9',
              marginBottom: 16,
            }}
          >
            <Settings size={17} color="#334155" />
            Basic Settings
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 18,
            }}
          >
            {/* Minimum Order Amount */}
            <div>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#334155',
                  marginBottom: 8,
                }}
              >
                Minimum Order Amount (€)
                <span
                  title="Customers cannot proceed to checkout below this item subtotal."
                  style={{ display: 'inline-flex', color: '#64748b', cursor: 'help' }}
                >
                  <Info size={13} />
                </span>
              </label>
              <input
                type="number"
                min="0"
                step="0.5"
                style={inputStyle}
                value={minOrderAmount}
                onChange={(e) => setMinOrderAmount(e.target.value)}
              />
            </div>

            {/* Approx Delivery Time */}
            <div>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#334155',
                  marginBottom: 8,
                }}
              >
                Approx Delivery Time
                <span
                  title="Displayed on Store Cards and Store Page (Min – Max Unit)."
                  style={{ display: 'inline-flex', color: '#64748b', cursor: 'help' }}
                >
                  <Info size={13} />
                </span>
              </label>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 1.2fr',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  overflow: 'hidden',
                }}
              >
                <input
                  type="number"
                  min="1"
                  style={{
                    border: 'none',
                    borderRight: '1px solid #f1f5f9',
                    padding: '10px 12px',
                    fontSize: 13.5,
                    width: '100%',
                  }}
                  value={deliveryMin}
                  onChange={(e) => setDeliveryMin(e.target.value)}
                />
                <input
                  type="number"
                  min="1"
                  style={{
                    border: 'none',
                    borderRight: '1px solid #f1f5f9',
                    padding: '10px 12px',
                    fontSize: 13.5,
                    width: '100%',
                  }}
                  value={deliveryMax}
                  onChange={(e) => setDeliveryMax(e.target.value)}
                />
                <select
                  style={{
                    border: 'none',
                    padding: '10px 10px',
                    fontSize: 13.5,
                    background: '#ffffff',
                    width: '100%',
                  }}
                  value={deliveryUnit}
                  onChange={(e) => setDeliveryUnit(e.target.value)}
                >
                  <option value="Minutes">Minutes</option>
                  <option value="Hours">Hours</option>
                </select>
              </div>
            </div>
          </div>

          {/* Gst + toggle + input */}
          <div style={{ marginTop: 18, maxWidth: 460 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 8,
              }}
            >
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#334155',
                }}
              >
                Gst (%)
                <span
                  title="When ON, Cart & Checkout charge this GST % on orders from this store. Turn OFF for 0% GST."
                  style={{ display: 'inline-flex', color: '#64748b', cursor: 'help' }}
                >
                  <Info size={13} />
                </span>
              </label>
              <StoreSwitch
                checked={gstEnabled}
                onChange={() => setGstEnabled((v) => !v)}
                label="Toggle GST"
              />
            </div>
            <input
              type="number"
              min="0"
              max="30"
              step="0.5"
              disabled={!gstEnabled}
              placeholder={gstEnabled ? 'e.g. 5' : 'GST Disabled (0%)'}
              style={{
                ...inputStyle,
                background: gstEnabled ? '#ffffff' : '#f8fafc',
                color: gstEnabled ? '#0f172a' : '#94a3b8',
              }}
              value={gstEnabled ? gstPercent : ''}
              onChange={(e) => setGstPercent(e.target.value)}
            />
          </div>

          {/* Footer Reset + Update buttons matching screenshot 1 */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              alignItems: 'center',
              gap: 12,
              marginTop: 22,
            }}
          >
            <button
              type="button"
              onClick={handleResetBasicAndSettings}
              style={{
                border: 'none',
                borderRadius: 8,
                padding: '10px 26px',
                fontSize: 13.5,
                fontWeight: 700,
                background: '#f1f5f9',
                color: '#334155',
                cursor: 'pointer',
              }}
            >
              Reset
            </button>
            <button
              type="submit"
              style={{
                border: 'none',
                borderRadius: 8,
                padding: '10px 28px',
                fontSize: 13.5,
                fontWeight: 700,
                background: '#0891b2',
                color: '#ffffff',
                cursor: 'pointer',
              }}
            >
              Update
            </button>
          </div>
        </div>
      </form>

      {/* Card 4: Store Meta Data & Store Meta Image (Screenshot 2) */}
      <div style={cardStyle}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontWeight: 700,
            fontSize: 15,
            color: '#0f172a',
            paddingBottom: 12,
            borderBottom: '1px solid #f1f5f9',
            marginBottom: 16,
          }}
        >
          <Store size={17} color="#334155" />
          Store Meta Data
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 18,
          }}
        >
          {/* Left sub-card: Language tabs + Meta title + Meta description */}
          <div
            style={{
              border: '1px solid #f1f5f9',
              borderRadius: 10,
              padding: 16,
              background: '#ffffff',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 18,
                borderBottom: '1px solid #e2e8f0',
                marginBottom: 16,
                flexWrap: 'wrap',
              }}
            >
              {META_LANG_TABS.map((t) => {
                const active = metaLang === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setMetaLang(t.id)}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      padding: '6px 2px 10px',
                      fontSize: 13,
                      fontWeight: active ? 700 : 500,
                      color: active ? '#0891b2' : '#475569',
                      borderBottom: active
                        ? '2px solid #0891b2'
                        : '2px solid transparent',
                      cursor: 'pointer',
                      marginBottom: -1,
                    }}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                Meta title ({metaLangSuffix})
              </label>
              <input
                type="text"
                style={inputStyle}
                placeholder="Meta title"
                value={currentMetaTitle}
                onChange={(e) => setCurrentMetaTitle(e.target.value)}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                Meta description ({metaLangSuffix})
              </label>
              <textarea
                rows={4}
                style={{ ...inputStyle, resize: 'vertical' }}
                placeholder="Meta description"
                value={currentMetaDesc}
                onChange={(e) => setCurrentMetaDesc(e.target.value)}
              />
            </div>
          </div>

          {/* Right sub-card: Store Meta Image (1:1) */}
          <div
            style={{
              border: '1px solid #f1f5f9',
              borderRadius: 10,
              padding: 16,
              background: '#ffffff',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontWeight: 700,
                fontSize: 14.5,
                color: '#0f172a',
                marginBottom: 14,
              }}
            >
              <LayoutGrid size={16} color="#334155" />
              Store Meta Image
            </div>

            <div style={{ fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 10 }}>
              Meta Image <span style={{ color: '#0891b2' }}>(1:1)</span>
            </div>

            <label
              style={{
                width: 142,
                height: 142,
                borderRadius: 10,
                border: '1.5px dashed #cbd5e1',
                background: '#ecfdf5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                overflow: 'hidden',
                position: 'relative',
              }}
            >
              {metaImage ? (
                <img
                  src={metaImage}
                  alt="Store Meta"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <div style={{ textAlign: 'center', color: '#64748b' }}>
                  <ImagePlus size={34} color="#94a3b8" />
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handleMetaImageUpload}
                style={{ display: 'none' }}
              />
            </label>

            {metaImage && (
              <button
                type="button"
                onClick={() => setMetaImage('')}
                style={{
                  marginTop: 10,
                  border: '1px solid #fecaca',
                  background: '#fef2f2',
                  color: '#dc2626',
                  borderRadius: 6,
                  padding: '4px 10px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Remove Meta Image
              </button>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 18 }}>
          <button
            type="button"
            onClick={handleSaveMetaData}
            style={{
              border: 'none',
              borderRadius: 8,
              padding: '10px 26px',
              fontSize: 13.5,
              fontWeight: 700,
              background: '#0891b2',
              color: '#ffffff',
              cursor: 'pointer',
            }}
          >
            Save Changes
          </button>
        </div>
      </div>

      {/* Card 5: Daily Time Schedule (Screenshot 3) */}
      <div style={cardStyle}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            paddingBottom: 12,
            borderBottom: '1px solid #f1f5f9',
            marginBottom: 10,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontWeight: 700,
              fontSize: 15,
              color: '#0f172a',
            }}
          >
            <Calendar size={17} color="#334155" />
            Daily Time Schedule
          </div>

          <button
            type="button"
            className={`nav-btn ${scheduleMode === 'auto' ? 'active' : ''}`}
            style={{ fontSize: 12, padding: '5px 12px' }}
            onClick={() => {
              const nextMode = scheduleMode === 'auto' ? 'manual' : 'auto';
              persistSchedule(weeklySchedule, nextMode);
              showToast(
                nextMode === 'auto'
                  ? 'Daily Time Schedule Auto Mode enabled!'
                  : 'Switched to Manual Open/Close mode.'
              );
            }}
          >
            {scheduleMode === 'auto' ? 'Auto Schedule: ON' : 'Auto Schedule: OFF (Manual)'}
          </button>
        </div>

        <div style={{ display: 'grid' }}>
          {WEEK_DAYS.map((day, idx) => {
            const cfg = weeklySchedule[day.key] || {};
            const hasSlot1 = Boolean(cfg.enabled && cfg.slot1Start && cfg.slot1End);
            const hasSlot2 = Boolean(cfg.enabled && cfg.slot2Start && cfg.slot2End);

            return (
              <div
                key={day.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  flexWrap: 'wrap',
                  padding: '14px 4px',
                  borderBottom:
                    idx < WEEK_DAYS.length - 1 ? '1px solid #f1f5f9' : 'none',
                }}
              >
                <div
                  style={{
                    minWidth: 110,
                    fontSize: 13.5,
                    fontWeight: 600,
                    color: '#475569',
                  }}
                >
                  {day.label} :
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    flexWrap: 'wrap',
                    flex: 1,
                  }}
                >
                  {!hasSlot1 && !hasSlot2 && (
                    <span
                      style={{
                        padding: '6px 12px',
                        borderRadius: 8,
                        background: '#fef2f2',
                        color: '#dc2626',
                        fontSize: 12.5,
                        fontWeight: 700,
                      }}
                    >
                      Closed / Off Day
                    </span>
                  )}

                  {hasSlot1 && (
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div
                        style={{
                          border: '1px solid #cbd5e1',
                          borderRadius: 6,
                          padding: '6px 12px',
                          background: '#ffffff',
                          minWidth: 125,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 5,
                            fontSize: 11.5,
                            color: '#334155',
                            fontWeight: 600,
                            marginBottom: 2,
                          }}
                        >
                          <Clock size={12} /> Opening Time
                        </div>
                        <input
                          type="time"
                          value={cfg.slot1Start || '12:00'}
                          onChange={(e) =>
                            handleChangeSlotTime(day.key, 'slot1Start', e.target.value)
                          }
                          style={{
                            border: 'none',
                            fontSize: 13,
                            fontWeight: 600,
                            color: '#475569',
                            padding: 0,
                            background: 'transparent',
                          }}
                        />
                      </div>

                      <div
                        style={{
                          border: '1px solid #cbd5e1',
                          borderRadius: 6,
                          padding: '6px 12px',
                          background: '#ffffff',
                          minWidth: 125,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 5,
                            fontSize: 11.5,
                            color: '#334155',
                            fontWeight: 600,
                            marginBottom: 2,
                          }}
                        >
                          <Clock size={12} /> Closing Time
                        </div>
                        <input
                          type="time"
                          value={cfg.slot1End || '22:54'}
                          onChange={(e) =>
                            handleChangeSlotTime(day.key, 'slot1End', e.target.value)
                          }
                          style={{
                            border: 'none',
                            fontSize: 13,
                            fontWeight: 600,
                            color: '#475569',
                            padding: 0,
                            background: 'transparent',
                          }}
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveSlot(day.key, 1)}
                        title="Remove slot 1"
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: '#ef4444',
                          cursor: 'pointer',
                          padding: 2,
                          display: 'inline-flex',
                        }}
                      >
                        <XCircle size={18} />
                      </button>
                    </div>
                  )}

                  {hasSlot2 && (
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div
                        style={{
                          border: '1px solid #cbd5e1',
                          borderRadius: 6,
                          padding: '6px 12px',
                          background: '#ffffff',
                          minWidth: 125,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 5,
                            fontSize: 11.5,
                            color: '#334155',
                            fontWeight: 600,
                            marginBottom: 2,
                          }}
                        >
                          <Clock size={12} /> Opening Time
                        </div>
                        <input
                          type="time"
                          value={cfg.slot2Start || '18:00'}
                          onChange={(e) =>
                            handleChangeSlotTime(day.key, 'slot2Start', e.target.value)
                          }
                          style={{
                            border: 'none',
                            fontSize: 13,
                            fontWeight: 600,
                            color: '#475569',
                            padding: 0,
                            background: 'transparent',
                          }}
                        />
                      </div>

                      <div
                        style={{
                          border: '1px solid #cbd5e1',
                          borderRadius: 6,
                          padding: '6px 12px',
                          background: '#ffffff',
                          minWidth: 125,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 5,
                            fontSize: 11.5,
                            color: '#334155',
                            fontWeight: 600,
                            marginBottom: 2,
                          }}
                        >
                          <Clock size={12} /> Closing Time
                        </div>
                        <input
                          type="time"
                          value={cfg.slot2End || '23:00'}
                          onChange={(e) =>
                            handleChangeSlotTime(day.key, 'slot2End', e.target.value)
                          }
                          style={{
                            border: 'none',
                            fontSize: 13,
                            fontWeight: 600,
                            color: '#475569',
                            padding: 0,
                            background: 'transparent',
                          }}
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveSlot(day.key, 2)}
                        title="Remove slot 2"
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: '#ef4444',
                          cursor: 'pointer',
                          padding: 2,
                          display: 'inline-flex',
                        }}
                      >
                        <XCircle size={18} />
                      </button>
                    </div>
                  )}

                  {!(hasSlot1 && hasSlot2) && (
                    <button
                      type="button"
                      onClick={() => handleAddSlot(day.key)}
                      title={`Add time slot for ${day.label}`}
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 6,
                        border: 'none',
                        background: '#0891b2',
                        color: '#ffffff',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      <Plus size={15} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
