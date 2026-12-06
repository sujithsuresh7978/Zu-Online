import { useState } from 'react';
import {
  X,
  Store,
  Wallet,
  Settings,
  Edit2,
  Eye,
  EyeOff,
  Lock,
  Clock,
  CheckCircle2,
  XCircle,
  RotateCcw,
} from 'lucide-react';
import { cropImageTo500x500 } from '../../shared/services/imageCrop';
import { maskSecret } from '../../shared/services/security';
import {
  WEEK_DAYS,
  createDefaultWeeklySchedule,
  isShopCurrentlyOpen,
} from '../../shared/services/timeSort';

export default function RestaurantProfileModal({
  shop,
  zones = [],
  orders = [],
  onClose,
  onUpdateShop,
  canEdit = true,
}) {
  const [tab, setTab] = useState('overview'); // 'overview' | 'edit' | 'settings'
  const [revealSecrets, setRevealSecrets] = useState(false);

  // Edit profile state (All non-financial details editable!)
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
  const [specialMention, setSpecialMention] = useState(shop.specialMention || '');
  const [freeDelivery, setFreeDelivery] = useState(Boolean(shop.freeDelivery));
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
    shop.weeklySchedule || createDefaultWeeklySchedule(shop.openTime || '09:00', shop.closeTime || '23:00')
  );
  const [savedNotice, setSavedNotice] = useState('');

  // Read-Only Orders & Earnings Analytics for this Restaurant
  const shopOrders = orders.filter((o) => o.shopId === shop.id);
  const completedOrders = shopOrders.filter((o) => o.status === 'Delivered');
  const cancelledOrders = shopOrders.filter((o) => o.status === 'Cancelled');
  const refundedOrders = shopOrders.filter((o) => Number(o.refundedAmount || 0) > 0);
  const pendingOrders = shopOrders.filter(
    (o) => !['Delivered', 'Cancelled'].includes(o.status)
  );

  const todayIso = new Date().toISOString().slice(0, 10);
  const todayEarnings = shopOrders
    .filter((o) => o.status !== 'Cancelled' && (o.createdAt || '').slice(0, 10) === todayIso)
    .reduce((s, o) => s + Number(o.total || 0), 0);

  const totalRevenue = shopOrders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((s, o) => s + Number(o.total || 0), 0);
  const commRate = Number(shop.commissionPercent ?? 15);
  const commissionFee = +(totalRevenue * (commRate / 100)).toFixed(2);
  const netPayout = +(totalRevenue - commissionFee).toFixed(2);
  const totalRefunded = shopOrders.reduce((s, o) => s + Number(o.refundedAmount || 0), 0);

  const liveOpen = isShopCurrentlyOpen(shop);

  const flashSaved = (msg) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(''), 2600);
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
      specialMention: specialMention.trim(),
      freeDelivery,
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
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="auth-card"
        style={{ maxWidth: 880, maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {shop.mainImage ? (
              <img
                src={shop.mainImage}
                alt={shop.name}
                style={{ width: 52, height: 52, borderRadius: 12, objectFit: 'cover' }}
              />
            ) : (
              <div className="brand-badge" style={{ width: 52, height: 52, fontSize: 24 }}>
                {shop.emoji || <Store size={22} />}
              </div>
            )}
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 800 }}>{shop.name}</h2>
              <div style={{ fontSize: 12, color: '#64748b', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span>{shop.zone} • {shop.cuisine}</span>
                <span className={`status-badge ${liveOpen ? 'open' : 'soon'}`}>
                  {liveOpen ? 'LIVE OPEN' : 'CLOSED'} ({shop.scheduleMode === 'auto' ? 'Auto Schedule' : 'Manual'})
                </span>
              </div>
            </div>
          </div>

          <button type="button" className="nav-btn" onClick={onClose}>
            <X size={16} /> Close
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="subtab-bar" style={{ marginBottom: 14 }}>
          <button
            type="button"
            className={`nav-btn ${tab === 'overview' ? 'active' : ''}`}
            onClick={() => setTab('overview')}
          >
            <Wallet size={14} /> Earnings & Orders (View Only)
          </button>
          {canEdit && (
            <>
              <button
                type="button"
                className={`nav-btn ${tab === 'edit' ? 'active' : ''}`}
                onClick={() => setTab('edit')}
              >
                <Edit2 size={14} /> Edit Details & Docs
              </button>
              <button
                type="button"
                className={`nav-btn ${tab === 'settings' ? 'active' : ''}`}
                onClick={() => setTab('settings')}
              >
                <Settings size={14} /> Bank, GST & Weekly Schedule
              </button>
            </>
          )}
        </div>

        {savedNotice && (
          <div className="otp-demo-box" style={{ background: '#ecfdf5', borderColor: '#10b981', color: '#065f46' }}>
            <b>✓ {savedNotice}</b>
          </div>
        )}

        {/* TAB 1: READ-ONLY EARNINGS & ORDERS */}
        {tab === 'overview' && (
          <div style={{ display: 'grid', gap: 14 }}>
            <div className="categories-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))' }}>
              <div className="detail-subcard">
                <div className="sb-kpi-label">Daily Earnings (Today)</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#0284c7' }}>€{todayEarnings.toFixed(2)}</div>
              </div>
              <div className="detail-subcard">
                <div className="sb-kpi-label">Total Revenue</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#10b981' }}>€{totalRevenue.toFixed(2)}</div>
              </div>
              <div className="detail-subcard">
                <div className="sb-kpi-label">Commission ({commRate}%)</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#f59e0b' }}>€{commissionFee.toFixed(2)}</div>
              </div>
              <div className="detail-subcard">
                <div className="sb-kpi-label">Net Shop Payout</div>
                <div style={{ fontSize: 22, fontWeight: 800 }}>€{netPayout.toFixed(2)}</div>
              </div>
            </div>

            <div className="categories-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
              <div className="detail-subcard" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <CheckCircle2 size={20} color="#16a34a" />
                <div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Completed</div>
                  <div style={{ fontWeight: 800, fontSize: 17 }}>{completedOrders.length}</div>
                </div>
              </div>
              <div className="detail-subcard" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <XCircle size={20} color="#dc2626" />
                <div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Rejected / Cancelled</div>
                  <div style={{ fontWeight: 800, fontSize: 17 }}>{cancelledOrders.length}</div>
                </div>
              </div>
              <div className="detail-subcard" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <RotateCcw size={20} color="#0284c7" />
                <div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Refunded ({refundedOrders.length})</div>
                  <div style={{ fontWeight: 800, fontSize: 17 }}>€{totalRefunded.toFixed(2)}</div>
                </div>
              </div>
              <div className="detail-subcard" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Clock size={20} color="#d97706" />
                <div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Active / Pending</div>
                  <div style={{ fontWeight: 800, fontSize: 17 }}>{pendingOrders.length}</div>
                </div>
              </div>
            </div>

            <div className="detail-subcard">
              <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 8, display: 'flex', justifyContent: 'space-between' }}>
                <span>Restaurant Orders Ledger ({shopOrders.length})</span>
                <span style={{ fontSize: 11, color: '#64748b' }}>Read-only financial audit</span>
              </div>
              {shopOrders.length === 0 ? (
                <p className="section-subtitle">No orders recorded for this shop yet.</p>
              ) : (
                shopOrders.slice(0, 8).map((o) => (
                  <div key={o.id} className="banner-list-item">
                    <div>
                      <b>{o.id}</b> — {o.customerName} ({o.paymentMethod})
                      <div style={{ fontSize: 12, color: '#64748b' }}>
                        {new Date(o.createdAt).toLocaleString()} • {(o.items || []).map((i) => `${i.qty}× ${i.name}`).join(', ')}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <b>€{Number(o.total).toFixed(2)}</b>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#0284c7' }}>{o.status}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 2: EDIT ALL PROFILE & DOCUMENT DETAILS */}
        {tab === 'edit' && canEdit && (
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
                <label className="form-label">Email ID *</label>
                <input type="email" className="form-input" value={email} onChange={(e) => setEmail(e.target.value)} required />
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
                  {zones.map((z) => <option key={z.id} value={z.name}>{z.name}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">FSSAI Number *</label>
                <input
                  type={revealSecrets ? 'text' : 'password'}
                  className="form-input"
                  value={fssaiNumber}
                  onChange={(e) => setFssaiNumber(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="form-label">GST Number (Optional)</label>
                <input
                  type={revealSecrets ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Optional"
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

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, alignItems: 'center' }}>
              <div>
                <label className="form-label">Update Shop Image (500×500 Auto-Crop)</label>
                <input
                  type="file"
                  accept="image/*"
                  style={{ fontSize: 12 }}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const cropped = await cropImageTo500x500(file);
                    setMainImage(cropped);
                  }}
                />
              </div>
              <label className="perm-check">
                <input type="checkbox" checked={freeDelivery} onChange={(e) => setFreeDelivery(e.target.checked)} />
                Free Delivery Enabled
              </label>
            </div>

            <div>
              <label className="form-label">Shop Special Mention</label>
              <input type="text" className="form-input" value={specialMention} onChange={(e) => setSpecialMention(e.target.value)} />
            </div>

            <button type="submit" className="btn-primary">
              Save Shop Profile Changes
            </button>
          </form>
        )}

        {/* TAB 3: COMMISSION, GST, BANK VAULT & MONDAY-SUNDAY 2-SLOT SCHEDULE */}
        {tab === 'settings' && canEdit && (
          <form onSubmit={handleSaveSettings} style={{ display: 'grid', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label className="form-label">Platform Commission (%)</label>
                <input type="number" min="0" max="50" className="form-input" value={commissionPercent} onChange={(e) => setCommissionPercent(e.target.value)} />
              </div>
              <div>
                <label className="form-label">Shop GST Rate (%)</label>
                <input type="number" min="0" max="30" step="0.5" className="form-input" value={gstPercent} onChange={(e) => setGstPercent(e.target.value)} />
              </div>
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
                <input type="text" className="form-input" placeholder="Account Holder Name" value={bankHolder} onChange={(e) => setBankHolder(e.target.value)} />
                <input type="text" className="form-input" placeholder="Bank Name" value={bankName} onChange={(e) => setBankName(e.target.value)} />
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

            {/* Monday - Sunday Automatic Open/Close Table (Up to 2 Time Slots Per Day!) */}
            <div className="detail-subcard">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                <div>
                  <b>Weekly Automatic Open/Close Schedule (Mon–Sun)</b>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    Untick a day (e.g. Sunday off) to keep it closed automatically. Set 2 slots on the same day for morning + evening splits!
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`nav-btn ${scheduleMode === 'auto' ? 'active' : ''}`}
                    style={{ fontSize: 12, padding: '5px 10px' }}
                    onClick={() => setScheduleMode(scheduleMode === 'auto' ? 'manual' : 'auto')}
                  >
                    {scheduleMode === 'auto' ? 'AUTO SCHEDULE: ON' : 'AUTO SCHEDULE: OFF (Manual)'}
                  </button>
                  <button
                    type="button"
                    className="nav-btn"
                    style={{ fontSize: 12, padding: '5px 10px' }}
                    onClick={copyMondayToWeekdays}
                  >
                    Copy Mon → Tue–Sat
                  </button>
                </div>
              </div>

              <div className="schedule-table-wrap">
                <table className="schedule-table">
                  <thead>
                    <tr>
                      <th>Day</th>
                      <th>Status</th>
                      <th>Slot 1 (Morning / Main)</th>
                      <th>Slot 2 (Evening Optional)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {WEEK_DAYS.map((d) => {
                      const cfg = weeklySchedule[d.key] || {
                        enabled: false,
                        slot1Start: '',
                        slot1End: '',
                        slot2Start: '',
                        slot2End: '',
                      };
                      return (
                        <tr key={d.key}>
                          <td><b>{d.label}</b></td>
                          <td>
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 12, fontWeight: 700 }}>
                              <input
                                type="checkbox"
                                checked={Boolean(cfg.enabled)}
                                onChange={(e) => updateDayField(d.key, 'enabled', e.target.checked)}
                              />
                              {cfg.enabled ? 'Open' : 'Day Off'}
                            </label>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                              <input
                                type="time"
                                className="form-input"
                                style={{ padding: '5px 7px', fontSize: 12 }}
                                disabled={!cfg.enabled}
                                value={cfg.slot1Start || ''}
                                onChange={(e) => updateDayField(d.key, 'slot1Start', e.target.value)}
                              />
                              <span>–</span>
                              <input
                                type="time"
                                className="form-input"
                                style={{ padding: '5px 7px', fontSize: 12 }}
                                disabled={!cfg.enabled}
                                value={cfg.slot1End || ''}
                                onChange={(e) => updateDayField(d.key, 'slot1End', e.target.value)}
                              />
                            </div>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                              <input
                                type="time"
                                className="form-input"
                                style={{ padding: '5px 7px', fontSize: 12 }}
                                disabled={!cfg.enabled}
                                value={cfg.slot2Start || ''}
                                onChange={(e) => updateDayField(d.key, 'slot2Start', e.target.value)}
                              />
                              <span>–</span>
                              <input
                                type="time"
                                className="form-input"
                                style={{ padding: '5px 7px', fontSize: 12 }}
                                disabled={!cfg.enabled}
                                value={cfg.slot2End || ''}
                                onChange={(e) => updateDayField(d.key, 'slot2End', e.target.value)}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <button type="submit" className="btn-primary">
              Save Commission, Bank & Schedule Settings
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
