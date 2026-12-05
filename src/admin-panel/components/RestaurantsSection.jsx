import { useState } from 'react';
import { PhoneCall } from 'lucide-react';
import { cropImageTo500x500 } from '../../shared/services/imageCrop';

export default function RestaurantsSection({
  shops,
  zones,
  selectedVertical,
  onToggleShopOpen,
  onAddShop,
  subPerms = ['view_vendors', 'add_vendor', 'toggle_open'],
  isShopScoped = false,
}) {
  const canAddVendor = subPerms.includes('add_vendor');
  const canToggleOpen = subPerms.includes('toggle_open');
  const [subTab, setSubTab] = useState('default');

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

  // Category Form
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState('✨');
  const [catDesc, setCatDesc] = useState('');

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
    if (!shopName.trim() || !email.trim() || !phone.trim() || !fssaiNumber.trim() || !partnerLoginId.trim() || !partnerPassword) {
      return;
    }

    onAddShop({
      id: `shop-${Date.now()}`,
      vertical: selectedVertical === 'all' ? 'food' : selectedVertical,
      name: shopName.trim(),
      cuisine: cuisine.trim() || 'Multi-Cuisine',
      rating: 4.7,
      time: '20-30 min',
      distanceKm: 1.5,
      zone,
      lat: lat.trim(),
      lng: lng.trim(),
      email: email.trim(),
      phone: phone.trim(),
      altPhone: altPhone.trim(),
      mainImage: mainImage.trim(),
      fssaiNumber: fssaiNumber.trim(),
      gstNumber: gstNumber.trim(), // optional
      openTime,
      closeTime,
      commissionPercent: Number(commissionPercent || 15),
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

  return (
    <div>
      <h1 className="section-title">
        Vendor / Restaurant Management
      </h1>
      {isShopScoped && (
        <p className="section-subtitle" style={{ marginBottom: 10 }}>
          Showing only the specific shop(s) assigned to your staff account.
        </p>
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
          {shops.map((shop) => (
            <div key={shop.id} className="banner-list-item" style={{ alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                {shop.mainImage ? (
                  <img src={shop.mainImage} alt={shop.name} className="banner-preview-thumb" style={{ width: 64, height: 64 }} />
                ) : (
                  <span style={{ fontSize: 32 }}>{shop.emoji}</span>
                )}
                <div>
                  <div style={{ fontWeight: 800, fontSize: 15 }}>
                    {shop.name} • <span style={{ color: '#0284c7' }}>{shop.zone}</span>
                  </div>
                  <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
                    Mail: {shop.email || '-'} • Phone: <b>{shop.phone || '-'}</b> {shop.altPhone ? `• Alt: ${shop.altPhone}` : ''}
                  </div>
                  <div style={{ fontSize: 12, color: '#475569' }}>
                    FSSAI: <code>{shop.fssaiNumber || '-'}</code> • GST: {shop.gstNumber || 'Not Provided'} • Commission: <b>{shop.commissionPercent ?? 15}%</b>
                  </div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    Hours: {shop.openTime || '09:00'} – {shop.closeTime || '23:00'} • Partner ID: <code>{shop.partnerLoginId || '-'}</code> • Coords: {shop.lat}, {shop.lng}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
                {canToggleOpen && (
                  <button
                    type="button"
                    className={shop.isOpen ? 'nav-btn active' : 'danger-btn'}
                    onClick={() => onToggleShopOpen(shop.id)}
                  >
                    {shop.isOpen ? 'OPEN (Turn OFF)' : 'CLOSED (Turn ON)'}
                  </button>
                )}
                {shop.phone && (
                  <a href={`tel:${shop.phone}`} className="nav-btn" style={{ textDecoration: 'none', padding: '5px 10px', fontSize: 12 }}>
                    <PhoneCall size={12} /> Call Shop
                  </a>
                )}
              </div>
            </div>
          ))}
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
                <label className="form-label">Cuisine / Type</label>
                <input type="text" className="form-input" placeholder="e.g. Indian • Grill" value={cuisine} onChange={(e) => setCuisine(e.target.value)} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label className="form-label">Mail ID *</label>
                <input type="email" className="form-input" placeholder="shop@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div>
                <label className="form-label">Main Shop Image (URL or Upload)</label>
                <input type="url" className="form-input" placeholder="https://..." value={mainImage} onChange={(e) => setMainImage(e.target.value)} style={{ marginBottom: 6 }} />
                <input type="file" accept="image/*" onChange={handleMainImageUpload} style={{ fontSize: 12 }} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label className="form-label">Shop Mobile Number *</label>
                <input type="tel" className="form-input" placeholder="+356 2133 4401" value={phone} onChange={(e) => setPhone(e.target.value)} required />
              </div>
              <div>
                <label className="form-label">Alternative Number</label>
                <input type="tel" className="form-input" placeholder="+356 9933 4402" value={altPhone} onChange={(e) => setAltPhone(e.target.value)} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 140px', gap: 12 }}>
              <div>
                <label className="form-label">FSSAI Licence Number *</label>
                <input type="text" className="form-input" placeholder="FSSAI-123456" value={fssaiNumber} onChange={(e) => setFssaiNumber(e.target.value)} required />
              </div>
              <div>
                <label className="form-label">GST Number (Optional)</label>
                <input type="text" className="form-input" placeholder="Leave blank if none" value={gstNumber} onChange={(e) => setGstNumber(e.target.value)} />
              </div>
              <div>
                <label className="form-label">Our Commission (%)</label>
                <input type="number" min="0" max="60" className="form-input" value={commissionPercent} onChange={(e) => setCommissionPercent(e.target.value)} required />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              <div>
                <label className="form-label">Opening Time *</label>
                <input type="time" className="form-input" value={openTime} onChange={(e) => setOpenTime(e.target.value)} required />
              </div>
              <div>
                <label className="form-label">Closing Time *</label>
                <input type="time" className="form-input" value={closeTime} onChange={(e) => setCloseTime(e.target.value)} required />
              </div>
              <div>
                <label className="form-label">Zone *</label>
                <select className="form-input" value={zone} onChange={(e) => setZone(e.target.value)}>
                  {zones.map((z) => <option key={z.id} value={z.name}>{z.name}</option>)}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label className="form-label">Location Latitude *</label>
                <input type="text" className="form-input" value={lat} onChange={(e) => setLat(e.target.value)} required />
              </div>
              <div>
                <label className="form-label">Location Longitude *</label>
                <input type="text" className="form-input" value={lng} onChange={(e) => setLng(e.target.value)} required />
              </div>
            </div>

            <div className="otp-demo-box" style={{ marginBottom: 0 }}>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>Future Partner App Login Credentials (Assigned by Admin)</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="form-label">Partner Login ID *</label>
                  <input type="text" className="form-input" placeholder="e.g. SHOP_NEW01" value={partnerLoginId} onChange={(e) => setPartnerLoginId(e.target.value)} required />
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
    </div>
  );
}
