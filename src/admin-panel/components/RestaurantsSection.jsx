import { useState } from 'react';
import { PhoneCall, Lock, Settings, Trash2, AlertTriangle } from 'lucide-react';
import { cropImageTo500x500 } from '../../shared/services/imageCrop';
import { maskSecret } from '../../shared/services/security';
import { createDefaultWeeklySchedule, isShopCurrentlyOpen } from '../../shared/services/timeSort';
import ShopWorkspacePage from './ShopWorkspacePage';

export default function RestaurantsSection({
  shops,
  orders = [],
  zones,
  foodCategories = [],
  foodItems = [],
  selectedVertical,
  onToggleShopOpen,
  onAddShop,
  onUpdateShop,
  onDeleteShop,
  onAddFoodItem,
  onUpdateFoodItem,
  onDeleteFoodItem,
  onToggleFoodAvailable,
  subPerms = ['view_vendors', 'add_vendor', 'toggle_open'],
  isShopScoped = false,
}) {
  const canAddVendor = subPerms.includes('add_vendor');
  const canToggleOpen = subPerms.includes('toggle_open');
  const [subTab, setSubTab] = useState('default');
  const [selectedShopId, setSelectedShopId] = useState(null);
  const [shopAddedMsg, setShopAddedMsg] = useState('');
  const [pendingDeleteShop, setPendingDeleteShop] = useState(null);

  // Full Restaurant Onboarding Fields
  const [shopName, setShopName] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [mainImage, setMainImage] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [altPhone, setAltPhone] = useState('');
  const [fssaiNumber, setFssaiNumber] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [openTime, setOpenTime] = useState('09:00');
  const [closeTime, setCloseTime] = useState('23:00');
  const [commissionPercent, setCommissionPercent] = useState('15');
  const [partnerLoginId, setPartnerLoginId] = useState('');
  const [partnerPassword, setPartnerPassword] = useState('');
  const [zone, setZone] = useState(zones[0]?.name || 'Sliema');
  const [lat, setLat] = useState('35.9122');
  const [lng, setLng] = useState('14.5041');
  const [specialMention, setSpecialMention] = useState('');
  const [freeDelivery, setFreeDelivery] = useState(false);

  const handleMainImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const cropped = await cropImageTo500x500(file);
      setMainImage(cropped);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') setMainImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddShopSubmit = (e) => {
    e.preventDefault();
    if (!shopName.trim() || !phone.trim() || !partnerLoginId.trim() || !partnerPassword) {
      return;
    }

    onAddShop({
      id: `shop-${Date.now()}`,
      vertical: selectedVertical === 'all' ? 'food' : selectedVertical || 'food',
      name: shopName.trim(),
      cuisine: cuisine.trim() || 'Multi-Cuisine',
      rating: 4.7,
      time: '20-30 min',
      distanceKm: 1.5,
      zone,
      lat: lat.trim(),
      lng: lng.trim(),
      email: email.trim() || 'partner@zuonline.com',
      phone: phone.trim(),
      altPhone: altPhone.trim(),
      mainImage: mainImage.trim(),
      fssaiNumber: fssaiNumber.trim() || 'PENDING-FSSAI',
      gstNumber: gstNumber.trim(),
      openTime,
      closeTime,
      scheduleMode: 'manual',
      weeklySchedule: createDefaultWeeklySchedule(openTime, closeTime),
      commissionPercent: Number(commissionPercent || 15),
      gstPercent: 5,
      partnerLoginId: partnerLoginId.trim().toUpperCase(),
      partnerPassword,
      isOpen: true,
      freeDelivery,
      isBudgetFriendly: true,
      isNearest: true,
      hasTopOffer: true,
      offerBadge: freeDelivery ? 'FREE DELIVERY' : 'NEW ON ZU',
      specialMention: specialMention.trim() || 'Special Mention: Freshly prepared daily!',
      emoji: '🍴',
    });

    setShopAddedMsg(`${shopName.trim()} added & live on Customer Website!`);
    setTimeout(() => setShopAddedMsg(''), 3500);
    setShopName('');
    setCuisine('');
    setMainImage('');
    setEmail('');
    setPhone('');
    setAltPhone('');
    setFssaiNumber('');
    setGstNumber('');
    setPartnerLoginId('');
    setPartnerPassword('');
    setSpecialMention('');
    setSubTab('default');
  };

  const activeWorkspaceShop = shops.find((s) => s.id === selectedShopId) || null;

  if (activeWorkspaceShop) {
    return (
      <ShopWorkspacePage
        key={activeWorkspaceShop.id}
        shop={activeWorkspaceShop}
        zones={zones}
        orders={orders}
        foodCategories={foodCategories}
        foodItems={foodItems}
        onBack={() => setSelectedShopId(null)}
        onToggleShopOpen={canToggleOpen ? onToggleShopOpen : undefined}
        onUpdateShop={onUpdateShop}
        onDeleteShop={onDeleteShop}
        onAddFoodItem={onAddFoodItem}
        onUpdateFoodItem={onUpdateFoodItem}
        onDeleteFoodItem={onDeleteFoodItem}
        onToggleFoodAvailable={onToggleFoodAvailable}
        canEdit={canAddVendor || canToggleOpen}
        canDelete={Boolean(onDeleteShop && !isShopScoped)}
      />
    );
  }

  return (
    <div>
      <h1 className="section-title">Vendor / Restaurant Management</h1>
      {isShopScoped && (
        <p className="section-subtitle" style={{ marginBottom: 10 }}>
          Showing only the specific shop(s) assigned to your staff account.
        </p>
      )}
      {shopAddedMsg && (
        <div className="otp-demo-box" style={{ background: '#ecfdf5', borderColor: '#10b981', color: '#065f46' }}>
          ✓ {shopAddedMsg}
        </div>
      )}

      <div className="subtab-bar">
        <button
          type="button"
          className={`nav-btn ${subTab === 'default' ? 'active' : ''}`}
          onClick={() => setSubTab('default')}
        >
          {isShopScoped ? `Assigned Shops (${shops.length})` : `All Restaurants (${shops.length})`}
        </button>
        {canAddVendor && (
          <button
            type="button"
            className={`nav-btn ${subTab === 'add_shop' ? 'active' : ''}`}
            onClick={() => setSubTab('add_shop')}
          >
            Add Restaurant (Full Setup)
          </button>
        )}
      </div>

      {(subTab === 'default' || !canAddVendor) && (
        <div className="panel-card">
          <p className="section-subtitle" style={{ marginBottom: 12 }}>
            Click any restaurant to open its Profile, Daily Earnings, Completed/Rejected Orders, Bank Vault & Weekly Schedule.
          </p>
          {shops.map((shop) => {
            const liveOpen = isShopCurrentlyOpen(shop);
            return (
              <div
                key={shop.id}
                className="banner-list-item"
                style={{ alignItems: 'center', cursor: 'pointer' }}
                onClick={() => setSelectedShopId(shop.id)}
              >
                <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', flex: 1 }}>
                  {shop.mainImage ? (
                    <img src={shop.mainImage} alt={shop.name} className="banner-preview-thumb" style={{ width: 64, height: 64 }} />
                  ) : (
                    <span style={{ fontSize: 32 }}>{shop.emoji}</span>
                  )}
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 15, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span>{shop.name}</span>
                      <span style={{ color: '#0284c7', fontSize: 13 }}>• {shop.zone}</span>
                      {shop.scheduleMode === 'auto' && (
                        <span className="perm-badge" style={{ marginTop: 0 }}>Auto Schedule</span>
                      )}
                    </div>
                    <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
                      Mail: {shop.email || '-'} • Phone: <b>{shop.phone || '-'}</b>
                    </div>
                    <div style={{ fontSize: 12, color: '#475569', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <Lock size={11} color="#0284c7" />
                      <span>FSSAI: <code>{maskSecret(shop.fssaiNumber, 4)}</code></span>
                      <span>• Commission: <b>{shop.commissionPercent ?? 15}%</b></span>
                      <span>• GST: <b>{shop.gstPercent ?? 5}%</b></span>
                    </div>
                  </div>
                </div>

                {/* Moving Green / Red On-Off Toggle Switch (Stop propagation so row click opens profile!) */}
                <div
                  style={{ display: 'flex', alignItems: 'center', gap: 12 }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {canToggleOpen && (
                    <button
                      type="button"
                      className={`status-moving-toggle ${liveOpen ? 'on' : 'off'}`}
                      onClick={() => onToggleShopOpen(shop.id)}
                      title={liveOpen ? 'Shop Open (Tap to Close)' : 'Shop Closed (Tap to Open)'}
                      aria-label={`Toggle ${shop.name} status`}
                    >
                      <span className="status-moving-knob" />
                      <span className="status-moving-text">{liveOpen ? 'ON' : 'OFF'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="nav-btn"
                    style={{ padding: '6px 10px', fontSize: 12 }}
                    onClick={() => setSelectedShopId(shop.id)}
                  >
                    <Settings size={13} /> Profile
                  </button>
                  {shop.phone && (
                    <a
                      href={`tel:${shop.phone}`}
                      className="nav-btn"
                      style={{ textDecoration: 'none', padding: '6px 10px', fontSize: 12 }}
                    >
                      <PhoneCall size={12} />
                    </a>
                  )}
                  {onDeleteShop && !isShopScoped && (
                    <button
                      type="button"
                      className="danger-btn"
                      style={{ padding: '6px 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      onClick={() => setPendingDeleteShop(shop)}
                      title={`Delete ${shop.name}`}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'add_shop' && canAddVendor && (
        <div className="panel-card" style={{ maxWidth: 720 }}>
          <h3 style={{ marginBottom: 6 }}>New Restaurant Onboarding Procedure</h3>
          <p className="section-subtitle" style={{ marginBottom: 16 }}>
            Complete legal, contact, commission, location coordinates & partner login credentials.
          </p>

          <form onSubmit={handleAddShopSubmit} style={{ display: 'grid', gap: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label className="form-label">Shop Name *</label>
                <input type="text" className="form-input" value={shopName} onChange={(e) => setShopName(e.target.value)} required />
              </div>
              <div>
                <label className="form-label">Cuisine / Speciality</label>
                <input type="text" className="form-input" placeholder="e.g. Biryani • Grill" value={cuisine} onChange={(e) => setCuisine(e.target.value)} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label className="form-label">Shop Mail ID</label>
                <input type="email" className="form-input" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div>
                <label className="form-label">Primary Phone Number *</label>
                <input type="tel" className="form-input" value={phone} onChange={(e) => setPhone(e.target.value)} required />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label className="form-label">Alternative Phone Number</label>
                <input type="tel" className="form-input" value={altPhone} onChange={(e) => setAltPhone(e.target.value)} />
              </div>
              <div>
                <label className="form-label">Shop Main Image (500×500 Auto-Crop)</label>
                <input type="file" accept="image/*" onChange={handleMainImageUpload} style={{ fontSize: 12 }} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              <div>
                <label className="form-label">FSSAI Number</label>
                <input type="text" className="form-input" placeholder="Optional for test" value={fssaiNumber} onChange={(e) => setFssaiNumber(e.target.value)} />
              </div>
              <div>
                <label className="form-label">GST Number (Optional)</label>
                <input type="text" className="form-input" placeholder="Optional" value={gstNumber} onChange={(e) => setGstNumber(e.target.value)} />
              </div>
              <div>
                <label className="form-label">Commission (%)</label>
                <input type="number" min="0" max="50" className="form-input" value={commissionPercent} onChange={(e) => setCommissionPercent(e.target.value)} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              <div>
                <label className="form-label">Open Time</label>
                <input type="time" className="form-input" value={openTime} onChange={(e) => setOpenTime(e.target.value)} />
              </div>
              <div>
                <label className="form-label">Close Time</label>
                <input type="time" className="form-input" value={closeTime} onChange={(e) => setCloseTime(e.target.value)} />
              </div>
              <div>
                <label className="form-label">Zone</label>
                <select className="form-input" value={zone} onChange={(e) => setZone(e.target.value)}>
                  {zones.map((z) => <option key={z.id} value={z.name}>{z.name}</option>)}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label className="form-label">Latitude</label>
                <input type="text" className="form-input" value={lat} onChange={(e) => setLat(e.target.value)} />
              </div>
              <div>
                <label className="form-label">Longitude</label>
                <input type="text" className="form-input" value={lng} onChange={(e) => setLng(e.target.value)} />
              </div>
            </div>

            <div className="otp-demo-box" style={{ marginBottom: 0 }}>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>Future Partner App Login Credentials (Assigned by Admin)</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="form-label">Partner Login ID *</label>
                  <input type="text" className="form-input" placeholder="e.g. SHOP_AMMA01" value={partnerLoginId} onChange={(e) => setPartnerLoginId(e.target.value)} required />
                </div>
                <div>
                  <label className="form-label">Partner Password *</label>
                  <input type="text" className="form-input" placeholder="Set password" value={partnerPassword} onChange={(e) => setPartnerPassword(e.target.value)} required />
                </div>
              </div>
            </div>

            <div>
              <label className="form-label">Shop Special Mention</label>
              <input type="text" className="form-input" placeholder="Highlight dish or speciality" value={specialMention} onChange={(e) => setSpecialMention(e.target.value)} />
            </div>

            <label className="perm-check">
              <input type="checkbox" checked={freeDelivery} onChange={(e) => setFreeDelivery(e.target.checked)} />
              Free Delivery Enabled
            </label>

            <button type="submit" className="btn-primary">
              Complete Shop Onboarding
            </button>
          </form>
        </div>
      )}

      {/* Delete Shop Confirmation Popup */}
      {pendingDeleteShop && (
        <div className="modal-backdrop" onClick={() => setPendingDeleteShop(null)} style={{ zIndex: 110 }}>
          <div
            className="auth-card"
            style={{ maxWidth: 420 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  background: '#fee2e2',
                  color: '#dc2626',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <AlertTriangle size={22} />
              </div>
              <h3 style={{ fontSize: 18, fontWeight: 800 }}>Delete Restaurant?</h3>
            </div>
            <p className="section-subtitle" style={{ marginBottom: 18, lineHeight: 1.5 }}>
              Are you sure you want to delete <b>{pendingDeleteShop.name}</b> ({pendingDeleteShop.zone})? This will also remove its menu items from the Customer Website.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setPendingDeleteShop(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="danger-btn"
                style={{ padding: '10px 14px', fontSize: 13, fontWeight: 800 }}
                onClick={() => {
                  const deletedName = pendingDeleteShop.name;
                  if (selectedShopId === pendingDeleteShop.id) setSelectedShopId(null);
                  onDeleteShop(pendingDeleteShop.id);
                  setPendingDeleteShop(null);
                  setShopAddedMsg(`${deletedName} deleted from Admin Panel & Customer Website.`);
                  setTimeout(() => setShopAddedMsg(''), 3500);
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
