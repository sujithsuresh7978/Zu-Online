import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  MapPin,
  PhoneCall,
  Settings,
  Store,
  Trash2,
} from 'lucide-react';
import { cropBannerImage, cropImageTo500x500 } from '../../shared/services/imageCrop';
import { maskSecret } from '../../shared/services/security';
import {
  WEEK_DAYS,
  createDefaultWeeklySchedule,
  isShopCurrentlyOpen,
} from '../../shared/services/timeSort';
import ShopWorkspacePage from './ShopWorkspacePage';
import SectionErrorBoundary from '../../shared/components/SectionErrorBoundary';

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
  isVendorSession = false,
  defaultSelectedShopId = '',
  subTab: externalSubTab,
  onChangeSubTab,
}) {
  const canAddVendor = subPerms.includes('add_vendor') && !isVendorSession;
  const canToggleOpen = subPerms.includes('toggle_open');
  const [localSubTab, setLocalSubTab] = useState('default');
  const subTab = externalSubTab || localSubTab;
  const setSubTab = (next) => {
    setLocalSubTab(next);
    if (onChangeSubTab) onChangeSubTab(next);
  };

  const [selectedShopId, setSelectedShopId] = useState(
    () => defaultSelectedShopId || (isVendorSession && shops[0]?.id ? shops[0].id : null)
  );
  const [shopAddedMsg, setShopAddedMsg] = useState('');
  const [pendingDeleteShop, setPendingDeleteShop] = useState(null);
  const [selectedZoneFilter, setSelectedZoneFilter] = useState('ALL');

  // Full-Page Restaurant Onboarding Fields
  const [shopName, setShopName] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [mainImage, setMainImage] = useState('');
  const [coverBannerImage, setCoverBannerImage] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [altPhone, setAltPhone] = useState('');
  const [fssaiNumber, setFssaiNumber] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [openTime, setOpenTime] = useState('09:00');
  const [closeTime, setCloseTime] = useState('23:00');
  const [scheduleMode, setScheduleMode] = useState('auto');
  const [weeklySchedule, setWeeklySchedule] = useState(() =>
    createDefaultWeeklySchedule('09:00', '23:00')
  );
  const [commissionPercent, setCommissionPercent] = useState('15');
  const [gstPercent, setGstPercent] = useState('5');
  const [bankHolder, setBankHolder] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [bankCode, setBankCode] = useState('');
  const [partnerLoginId, setPartnerLoginId] = useState('');
  const [partnerPassword, setPartnerPassword] = useState('');
  const [zone, setZone] = useState(zones[0]?.name || 'Sliema');
  const [lat, setLat] = useState('35.9122');
  const [lng, setLng] = useState('14.5041');
  const [specialMention, setSpecialMention] = useState('');
  const [offerBadge, setOfferBadge] = useState('');
  const [imageOfferText, setImageOfferText] = useState('');
  const [distanceKm, setDistanceKm] = useState('1.5');
  const [sortOrder, setSortOrder] = useState('10');
  const [freeDelivery, setFreeDelivery] = useState(false);
  const [hasTopOffer, setHasTopOffer] = useState(true);
  const [isBranded, setIsBranded] = useState(false);
  const [isNewShop, setIsNewShop] = useState(true);
  const [approvalStatus, setApprovalStatus] = useState('approved');

  const pendingShops = useMemo(
    () => shops.filter((s) => s.approvalStatus === 'pending'),
    [shops]
  );

  const approvedShops = useMemo(
    () => shops.filter((s) => s.approvalStatus !== 'pending'),
    [shops]
  );

  const zoneFilteredShops = useMemo(() => {
    if (selectedZoneFilter === 'ALL') return shops;
    return shops.filter((s) => (s.zone || '').toLowerCase() === selectedZoneFilter.toLowerCase());
  }, [shops, selectedZoneFilter]);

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

  const handleCoverBannerUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const cropped = await cropBannerImage(file);
      setCoverBannerImage(cropped);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') setCoverBannerImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddShopSubmit = (e) => {
    e.preventDefault();
    if (
      !shopName.trim() ||
      !phone.trim() ||
      !email.trim() ||
      !fssaiNumber.trim() ||
      !partnerLoginId.trim() ||
      !partnerPassword
    ) {
      return;
    }

    onAddShop({
      id: `shop-${Date.now()}`,
      vertical: selectedVertical === 'all' ? 'food' : selectedVertical || 'food',
      name: shopName.trim(),
      cuisine: cuisine.trim() || 'Multi-Cuisine',
      rating: 4.7,
      reviewCount: '100+',
      time: '15-30 min',
      distanceKm: Math.max(0.1, Number(distanceKm || 1.5)),
      sortOrder: Number(sortOrder || 99),
      zone,
      lat: lat.trim(),
      lng: lng.trim(),
      email: email.trim(),
      phone: phone.trim(),
      altPhone: altPhone.trim(),
      mainImage: mainImage.trim(),
      coverBannerImage: coverBannerImage.trim(),
      fssaiNumber: fssaiNumber.trim(),
      gstNumber: gstNumber.trim(), // Optional — not compulsory
      openTime,
      closeTime,
      scheduleMode,
      weeklySchedule,
      commissionPercent: Number(commissionPercent || 15),
      gstPercent: Number(gstPercent || 5),
      bankDetails: {
        holderName: bankHolder.trim() || shopName.trim(),
        bankName: bankName.trim(),
        accountNumber: bankAccount.trim(),
        ibanOrIfsc: bankCode.trim().toUpperCase(),
      },
      partnerLoginId: partnerLoginId.trim().toUpperCase(),
      partnerPassword,
      approvalStatus,
      isOpen: approvalStatus !== 'pending',
      freeDelivery,
      isBudgetFriendly: true,
      isNearest: true,
      hasTopOffer,
      isBranded,
      isNewShop,
      imageOfferText: imageOfferText.trim(),
      offerBadge: offerBadge.trim() || (freeDelivery ? 'FREE DELIVERY' : isNewShop ? 'NEW ON ZU' : 'GREAT OFFERS'),
      specialMention: specialMention.trim() || 'Special Mention: Freshly prepared daily!',
      emoji: '🍴',
    });

    setShopAddedMsg(
      approvalStatus === 'pending'
        ? `${shopName.trim()} saved to Pending Restaurant List for Admin verification!`
        : `${shopName.trim()} added & live on Customer Website!`
    );
    setTimeout(() => setShopAddedMsg(''), 3500);

    setShopName('');
    setCuisine('');
    setMainImage('');
    setCoverBannerImage('');
    setEmail('');
    setPhone('');
    setAltPhone('');
    setFssaiNumber('');
    setGstNumber('');
    setBankHolder('');
    setBankName('');
    setBankAccount('');
    setBankCode('');
    setPartnerLoginId('');
    setPartnerPassword('');
    setSpecialMention('');
    setOfferBadge('');
    setImageOfferText('');
    setDistanceKm('1.5');
    setSortOrder('10');
    setHasTopOffer(true);
    setIsBranded(false);
    setIsNewShop(true);
    setSubTab(approvalStatus === 'pending' ? 'pending_shops' : 'default');
  };

  const activeWorkspaceShop = shops.find((s) => s.id === selectedShopId) || null;

  if (activeWorkspaceShop) {
    return (
      <SectionErrorBoundary
        sectionName={`Shop Workspace (${activeWorkspaceShop.name})`}
        onReset={() => setSelectedShopId(null)}
      >
        <ShopWorkspacePage
          key={activeWorkspaceShop.id}
          shop={activeWorkspaceShop}
          zones={zones}
          orders={orders}
          foodCategories={foodCategories}
          foodItems={foodItems}
          onBack={() => setSelectedShopId(null)}
          onToggleShopOpen={canToggleOpen ? onToggleShopOpen : undefined}
          onUpdateShop={canAddVendor || canToggleOpen ? onUpdateShop : undefined}
          onDeleteShop={Boolean(onDeleteShop && !isShopScoped) ? onDeleteShop : undefined}
          onAddFoodItem={onAddFoodItem}
          onUpdateFoodItem={onUpdateFoodItem}
          onDeleteFoodItem={onDeleteFoodItem}
          onToggleFoodAvailable={onToggleFoodAvailable}
          canEdit={canAddVendor || canToggleOpen}
          canDelete={Boolean(onDeleteShop && !isShopScoped)}
        />
      </SectionErrorBoundary>
    );
  }

  const renderShopRow = (shop) => {
    const liveOpen = isShopCurrentlyOpen(shop);
    const isPending = shop.approvalStatus === 'pending';

    return (
      <div
        key={shop.id}
        className="banner-list-item"
        style={{ alignItems: 'center', cursor: 'pointer' }}
        onClick={() => setSelectedShopId(shop.id)}
      >
        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', flex: 1 }}>
          {shop.mainImage ? (
            <img
              src={shop.mainImage}
              alt={shop.name}
              className="banner-preview-thumb"
              style={{ width: 64, height: 64 }}
            />
          ) : (
            <span style={{ fontSize: 32 }}>{shop.emoji}</span>
          )}
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span>{shop.name}</span>
              <span style={{ color: '#0284c7', fontSize: 13 }}>• {shop.zone}</span>
              {isPending && (
                <span className="status-badge soon" style={{ marginTop: 0 }}>
                  PENDING APPROVAL
                </span>
              )}
              {shop.scheduleMode === 'auto' && (
                <span className="perm-badge" style={{ marginTop: 0 }}>
                  Auto Schedule
                </span>
              )}
              {shop.isBranded && (
                <span className="perm-badge" style={{ marginTop: 0, background: '#ecfeff', color: '#0e7490' }}>
                  ★ Top Brand
                </span>
              )}
              {shop.isNewShop && (
                <span className="perm-badge" style={{ marginTop: 0, background: '#f0fdf4', color: '#15803d' }}>
                  ✦ New
                </span>
              )}
              {shop.hasTopOffer && (
                <span className="perm-badge" style={{ marginTop: 0, background: '#fff7ed', color: '#c2410c' }}>
                  🔥 Top Offer
                </span>
              )}
            </div>
            <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
              Mail: {shop.email || '-'} • Phone: <b>{shop.phone || '-'}</b> • Hours:{' '}
              {shop.openTime || '09:00'}–{shop.closeTime || '23:00'}
            </div>
            <div style={{ fontSize: 12, color: '#475569', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <Lock size={11} color="#0284c7" />
              <span>FSSAI: <code>{maskSecret(shop.fssaiNumber, 4)}</code></span>
              {shop.gstNumber && (
                <span>• GST: <code>{maskSecret(shop.gstNumber, 4)}</code></span>
              )}
              <span>• Commission: <b>{shop.commissionPercent ?? 15}%</b></span>
              <span>• Shop GST: <b>{shop.gstPercent ?? 5}%</b></span>
              {shop.partnerLoginId && (
                <span>• Partner ID: <code>{shop.partnerLoginId}</code></span>
              )}
            </div>
          </div>
        </div>

        <div
          style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}
          onClick={(e) => e.stopPropagation()}
        >
          {isPending && canAddVendor && (
            <button
              type="button"
              className="btn-primary"
              style={{ width: 'auto', background: '#16a34a', padding: '6px 12px', fontSize: 12 }}
              onClick={() => {
                onUpdateShop(shop.id, { approvalStatus: 'approved', isOpen: true });
                setShopAddedMsg(`${shop.name} Approved & Live on Customer Website!`);
                setTimeout(() => setShopAddedMsg(''), 3000);
              }}
            >
              <CheckCircle2 size={13} /> Approve Live
            </button>
          )}
          {canToggleOpen && !isPending && (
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
            <Settings size={13} /> Open Page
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
  };

  return (
    <div>
      <h1 className="section-title">Vendor / Restaurant Management</h1>
      {isShopScoped && (
        <p className="section-subtitle" style={{ marginBottom: 10 }}>
          Showing only the specific shop(s) assigned to your staff account.
        </p>
      )}
      {shopAddedMsg && (
        <div
          className="otp-demo-box"
          style={{ background: '#ecfdf5', borderColor: '#10b981', color: '#065f46' }}
        >
          ✓ {shopAddedMsg}
        </div>
      )}

      {/* 4 Dedicated Vendor Sub-Pages */}
      <div className="subtab-bar">
        <button
          type="button"
          className={`nav-btn ${subTab === 'default' ? 'active' : ''}`}
          onClick={() => setSubTab('default')}
        >
          {isShopScoped
            ? `Assigned Shops (${shops.length})`
            : `All Restaurants (${approvedShops.length})`}
        </button>
        {canAddVendor && (
          <button
            type="button"
            className={`nav-btn ${subTab === 'add_shop' ? 'active' : ''}`}
            onClick={() => setSubTab('add_shop')}
          >
            + Add Restaurant
          </button>
        )}
        {!isShopScoped && (
          <button
            type="button"
            className={`nav-btn ${subTab === 'pending_shops' ? 'active' : ''}`}
            onClick={() => setSubTab('pending_shops')}
          >
            Pending Restaurant List ({pendingShops.length})
          </button>
        )}
        <button
          type="button"
          className={`nav-btn ${subTab === 'zone_wise' ? 'active' : ''}`}
          onClick={() => setSubTab('zone_wise')}
        >
          Zone-Wise Restaurants
        </button>
      </div>

      {/* 1. ALL RESTAURANTS */}
      {(subTab === 'default' || (!canAddVendor && subTab === 'add_shop')) && (
        <div className="panel-card">
          <p className="section-subtitle" style={{ marginBottom: 12 }}>
            Click any restaurant to open its Full Page Workspace (Orders, Date Statements, Products CRUD, Withdrawals, Bank Vault, Commission/GST & Mon–Sun Schedule).
          </p>
          {(isShopScoped ? shops : approvedShops).length === 0 ? (
            <p className="section-subtitle">No active approved restaurants listed.</p>
          ) : (
            (isShopScoped ? shops : approvedShops).map(renderShopRow)
          )}
        </div>
      )}

      {/* 2. PENDING RESTAURANT LIST */}
      {subTab === 'pending_shops' && !isShopScoped && (
        <div className="panel-card">
          <h3 style={{ marginBottom: 8 }}>Pending Restaurant Verification ({pendingShops.length})</h3>
          <p className="section-subtitle" style={{ marginBottom: 14 }}>
            Restaurants awaiting Super Admin document/bank verification before appearing on Customer Website.
          </p>
          {pendingShops.length === 0 ? (
            <p className="section-subtitle">
              No restaurants pending review. You can also save new onboarding forms as "Pending Review" from the Add Restaurant page.
            </p>
          ) : (
            pendingShops.map(renderShopRow)
          )}
        </div>
      )}

      {/* 3. ZONE-WISE RESTAURANTS */}
      {subTab === 'zone_wise' && (
        <div className="panel-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            <div>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                <MapPin size={17} color="#0284c7" /> Zone-Wise Restaurants
              </h3>
              <p className="section-subtitle">
                Filter restaurants by delivery zone ({zoneFilteredShops.length} shown).
              </p>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`nav-btn ${selectedZoneFilter === 'ALL' ? 'active' : ''}`}
                onClick={() => setSelectedZoneFilter('ALL')}
              >
                All Zones ({shops.length})
              </button>
              {zones.map((z) => {
                const count = shops.filter(
                  (s) => (s.zone || '').toLowerCase() === z.name.toLowerCase()
                ).length;
                return (
                  <button
                    key={z.id}
                    type="button"
                    className={`nav-btn ${selectedZoneFilter === z.name ? 'active' : ''}`}
                    onClick={() => setSelectedZoneFilter(z.name)}
                  >
                    {z.name} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {zoneFilteredShops.length === 0 ? (
            <p className="section-subtitle">No restaurants assigned to this zone yet.</p>
          ) : (
            zoneFilteredShops.map(renderShopRow)
          )}
        </div>
      )}

      {/* 4. ADD RESTAURANT (DEDICATED FULL PAGE) */}
      {subTab === 'add_shop' && canAddVendor && (
        <div className="panel-card">
          <h3 style={{ marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Store size={18} color="#0284c7" /> Add New Restaurant (Full Onboarding Page)
          </h3>
          <p className="section-subtitle" style={{ marginBottom: 16 }}>
            Enter shop details, mandatory FSSAI, optional GST, Bank Payout Details, Outside Card Image & Shop Top Banner, Partner Credentials, and Weekly Mon–Sun Open/Close Schedule.
          </p>

          <form onSubmit={handleAddShopSubmit} style={{ display: 'grid', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <div>
                <label className="form-label">Shop Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="form-label">Cuisine / Speciality</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Kerala Food • Biryani • Grill"
                  value={cuisine}
                  onChange={(e) => setCuisine(e.target.value)}
                />
              </div>
              <div>
                <label className="form-label">Zone *</label>
                <select className="form-input" value={zone} onChange={(e) => setZone(e.target.value)}>
                  {zones.map((z) => (
                    <option key={z.id} value={z.name}>
                      {z.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
              <div>
                <label className="form-label">Shop Mobile Number *</label>
                <input
                  type="tel"
                  className="form-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="form-label">Shop Mail ID *</label>
                <input
                  type="email"
                  className="form-input"
                  placeholder="shop@zuonline.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="form-label">Alternative Mobile</label>
                <input
                  type="tel"
                  className="form-input"
                  value={altPhone}
                  onChange={(e) => setAltPhone(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
              <div>
                <label className="form-label">FSSAI Number *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Mandatory FSSAI License No"
                  value={fssaiNumber}
                  onChange={(e) => setFssaiNumber(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="form-label">GST Number (If available — Optional)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Not compulsory"
                  value={gstNumber}
                  onChange={(e) => setGstNumber(e.target.value)}
                />
              </div>
              <div>
                <label className="form-label">Default Open Time</label>
                <input
                  type="time"
                  className="form-input"
                  value={openTime}
                  onChange={(e) => {
                    setOpenTime(e.target.value);
                    setWeeklySchedule(createDefaultWeeklySchedule(e.target.value, closeTime));
                  }}
                />
              </div>
              <div>
                <label className="form-label">Default Close Time</label>
                <input
                  type="time"
                  className="form-input"
                  value={closeTime}
                  onChange={(e) => {
                    setCloseTime(e.target.value);
                    setWeeklySchedule(createDefaultWeeklySchedule(openTime, e.target.value));
                  }}
                />
              </div>
            </div>

            {/* Dual Shop Images: Outside Card + Shop Detail Top Banner */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
              <div className="detail-subcard">
                <label className="form-label">1. Shop Outside Image (Shown on Home Card — 500×500)</label>
                <input type="file" accept="image/*" onChange={handleMainImageUpload} style={{ fontSize: 12, marginBottom: 6 }} />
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
                    <img src={mainImage} alt="Shop outside preview" style={{ width: 68, height: 68, objectFit: 'cover', borderRadius: 10 }} />
                    <button type="button" className="danger-btn" style={{ padding: '4px 10px', fontSize: 11 }} onClick={() => setMainImage('')}>
                      Remove
                    </button>
                  </div>
                )}
              </div>
              <div className="detail-subcard">
                <label className="form-label">2. Shop Inside Top Banner Image (Shown when Shop is clicked)</label>
                <input type="file" accept="image/*" onChange={handleCoverBannerUpload} style={{ fontSize: 12, marginBottom: 6 }} />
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
                    <img src={coverBannerImage} alt="Shop banner preview" style={{ width: 150, height: 60, objectFit: 'cover', borderRadius: 10 }} />
                    <button type="button" className="danger-btn" style={{ padding: '4px 10px', fontSize: 11 }} onClick={() => setCoverBannerImage('')}>
                      Remove
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Bank Payout Details */}
            <div className="otp-demo-box" style={{ marginBottom: 0 }}>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>Shop Bank Details (Vault Protected)</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10 }}>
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
                  type="text"
                  className="form-input"
                  placeholder="Account Number / IBAN"
                  value={bankAccount}
                  onChange={(e) => setBankAccount(e.target.value)}
                />
                <input
                  type="text"
                  className="form-input"
                  placeholder="IFSC / BIC Code"
                  value={bankCode}
                  onChange={(e) => setBankCode(e.target.value)}
                />
              </div>
            </div>

            {/* Settings: Commission %, GST %, Coordinates & Monday-Sunday Schedule */}
            <div className="detail-subcard">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                <b>Shop Settings (Commission %, GST % & Monday–Sunday Timing)</b>
                <button
                  type="button"
                  className={`nav-btn ${scheduleMode === 'auto' ? 'active' : ''}`}
                  style={{ fontSize: 12, padding: '4px 10px' }}
                  onClick={() => setScheduleMode(scheduleMode === 'auto' ? 'manual' : 'auto')}
                >
                  {scheduleMode === 'auto' ? 'Mon–Sun Auto Timing: ON' : 'Manual Open/Close'}
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginBottom: 10 }}>
                <div>
                  <label className="form-label">Platform Commission (%)</label>
                  <input type="number" min="0" max="50" className="form-input" value={commissionPercent} onChange={(e) => setCommissionPercent(e.target.value)} />
                </div>
                <div>
                  <label className="form-label">Shop GST Rate (%)</label>
                  <input type="number" min="0" max="30" step="0.5" className="form-input" value={gstPercent} onChange={(e) => setGstPercent(e.target.value)} />
                </div>
                <div>
                  <label className="form-label">Latitude</label>
                  <input type="text" className="form-input" value={lat} onChange={(e) => setLat(e.target.value)} />
                </div>
                <div>
                  <label className="form-label">Longitude</label>
                  <input type="text" className="form-input" value={lng} onChange={(e) => setLng(e.target.value)} />
                </div>
              </div>

              <div className="schedule-table-wrap">
                <table className="schedule-table">
                  <thead>
                    <tr>
                      <th>Day</th>
                      <th>Available</th>
                      <th>Slot 1</th>
                      <th>Slot 2 (Evening)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {WEEK_DAYS.map((d) => {
                      const cfg = weeklySchedule[d.key] || {};
                      return (
                        <tr key={d.key}>
                          <td><b>{d.label}</b></td>
                          <td>
                            <input
                              type="checkbox"
                              checked={Boolean(cfg.enabled)}
                              onChange={(e) =>
                                setWeeklySchedule((prev) => ({
                                  ...prev,
                                  [d.key]: { ...cfg, enabled: e.target.checked },
                                }))
                              }
                            />{' '}
                            <span style={{ fontSize: 11 }}>{cfg.enabled ? 'Open' : 'Off'}</span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 4 }}>
                              <input
                                type="time"
                                className="form-input"
                                style={{ padding: '4px 6px', fontSize: 11 }}
                                disabled={!cfg.enabled}
                                value={cfg.slot1Start || ''}
                                onChange={(e) =>
                                  setWeeklySchedule((prev) => ({
                                    ...prev,
                                    [d.key]: { ...cfg, slot1Start: e.target.value },
                                  }))
                                }
                              />
                              <input
                                type="time"
                                className="form-input"
                                style={{ padding: '4px 6px', fontSize: 11 }}
                                disabled={!cfg.enabled}
                                value={cfg.slot1End || ''}
                                onChange={(e) =>
                                  setWeeklySchedule((prev) => ({
                                    ...prev,
                                    [d.key]: { ...cfg, slot1End: e.target.value },
                                  }))
                                }
                              />
                            </div>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 4 }}>
                              <input
                                type="time"
                                className="form-input"
                                style={{ padding: '4px 6px', fontSize: 11 }}
                                disabled={!cfg.enabled}
                                value={cfg.slot2Start || ''}
                                onChange={(e) =>
                                  setWeeklySchedule((prev) => ({
                                    ...prev,
                                    [d.key]: { ...cfg, slot2Start: e.target.value },
                                  }))
                                }
                              />
                              <input
                                type="time"
                                className="form-input"
                                style={{ padding: '4px 6px', fontSize: 11 }}
                                disabled={!cfg.enabled}
                                value={cfg.slot2End || ''}
                                onChange={(e) =>
                                  setWeeklySchedule((prev) => ({
                                    ...prev,
                                    [d.key]: { ...cfg, slot2End: e.target.value },
                                  }))
                                }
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

            {/* Partner ID & Password + Approval Status */}
            <div className="otp-demo-box" style={{ marginBottom: 0 }}>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>Shop Partner App Login ID & Password + Onboarding Status</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
                <div>
                  <label className="form-label">Partner Login ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. SHOP_AMMA01"
                    value={partnerLoginId}
                    onChange={(e) => setPartnerLoginId(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Partner Password *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Set password"
                    value={partnerPassword}
                    onChange={(e) => setPartnerPassword(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Approval Queue</label>
                  <select
                    className="form-input"
                    value={approvalStatus}
                    onChange={(e) => setApprovalStatus(e.target.value)}
                  >
                    <option value="approved">Approve & Publish Live Now</option>
                    <option value="pending">Save to Pending Restaurant List</option>
                  </select>
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12, alignItems: 'center' }}>
              <div>
                <label className="form-label">Shop Special Mention</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Highlight dish or speciality"
                  value={specialMention}
                  onChange={(e) => setSpecialMention(e.target.value)}
                />
              </div>
              <label className="perm-check" style={{ marginTop: 18 }}>
                <input
                  type="checkbox"
                  checked={freeDelivery}
                  onChange={(e) => setFreeDelivery(e.target.checked)}
                />
                Free Delivery Enabled
              </label>
            </div>

            {/* Shop Offers, Branded & New-Shop Visibility Controls */}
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
                <label className="perm-check" style={{ marginTop: 22 }}>
                  <input
                    type="checkbox"
                    checked={hasTopOffer}
                    onChange={(e) => setHasTopOffer(e.target.checked)}
                  />
                  Mark as Top Offer
                </label>
                <label className="perm-check" style={{ marginTop: 22 }}>
                  <input
                    type="checkbox"
                    checked={isBranded}
                    onChange={(e) => setIsBranded(e.target.checked)}
                  />
                  Show in "Top brands for you"
                </label>
                <label className="perm-check" style={{ marginTop: 22 }}>
                  <input
                    type="checkbox"
                    checked={isNewShop}
                    onChange={(e) => setIsNewShop(e.target.checked)}
                  />
                  Show in "New on zu online"
                </label>
              </div>
              <p className="section-subtitle" style={{ marginTop: 8, marginBottom: 0 }}>
                Admin controls which shops appear in the Top Brands and New sections. Newly onboarded shops are automatically flagged as "New" by default.
              </p>
            </div>

            <button type="submit" className="btn-primary" style={{ maxWidth: 320 }}>
              Complete Shop Onboarding
            </button>
          </form>
        </div>
      )}

      {/* Delete Shop Confirmation Popup */}
      {pendingDeleteShop && (
        <div
          className="modal-backdrop"
          onClick={() => setPendingDeleteShop(null)}
          style={{ zIndex: 110 }}
        >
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
