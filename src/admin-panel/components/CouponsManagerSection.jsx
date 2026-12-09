import { useMemo, useState } from 'react';
import {
  PlusCircle,
  Search,
  Edit2,
  Trash2,
  RefreshCw,
  Tag,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

function generateCouponCode(length = 8) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function CouponSwitch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={label}
      onClick={onChange}
      style={{
        width: 42,
        height: 22,
        borderRadius: 999,
        border: 'none',
        padding: 2,
        cursor: 'pointer',
        background: checked ? '#0891b2' : '#cbd5e1',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: checked ? 'flex-end' : 'flex-start',
        transition: 'background 0.18s ease',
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

const LANG_TABS = [
  { id: 'default', label: 'Default' },
  { id: 'en', label: 'English(EN)' },
  { id: 'ml', label: 'Malayalam - മലയാളം(ML)' },
];

const COUPON_TYPES = [
  'Default',
  'First Order',
  'Zone Wise',
  'Store Wise',
  'Free Delivery',
];

export default function CouponsManagerSection({
  coupons = [],
  shops = [],
  zones = [],
  onAddCoupon,
  onUpdateCoupon,
  onToggleCoupon,
  onDeleteCoupon,
}) {
  const [activeLang, setActiveLang] = useState('default');
  const [editingId, setEditingId] = useState('');

  // Localized titles
  const [titleDefault, setTitleDefault] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [titleMl, setTitleMl] = useState('');

  // Form fields matching Store Panel Add New Coupon screenshot
  const [couponType, setCouponType] = useState('Default');
  const [codePlaceholder, setCodePlaceholder] = useState(() => generateCouponCode());
  const [code, setCode] = useState('');
  const [limitForSameUser, setLimitForSameUser] = useState('');
  const [startDate, setStartDate] = useState('');
  const [expireDate, setExpireDate] = useState('');
  const [discountType, setDiscountType] = useState('Amount');
  const [discount, setDiscount] = useState('');
  const [maxDiscount, setMaxDiscount] = useState('0');
  const [minPurchase, setMinPurchase] = useState('0');
  const [selectedShopId, setSelectedShopId] = useState('');
  const [selectedZoneId, setSelectedZoneId] = useState('');

  // Coupon List search & feedback
  const [searchText, setSearchText] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3200);
  };

  const resetForm = () => {
    setEditingId('');
    setActiveLang('default');
    setTitleDefault('');
    setTitleEn('');
    setTitleMl('');
    setCouponType('Default');
    setCode('');
    setCodePlaceholder(generateCouponCode());
    setLimitForSameUser('');
    setStartDate('');
    setExpireDate('');
    setDiscountType('Amount');
    setDiscount('');
    setMaxDiscount('0');
    setMinPurchase('0');
    setSelectedShopId('');
    setSelectedZoneId('');
    setFormError('');
  };

  const currentTitleValue =
    activeLang === 'en' ? titleEn : activeLang === 'ml' ? titleMl : titleDefault;

  const setCurrentTitleValue = (val) => {
    if (activeLang === 'en') setTitleEn(val);
    else if (activeLang === 'ml') setTitleMl(val);
    else setTitleDefault(val);
  };

  const currentTitleLabel =
    activeLang === 'en'
      ? 'Title (EN)'
      : activeLang === 'ml'
      ? 'Title (ML)'
      : 'Title (Default)';

  const handleEditClick = (cpn) => {
    setEditingId(cpn.id || cpn.code);
    setActiveLang('default');
    setTitleDefault(cpn.title || cpn.label || '');
    setTitleEn(cpn.translations?.en?.title || cpn.title || cpn.label || '');
    setTitleMl(cpn.translations?.ml?.title || '');
    setCouponType(cpn.couponType || (cpn.type === 'free_delivery' ? 'Free Delivery' : 'Default'));
    setCode(cpn.code || '');
    setLimitForSameUser(
      cpn.limitForSameUser !== undefined && cpn.limitForSameUser !== null
        ? String(cpn.limitForSameUser)
        : ''
    );
    setStartDate(cpn.startDate || '');
    setExpireDate(cpn.expireDate || '');
    const resolvedDiscType =
      cpn.discountType || (cpn.type === 'percent' ? 'Percent' : 'Amount');
    setDiscountType(resolvedDiscType);
    setDiscount(
      cpn.discount !== undefined
        ? String(cpn.discount)
        : cpn.value !== undefined
        ? String(cpn.value)
        : ''
    );
    setMaxDiscount(String(cpn.maxDiscount ?? 0));
    setMinPurchase(String(cpn.minPurchase ?? cpn.minOrder ?? 0));
    setSelectedShopId(cpn.shopId || '');
    setSelectedZoneId(cpn.zoneId || '');
    setFormError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');

    const finalTitle = (titleDefault || titleEn || titleMl).trim();
    const finalCode = (code || codePlaceholder).trim().toUpperCase();
    const numDiscount = couponType === 'Free Delivery' ? 0 : Number(discount || 0);
    const numMaxDiscount = Number(maxDiscount || 0);
    const numMinPurchase = Number(minPurchase || 0);
    const numLimit = limitForSameUser !== '' ? Math.max(0, Number(limitForSameUser)) : 0;

    if (!finalTitle) {
      setFormError('Please enter a Coupon Title.');
      return;
    }
    if (!finalCode) {
      setFormError('Please enter a Coupon Code.');
      return;
    }
    const duplicate = coupons.find(
      (c) =>
        (c.code || '').toUpperCase() === finalCode &&
        (c.id || c.code) !== editingId
    );
    if (duplicate) {
      setFormError(`Coupon code "${finalCode}" already exists.`);
      return;
    }
    if (couponType !== 'Free Delivery' && numDiscount <= 0) {
      setFormError('Please enter a Discount amount/percentage greater than 0.');
      return;
    }
    if (startDate && expireDate && expireDate < startDate) {
      setFormError('Expire date cannot be earlier than Start date.');
      return;
    }

    const matchedZone = zones.find((z) => z.id === selectedZoneId);
    const matchedShop = shops.find((s) => s.id === selectedShopId);

    const legacyType =
      couponType === 'Free Delivery'
        ? 'free_delivery'
        : discountType === 'Percent'
        ? 'percent'
        : 'flat';

    const labelSummary =
      couponType === 'Free Delivery'
        ? finalTitle || 'Free Delivery'
        : discountType === 'Percent'
        ? `${numDiscount}% OFF${numMaxDiscount > 0 ? ` (up to €${numMaxDiscount})` : ''}`
        : `Flat €${numDiscount.toFixed(2)} OFF`;

    const payload = {
      id: editingId || `cpn-${Date.now()}`,
      code: finalCode,
      title: finalTitle,
      label: labelSummary,
      translations: {
        en: { title: (titleEn || finalTitle).trim() },
        ml: { title: titleMl.trim() },
      },
      couponType,
      type: legacyType,
      discountType,
      discount: numDiscount,
      value: numDiscount,
      maxDiscount: numMaxDiscount,
      minPurchase: numMinPurchase,
      minOrder: numMinPurchase,
      limitForSameUser: numLimit,
      startDate,
      expireDate,
      shopId: couponType === 'Store Wise' ? selectedShopId : '',
      shopName: couponType === 'Store Wise' ? matchedShop?.name || '' : '',
      zoneId: couponType === 'Zone Wise' ? selectedZoneId : '',
      zoneName: couponType === 'Zone Wise' ? matchedZone?.name || '' : '',
      isActive: editingId
        ? coupons.find((c) => (c.id || c.code) === editingId)?.isActive !== false
        : true,
    };

    if (editingId) {
      onUpdateCoupon(editingId, payload);
      showToast(`Coupon "${finalCode}" updated!`);
    } else {
      onAddCoupon(payload);
      showToast(`Coupon "${finalCode}" created & saved!`);
    }
    resetForm();
  };

  const filteredCoupons = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return coupons;
    return coupons.filter(
      (c) =>
        (c.title || c.label || '').toLowerCase().includes(q) ||
        (c.translations?.ml?.title || '').toLowerCase().includes(q) ||
        (c.code || '').toLowerCase().includes(q) ||
        (c.couponType || '').toLowerCase().includes(q)
    );
  }, [coupons, searchText]);

  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 8,
    border: '1px solid #e2e8f0',
    fontSize: 13.5,
    color: '#0f172a',
    background: '#ffffff',
  };

  const labelStyle = {
    display: 'block',
    fontSize: 13,
    fontWeight: 600,
    color: '#334155',
    marginBottom: 6,
  };

  return (
    <div>
      {/* Page Heading matching Store Panel screenshot */}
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
          <PlusCircle size={20} color="#0f172a" />
          <h1 className="sb-page-heading" style={{ margin: 0, fontSize: 20 }}>
            {editingId ? 'Edit Coupon' : 'Add New Coupon'}
          </h1>
        </div>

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
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            <CheckCircle2 size={15} />
            {toastMsg}
          </div>
        )}
      </div>

      {/* Add / Edit Coupon Form Card */}
      <form
        onSubmit={handleSubmit}
        className="sb-table-card"
        style={{ padding: 22, marginBottom: 22 }}
      >
        {/* Language Underline Tabs: Default | English(EN) | Malayalam - മലയാളം(ML) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 22,
            borderBottom: '1px solid #e2e8f0',
            marginBottom: 20,
            flexWrap: 'wrap',
          }}
        >
          {LANG_TABS.map((tab) => {
            const active = activeLang === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveLang(tab.id)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  padding: '8px 2px 11px',
                  fontSize: 13.5,
                  fontWeight: active ? 700 : 500,
                  color: active ? '#0891b2' : '#475569',
                  borderBottom: active ? '2px solid #0891b2' : '2px solid transparent',
                  cursor: 'pointer',
                  marginBottom: -1,
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Title Row */}
        <div style={{ marginBottom: 18 }}>
          <label style={labelStyle}>{currentTitleLabel}</label>
          <input
            type="text"
            style={inputStyle}
            placeholder={
              activeLang === 'ml' ? 'ഉദാ: ഫ്ലാറ്റ് €2 കിഴിവ്' : 'New coupon'
            }
            value={currentTitleValue}
            onChange={(e) => setCurrentTitleValue(e.target.value)}
          />
        </div>

        {/* 4-Column Row 1: Coupon type | Code | Limit for same user | Start date */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 16,
            marginBottom: 18,
          }}
        >
          <div>
            <label style={labelStyle}>Coupon type</label>
            <select
              style={inputStyle}
              value={couponType}
              onChange={(e) => {
                const next = e.target.value;
                setCouponType(next);
                if (next === 'Free Delivery') {
                  setDiscount('0');
                }
              }}
            >
              {COUPON_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={labelStyle}>Code</label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                style={{ ...inputStyle, paddingRight: 36, textTransform: 'uppercase' }}
                placeholder={codePlaceholder}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
              />
              <button
                type="button"
                title="Generate random code"
                onClick={() => setCode(generateCouponCode())}
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 'none',
                  background: 'transparent',
                  color: '#64748b',
                  cursor: 'pointer',
                  display: 'flex',
                  padding: 4,
                }}
              >
                <RefreshCw size={14} />
              </button>
            </div>
          </div>

          <div>
            <label style={labelStyle}>Limit for same user</label>
            <input
              type="number"
              min="0"
              style={inputStyle}
              placeholder="Ex : 10"
              value={limitForSameUser}
              onChange={(e) => setLimitForSameUser(e.target.value)}
            />
          </div>

          <div>
            <label style={labelStyle}>Start date</label>
            <input
              type="date"
              style={inputStyle}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
        </div>

        {/* 4-Column Row 2: Expire date | Discount type | Discount | Max discount */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 16,
            marginBottom: 18,
          }}
        >
          <div>
            <label style={labelStyle}>Expire date</label>
            <input
              type="date"
              style={inputStyle}
              value={expireDate}
              onChange={(e) => setExpireDate(e.target.value)}
            />
          </div>

          <div>
            <label style={labelStyle}>Discount type</label>
            <select
              style={inputStyle}
              value={discountType}
              disabled={couponType === 'Free Delivery'}
              onChange={(e) => setDiscountType(e.target.value)}
            >
              <option value="Amount">Amount (€)</option>
              <option value="Percent">Percent (%)</option>
            </select>
          </div>

          <div>
            <label style={labelStyle}>Discount</label>
            <input
              type="number"
              min="0"
              step="0.01"
              style={{
                ...inputStyle,
                background: couponType === 'Free Delivery' ? '#f8fafc' : '#ffffff',
              }}
              placeholder={discountType === 'Percent' ? 'Ex : 20' : 'Ex : 5'}
              disabled={couponType === 'Free Delivery'}
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
            />
          </div>

          <div>
            <label style={labelStyle}>Max discount</label>
            <input
              type="number"
              min="0"
              step="0.01"
              style={{
                ...inputStyle,
                background: discountType === 'Amount' ? '#f1f5f9' : '#ffffff',
              }}
              value={maxDiscount}
              onChange={(e) => setMaxDiscount(e.target.value)}
            />
          </div>
        </div>

        {/* Row 3: Min purchase (+ conditional Store / Zone selector if Store Wise / Zone Wise) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 16,
            marginBottom: 14,
          }}
        >
          <div>
            <label style={labelStyle}>Min purchase</label>
            <input
              type="number"
              min="0"
              step="0.01"
              style={inputStyle}
              value={minPurchase}
              onChange={(e) => setMinPurchase(e.target.value)}
            />
          </div>

          {couponType === 'Store Wise' && (
            <div>
              <label style={labelStyle}>Select Shop</label>
              <select
                style={inputStyle}
                value={selectedShopId}
                onChange={(e) => setSelectedShopId(e.target.value)}
              >
                <option value="">All Shops</option>
                {shops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {couponType === 'Zone Wise' && (
            <div>
              <label style={labelStyle}>Select Zone</label>
              <select
                style={inputStyle}
                value={selectedZoneId}
                onChange={(e) => setSelectedZoneId(e.target.value)}
              >
                <option value="">All Zones</option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Keep 4-column proportion on desktop when no conditional select */}
          <div aria-hidden="true" />
          <div aria-hidden="true" />
        </div>

        {formError && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              color: '#dc2626',
              fontSize: 13,
              fontWeight: 600,
              marginBottom: 12,
            }}
          >
            <XCircle size={15} />
            {formError}
          </div>
        )}

        {/* Footer Buttons: Reset & Submit */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: 12,
            marginTop: 8,
          }}
        >
          <button
            type="button"
            onClick={resetForm}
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
              padding: '10px 30px',
              fontSize: 13.5,
              fontWeight: 700,
              background: '#0891b2',
              color: '#ffffff',
              cursor: 'pointer',
            }}
          >
            {editingId ? 'Update' : 'Submit'}
          </button>
        </div>
      </form>

      {/* Coupon List Card matching Store Panel bottom card */}
      <div className="sb-table-card" style={{ padding: 20 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
              Coupon List
            </h2>
            <span
              style={{
                background: '#e2e8f0',
                color: '#334155',
                borderRadius: 6,
                padding: '2px 8px',
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              {filteredCoupons.length}
            </span>
          </div>

          <div className="ym-search-group">
            <input
              type="text"
              className="ym-search-input"
              placeholder="Ex : Search by title or code"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
            <button type="button" className="ym-search-btn" aria-label="Search coupons">
              <Search size={15} />
            </button>
          </div>
        </div>

        <div className="sb-table-scroll">
          <table className="sb-data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Title</th>
                <th>Code</th>
                <th>Coupon Type</th>
                <th>Discount</th>
                <th>Min Purchase</th>
                <th>Max Discount</th>
                <th>Limit</th>
                <th>Validity</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredCoupons.length === 0 ? (
                <tr>
                  <td colSpan={11} style={{ textAlign: 'center', padding: 28, color: '#64748b' }}>
                    <Tag size={22} style={{ opacity: 0.45, marginBottom: 6 }} />
                    <div>No coupons found. Add your first coupon above.</div>
                  </td>
                </tr>
              ) : (
                filteredCoupons.map((cpn, idx) => {
                  const key = cpn.id || cpn.code;
                  const isFree =
                    cpn.couponType === 'Free Delivery' || cpn.type === 'free_delivery';
                  const isPct =
                    cpn.discountType === 'Percent' || cpn.type === 'percent';
                  const discVal = Number(cpn.discount ?? cpn.value ?? 0);
                  const minVal = Number(cpn.minPurchase ?? cpn.minOrder ?? 0);
                  const maxVal = Number(cpn.maxDiscount ?? 0);
                  const active = cpn.isActive !== false;

                  return (
                    <tr key={key}>
                      <td>{idx + 1}</td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>
                          {cpn.title || cpn.label}
                        </div>
                        {cpn.translations?.ml?.title && (
                          <div style={{ fontSize: 11.5, color: '#64748b' }}>
                            {cpn.translations.ml.title}
                          </div>
                        )}
                      </td>
                      <td>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 9px',
                            borderRadius: 6,
                            background: '#ecfeff',
                            color: '#0e7490',
                            border: '1px solid #a5f3fc',
                            fontFamily: 'monospace',
                            fontWeight: 800,
                            fontSize: 12.5,
                          }}
                        >
                          {cpn.code}
                        </span>
                      </td>
                      <td>
                        <span>{cpn.couponType || 'Default'}</span>
                        {cpn.shopName && (
                          <div style={{ fontSize: 11, color: '#64748b' }}>{cpn.shopName}</div>
                        )}
                        {cpn.zoneName && (
                          <div style={{ fontSize: 11, color: '#64748b' }}>{cpn.zoneName}</div>
                        )}
                      </td>
                      <td style={{ fontWeight: 700 }}>
                        {isFree
                          ? 'Free Delivery'
                          : isPct
                          ? `${discVal}%`
                          : `€${discVal.toFixed(2)}`}
                      </td>
                      <td>€{minVal.toFixed(2)}</td>
                      <td>€{maxVal.toFixed(2)}</td>
                      <td>{cpn.limitForSameUser ? `${cpn.limitForSameUser}x` : 'Unlimited'}</td>
                      <td style={{ fontSize: 12, color: '#475569' }}>
                        {cpn.startDate || cpn.expireDate
                          ? `${cpn.startDate || 'Now'} → ${cpn.expireDate || 'No Expiry'}`
                          : 'Always Active'}
                      </td>
                      <td>
                        <CouponSwitch
                          checked={active}
                          onChange={() => onToggleCoupon(key)}
                          label={`Toggle status for ${cpn.code}`}
                        />
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            onClick={() => handleEditClick(cpn)}
                            title="Edit coupon"
                            style={{
                              border: '1px solid #0891b2',
                              background: '#ffffff',
                              color: '#0891b2',
                              borderRadius: 6,
                              padding: '5px 8px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                            }}
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(cpn)}
                            title="Delete coupon"
                            style={{
                              border: '1px solid #ef4444',
                              background: '#ffffff',
                              color: '#ef4444',
                              borderRadius: 6,
                              padding: '5px 8px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Coupon Confirmation Popup */}
      {deleteTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div className="panel-card" style={{ maxWidth: 400, width: '100%', padding: 22 }}>
            <h3 style={{ margin: '0 0 8px', fontSize: 17, color: '#0f172a' }}>
              Delete Coupon?
            </h3>
            <p style={{ margin: '0 0 18px', fontSize: 13.5, color: '#475569' }}>
              Are you sure you want to delete coupon <b>{deleteTarget.code}</b> (
              {deleteTarget.title || deleteTarget.label})?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="nav-btn"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                style={{ background: '#dc2626' }}
                onClick={() => {
                  const key = deleteTarget.id || deleteTarget.code;
                  onDeleteCoupon(key);
                  setDeleteTarget(null);
                  showToast(`Coupon "${deleteTarget.code}" deleted.`);
                }}
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
