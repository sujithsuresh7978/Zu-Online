import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Camera,
  User,
  Wallet,
  Package,
  Headphones,
  Star,
  LogOut,
  CheckCircle2,
  Plus,
  Lock,
  Mail,
  Phone,
  IdCard,
  MapPin,
  Gift,
  Moon,
  Sun,
  Monitor,
  Bell,
  Bike,
  Store,
  ChevronRight,
  ArrowLeft,
  Copy,
  Check,
  Globe,
  Search,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES, getLanguageInfo, t } from '../../shared/services/i18n';

export default function ProfilePage({
  user,
  savedLocation,
  onChangeLocation,
  onUpdateUser,
  onLogout,
  orders,
  shops,
  onCancelOrder,
  supportTickets,
  onAddSupportTicket,
  reviews,
  onAddReview,
  themeMode,
  onChangeTheme,
  language = 'en',
  onChangeLanguage,
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');

  // 'menu' = Main Reference Profile View; or sub-view: 'edit' | 'orders' | 'wallet' | 'refer' | 'support' | 'reviews' | 'rider_join' | 'store_join' | 'language'
  const [view, setView] = useState(requestedTab || 'menu');
  const [langSearch, setLangSearch] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [copiedRef, setCopiedRef] = useState(false);

  // Editable Personal Details
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [idPassportNumber, setIdPassportNumber] = useState(user?.idPassportNumber || '');

  // Password Change / Set State
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdError, setPwdError] = useState('');

  // Support & Review Forms
  const [supportSubject, setSupportSubject] = useState('');
  const [supportMsg, setSupportMsg] = useState('');
  const [reviewShopId, setReviewShopId] = useState(shops[0]?.id || '');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  // Notifications preference
  const notificationsOn = user?.notificationsEnabled !== false;

  useEffect(() => {
    if (requestedTab === 'wallet' || requestedTab === 'orders') {
      setView(requestedTab);
    } else if (!requestedTab) {
      setView('menu');
    }
  }, [requestedTab]);

  useEffect(() => {
    setName(user?.name || '');
    setEmail(user?.email || '');
    setPhone(user?.phone || '');
    setIdPassportNumber(user?.idPassportNumber || '');
  }, [user]);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3000);
  };

  const openSubView = (target) => {
    setView(target);
    if (target === 'menu') {
      setSearchParams({});
    }
  };

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateUser({ ...user, avatar: reader.result });
        showToast('Profile photo updated!');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveDetails = (e) => {
    e.preventDefault();
    onUpdateUser({
      ...user,
      name: name.trim() || 'User',
      email: email.trim(),
      phone: phone.trim(),
      idPassportNumber: idPassportNumber.trim().toUpperCase(),
    });
    showToast('Personal details saved!');
    openSubView('menu');
  };

  const handleSavePassword = (e) => {
    e.preventDefault();
    setPwdError('');
    if (user?.password && currentPwd !== user.password) {
      setPwdError('Current password is incorrect.');
      return;
    }
    if (newPwd.length < 6) {
      setPwdError('New password must be at least 6 characters.');
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdError('New password and confirm password do not match.');
      return;
    }

    onUpdateUser({
      ...user,
      password: newPwd,
      passwordUpdatedAt: new Date().toISOString(),
    });
    setCurrentPwd('');
    setNewPwd('');
    setConfirmPwd('');
    setShowPasswordForm(false);
    showToast(user?.password ? 'Password changed!' : 'Password set!');
  };

  const handleToggleNotifications = () => {
    const next = !notificationsOn;
    onUpdateUser({ ...user, notificationsEnabled: next });
    showToast(next ? 'Notifications enabled' : 'Notifications muted');
  };

  const handleAddWalletMoney = (amount) => {
    const currentBal = Number(user?.walletBalance || 0);
    const history = user?.walletHistory || [];
    onUpdateUser({
      ...user,
      walletBalance: currentBal + amount,
      walletHistory: [
        {
          id: `w-${Date.now()}`,
          title: 'Added to zu Wallet (Demo)',
          amount,
          type: 'credit',
          date: new Date().toISOString(),
        },
        ...history,
      ],
    });
    showToast(`€${amount.toFixed(2)} added to Wallet!`);
  };

  const referralCode = `ZU-${(user?.name || 'USER').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6)}25`;

  const copyReferral = async () => {
    try {
      await navigator.clipboard.writeText(referralCode);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2200);
    } catch {
      window.prompt('Copy your referral code:', referralCode);
    }
  };

  const filledDetailsList = [
    { label: 'Full Name', value: user?.name, icon: User },
    { label: 'Mail ID', value: user?.email, icon: Mail },
    { label: 'Mobile Number', value: user?.phone, icon: Phone },
    { label: 'ID / Passport Number', value: user?.idPassportNumber, icon: IdCard },
  ].filter((item) => Boolean(item.value && String(item.value).trim()));

  // Sub-view Header helper
  if (view !== 'menu') {
    return (
      <main className="app-container" style={{ paddingBottom: 95, paddingTop: 18 }}>
        <button
          type="button"
          className="nav-btn"
          style={{ marginBottom: 14 }}
          onClick={() => openSubView('menu')}
        >
          <ArrowLeft size={15} /> {t(language, 'backToProfile')}
        </button>

        {/* LANGUAGE SELECTOR (ALL LANGUAGES) */}
        {view === 'language' && (
          <section className="panel-card">
            <h2 style={{ marginBottom: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Globe size={20} color="#0284c7" /> {t(language, 'language')}
            </h2>
            <p className="section-subtitle" style={{ marginBottom: 14 }}>
              Choose your preferred app language (supports Malayalam, Hindi, Tamil, Telugu, Kannada, Arabic, Maltese, European & Asian languages).
            </p>
            <div style={{ position: 'relative', marginBottom: 14 }}>
              <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input
                type="text"
                className="form-input"
                style={{ paddingLeft: 36 }}
                placeholder="Search language (e.g. Malayalam, Hindi, English, Arabic)..."
                value={langSearch}
                onChange={(e) => setLangSearch(e.target.value)}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 10 }}>
              {SUPPORTED_LANGUAGES.filter((l) => {
                const q = langSearch.trim().toLowerCase();
                if (!q) return true;
                return (
                  l.name.toLowerCase().includes(q) ||
                  l.native.toLowerCase().includes(q) ||
                  l.code.toLowerCase().includes(q)
                );
              }).map((l) => {
                const isSelected = language === l.code;
                return (
                  <button
                    key={l.code}
                    type="button"
                    className={`nav-btn ${isSelected ? 'active' : ''}`}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '11px 14px',
                      textAlign: 'left',
                    }}
                    onClick={() => {
                      if (onChangeLanguage) onChangeLanguage(l.code);
                      showToast(`Language changed to ${l.name} (${l.native})`);
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 14 }}>{l.native}</div>
                      <div style={{ fontSize: 11, opacity: 0.8 }}>{l.name}</div>
                    </div>
                    {isSelected && <Check size={16} />}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {toastMsg && (
          <div className="y-savings-strip" style={{ borderRadius: 12, marginBottom: 14, fontWeight: 700 }}>
            <CheckCircle2 size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />
            {toastMsg}
          </div>
        )}

        {/* EDIT PERSONAL DETAILS + ID/PASSPORT + PASSWORD */}
        {view === 'edit' && (
          <section className="panel-card" style={{ display: 'grid', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ position: 'relative' }}>
                {user?.avatar ? (
                  <img src={user.avatar} alt={user.name} className="z-profile-avatar" style={{ width: 68, height: 68 }} />
                ) : (
                  <div className="brand-badge" style={{ width: 68, height: 68, borderRadius: '50%', fontSize: 24 }}>
                    {(user?.name || 'Z')[0].toUpperCase()}
                  </div>
                )}
                <label className="z-avatar-cam-btn" title="Upload photo">
                  <Camera size={13} />
                  <input type="file" accept="image/*" onChange={handleAvatarUpload} style={{ display: 'none' }} />
                </label>
              </div>
              <div>
                <h2 style={{ fontSize: 19, fontWeight: 800 }}>Personal Details</h2>
                <p className="section-subtitle">Filled details & account security</p>
              </div>
            </div>

            {/* Filled details summary */}
            <div style={{ display: 'grid', gap: 8 }}>
              {filledDetailsList.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="z-detail-row">
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--slate-500)' }}>
                      <Icon size={15} color="#0284c7" />
                      {item.label}
                    </span>
                    <b>{item.value}</b>
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleSaveDetails} style={{ display: 'grid', gap: 12, borderTop: '1px solid var(--slate-200)', paddingTop: 14 }}>
              <div>
                <label className="form-label">Full Name *</label>
                <input type="text" className="form-input" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div>
                <label className="form-label">Mail ID</label>
                <input type="email" className="form-input" placeholder="yourname@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div>
                <label className="form-label">Mobile Number</label>
                <input type="tel" className="form-input" placeholder="+356 9912 3456" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div>
                <label className="form-label">ID / Passport Number</label>
                <input type="text" className="form-input" placeholder="Enter ID or Passport number" value={idPassportNumber} onChange={(e) => setIdPassportNumber(e.target.value)} />
              </div>
              <button type="submit" className="btn-primary">
                Save Personal Details
              </button>
            </form>

            {/* Password Section */}
            <div style={{ borderTop: '1px solid var(--slate-200)', paddingTop: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Lock size={16} color="#0284c7" />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>Account Password</div>
                    <div style={{ fontSize: 12, color: 'var(--slate-500)' }}>
                      {user?.password ? 'Password configured ✓' : 'No password set yet'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ padding: '7px 12px', fontSize: 12 }}
                  onClick={() => setShowPasswordForm(!showPasswordForm)}
                >
                  {user?.password ? 'Change Password' : 'Set Password'}
                </button>
              </div>

              {showPasswordForm && (
                <form onSubmit={handleSavePassword} style={{ display: 'grid', gap: 10 }}>
                  {user?.password && (
                    <input
                      type="password"
                      className="form-input"
                      placeholder="Current password"
                      value={currentPwd}
                      onChange={(e) => setCurrentPwd(e.target.value)}
                      required
                    />
                  )}
                  <input
                    type="password"
                    className="form-input"
                    placeholder="New password (min 6 chars)"
                    value={newPwd}
                    onChange={(e) => setNewPwd(e.target.value)}
                    required
                  />
                  <input
                    type="password"
                    className="form-input"
                    placeholder="Confirm new password"
                    value={confirmPwd}
                    onChange={(e) => setConfirmPwd(e.target.value)}
                    required
                  />
                  {pwdError && <p className="error-text" style={{ marginBottom: 0 }}>{pwdError}</p>}
                  <button type="submit" className="btn-primary">Save Password</button>
                </form>
              )}
            </div>
          </section>
        )}

        {/* MY ORDERS */}
        {view === 'orders' && (
          <section className="panel-card">
            <h2 style={{ marginBottom: 14 }}>My Orders ({orders.length})</h2>
            {orders.length === 0 ? (
              <p className="section-subtitle">No orders placed yet. Try ordering from the Food page!</p>
            ) : (
              orders.map((ord) => (
                <div key={ord.id} className="banner-list-item" style={{ alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontWeight: 800 }}>{ord.id} • {ord.shopName || 'zu Food'}</div>
                    <div style={{ fontSize: 12, color: 'var(--slate-500)' }}>
                      {new Date(ord.createdAt).toLocaleString()} • {ord.paymentMethod}
                    </div>
                    <div style={{ fontSize: 13, marginTop: 6 }}>
                      {(ord.items || []).map((it) => `${it.qty}× ${it.name}`).join(', ')}
                    </div>
                    {ord.savedAmount > 0 && (
                      <div style={{ fontSize: 12, color: '#10b981', fontWeight: 700, marginTop: 4 }}>
                        You saved €{Number(ord.savedAmount).toFixed(2)}!
                      </div>
                    )}
                    {(ord.adminMessages || []).length > 0 && (
                      <div style={{ fontSize: 12, color: '#0ea5e9', marginTop: 4, fontWeight: 600 }}>
                        Message from zu online: “{ord.adminMessages[0].text}”
                      </div>
                    )}
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 800, fontSize: 16 }}>€{Number(ord.total).toFixed(2)}</div>
                    <span
                      className="status-badge open"
                      style={
                        ord.status === 'Cancelled' || ord.status === 'Rejected'
                          ? { background: '#fef2f2', color: '#dc2626', borderColor: '#fecaca' }
                          : ord.status === 'Delivered'
                          ? { background: '#ecfdf5', color: '#047857', borderColor: '#a7f3d0' }
                          : undefined
                      }
                    >
                      {ord.status || 'Placed'}
                    </span>
                    {onCancelOrder &&
                      ord.status !== 'Delivered' &&
                      ord.status !== 'Cancelled' &&
                      ord.status !== 'Rejected' && (
                        <div style={{ marginTop: 8 }}>
                          <button
                            type="button"
                            className="danger-btn"
                            style={{ padding: '5px 10px', fontSize: 11.5, fontWeight: 700 }}
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Cancel order ${ord.id}? This will mark the order as Cancelled and refund any wallet used.`
                                )
                              ) {
                                onCancelOrder(ord.id);
                              }
                            }}
                          >
                            Cancel Order
                          </button>
                        </div>
                      )}
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        {/* WALLET */}
        {view === 'wallet' && (
          <section className="panel-card">
            <h2 style={{ marginBottom: 12 }}>zu Wallet</h2>
            <div className="otp-demo-box" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div style={{ fontSize: 13 }}>Available Balance</div>
                <div style={{ fontSize: 28, fontWeight: 800 }}>
                  €{Number(user?.walletBalance || 0).toFixed(2)}
                </div>
              </div>
              <button type="button" className="btn-primary" onClick={() => handleAddWalletMoney(10)}>
                <Plus size={16} /> Add €10 (Demo)
              </button>
            </div>
            <h3 style={{ fontSize: 15, marginBottom: 10 }}>Transactions</h3>
            {(user?.walletHistory || []).map((tx) => (
              <div key={tx.id} className="banner-list-item">
                <div>
                  <div style={{ fontWeight: 700 }}>{tx.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--slate-500)' }}>{new Date(tx.date).toLocaleString()}</div>
                </div>
                <div style={{ fontWeight: 800, color: tx.type === 'credit' ? '#10b981' : '#ef4444' }}>
                  {tx.type === 'credit' ? '+' : '-'}€{Number(tx.amount).toFixed(2)}
                </div>
              </div>
            ))}
          </section>
        )}

        {/* REFER & EARN */}
        {view === 'refer' && (
          <section className="panel-card" style={{ textAlign: 'center', padding: 28 }}>
            <Gift size={42} color="#0ea5e9" style={{ marginBottom: 10 }} />
            <h2 style={{ fontSize: 22, fontWeight: 800 }}>Refer & Earn €5.00</h2>
            <p className="section-subtitle" style={{ marginTop: 6, marginBottom: 18 }}>
              Share your code with friends — they get 50% off and you earn €5 in zu Wallet!
            </p>
            <div className="otp-demo-box" style={{ display: 'inline-flex', alignItems: 'center', gap: 12, fontSize: 18, fontWeight: 800 }}>
              {referralCode}
              <button type="button" className="btn-primary" style={{ padding: '7px 14px', fontSize: 13 }} onClick={copyReferral}>
                {copiedRef ? <Check size={14} /> : <Copy size={14} />}
                {copiedRef ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </section>
        )}

        {/* SUPPORT */}
        {view === 'support' && (
          <section className="panel-card">
            <h2 style={{ marginBottom: 12 }}>Customer Support</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!supportSubject.trim() || !supportMsg.trim()) return;
                onAddSupportTicket({
                  id: `SUP-${Date.now()}`,
                  customerName: user?.name || 'Customer',
                  customerContact: user?.phone || user?.email || user?.contact,
                  subject: supportSubject.trim(),
                  message: supportMsg.trim(),
                  status: 'Open',
                  createdAt: new Date().toISOString(),
                });
                setSupportSubject('');
                setSupportMsg('');
                showToast('Support ticket submitted!');
              }}
              style={{ marginBottom: 18, display: 'grid', gap: 10 }}
            >
              <input type="text" className="form-input" placeholder="Issue / Topic" value={supportSubject} onChange={(e) => setSupportSubject(e.target.value)} required />
              <input type="text" className="form-input" placeholder="Describe your issue..." value={supportMsg} onChange={(e) => setSupportMsg(e.target.value)} required />
              <button type="submit" className="btn-primary">Send Support Request</button>
            </form>
            {supportTickets.map((t) => (
              <div key={t.id} className="banner-list-item">
                <div>
                  <b>{t.subject}</b>
                  <div style={{ fontSize: 13 }}>{t.message}</div>
                </div>
                <span className="status-badge open">{t.status}</span>
              </div>
            ))}
          </section>
        )}

        {/* REVIEWS */}
        {view === 'reviews' && (
          <section className="panel-card">
            <h2 style={{ marginBottom: 12 }}>Reviews & Ratings</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!reviewComment.trim()) return;
                const shop = shops.find((s) => s.id === reviewShopId);
                onAddReview({
                  id: `REV-${Date.now()}`,
                  customerName: user?.name || 'Customer',
                  shopName: shop?.name || 'zu online Food',
                  rating: Number(reviewRating),
                  comment: reviewComment.trim(),
                  createdAt: new Date().toISOString(),
                });
                setReviewComment('');
                showToast('Review submitted!');
              }}
              style={{ marginBottom: 18, display: 'grid', gap: 10 }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: 10 }}>
                <select className="form-input" value={reviewShopId} onChange={(e) => setReviewShopId(e.target.value)}>
                  {shops.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <select className="form-input" value={reviewRating} onChange={(e) => setReviewRating(e.target.value)}>
                  <option value={5}>5 ★</option>
                  <option value={4}>4 ★</option>
                  <option value={3}>3 ★</option>
                </select>
              </div>
              <input type="text" className="form-input" placeholder="Write your review..." value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} required />
              <button type="submit" className="btn-primary">Submit Review</button>
            </form>
            {reviews.map((rev) => (
              <div key={rev.id} className="banner-list-item">
                <div>
                  <b>{rev.shopName}</b> ({'★'.repeat(rev.rating)})
                  <div style={{ fontSize: 13 }}>{rev.comment}</div>
                </div>
                <span style={{ fontSize: 11, color: 'var(--slate-500)' }}>{new Date(rev.createdAt).toLocaleDateString()}</span>
              </div>
            ))}
          </section>
        )}

        {/* JOIN AS DELIVERY MAN / OPEN STORE */}
        {(view === 'rider_join' || view === 'store_join') && (
          <section className="panel-card" style={{ padding: 26 }}>
            <h2 style={{ marginBottom: 8 }}>
              {view === 'rider_join' ? 'Join zu online as a Delivery Partner' : 'Open Your Store on zu online'}
            </h2>
            <p className="section-subtitle" style={{ marginBottom: 16 }}>
              {view === 'rider_join'
                ? 'Flexible hours, weekly payouts & superhero bonuses across Malta!'
                : 'Partner with zu online for Food, Grocery, Pharmacy & more with low commission.'}
            </p>
            <div className="otp-demo-box">
              Our onboarding team at <b>zu online Office Portal</b> will review your details and activate your Partner ID!
            </div>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                onAddSupportTicket({
                  id: `PARTNER-${Date.now()}`,
                  customerName: user?.name || 'Applicant',
                  customerContact: user?.phone || user?.email || user?.contact,
                  subject: view === 'rider_join' ? 'Delivery Partner Application' : 'New Store Partner Inquiry',
                  message: `Submitted from Profile (${savedLocation?.label || 'Malta'})`,
                  status: 'Open',
                  createdAt: new Date().toISOString(),
                });
                showToast('Application sent to zu online Admin Team!');
                openSubView('menu');
              }}
            >
              Submit Quick Interest
            </button>
          </section>
        )}
      </main>
    );
  }

  // MAIN REFERENCE PROFILE VIEW
  return (
    <main className="app-container" style={{ paddingBottom: 95, paddingTop: 18 }}>
      {toastMsg && (
        <div className="y-savings-strip" style={{ borderRadius: 12, marginBottom: 14, fontWeight: 700 }}>
          <CheckCircle2 size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />
          {toastMsg}
        </div>
      )}

      {/* Top Two-Part Profile Card (Exact Screenshot Model in Sky Blue) */}
      <section className="p-hero-card">
        <div className="p-hero-top">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ position: 'relative' }}>
              {user?.avatar ? (
                <img src={user.avatar} alt={user?.name} className="p-avatar" />
              ) : (
                <div className="p-avatar-placeholder">
                  <User size={34} />
                </div>
              )}
              <label className="z-avatar-cam-btn" title="Change Profile Photo">
                <Camera size={13} />
                <input type="file" accept="image/*" onChange={handleAvatarUpload} style={{ display: 'none' }} />
              </label>
            </div>

            <div>
              <h1 style={{ fontSize: 20, fontWeight: 800, color: '#ffffff' }}>
                {user?.name || 'zu online User'}
              </h1>
              <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.9)' }}>
                {user?.phone || user?.email || user?.contact}
              </div>
            </div>
          </div>

          <button type="button" className="p-edit-pill" onClick={() => openSubView('edit')}>
            Edit
          </button>
        </div>

        <div className="p-stats-row">
          <button type="button" className="p-stat-cell" onClick={() => openSubView('orders')}>
            <Package size={20} color="#0284c7" />
            <div className="p-stat-val">{orders.length}</div>
            <div className="p-stat-lbl">Total Orders</div>
          </button>

          <div className="p-stat-divider" />

          <button type="button" className="p-stat-cell" onClick={() => openSubView('wallet')}>
            <Wallet size={20} color="#0284c7" />
            <div className="p-stat-val">€{Number(user?.walletBalance || 0).toFixed(2)}</div>
            <div className="p-stat-lbl">Wallet Balance</div>
          </button>
        </div>
      </section>

      {/* ACCOUNT */}
      <div className="p-section-label">ACCOUNT</div>
      <section className="p-list-group">
        <button type="button" className="p-list-row" onClick={() => openSubView('orders')}>
          <span className="p-row-left"><Package size={19} /> My Orders</span>
          <ChevronRight size={18} color="#94a3b8" />
        </button>

        <button type="button" className="p-list-row" onClick={onChangeLocation}>
          <span className="p-row-left">
            <MapPin size={19} />
            <span>
              My Address
              {savedLocation?.label && (
                <small style={{ display: 'block', fontSize: 11, color: 'var(--slate-500)', fontWeight: 500 }}>
                  {savedLocation.label}
                </small>
              )}
            </span>
          </span>
          <ChevronRight size={18} color="#94a3b8" />
        </button>

        <button type="button" className="p-list-row" onClick={() => openSubView('refer')}>
          <span className="p-row-left"><Gift size={19} /> Refer & Earn</span>
          <ChevronRight size={18} color="#94a3b8" />
        </button>

        <button type="button" className="p-list-row" onClick={() => openSubView('edit')}>
          <span className="p-row-left"><IdCard size={19} /> Personal Details, ID & Password</span>
          <ChevronRight size={18} color="#94a3b8" />
        </button>
      </section>

      {/* PREFERENCES */}
      <div className="p-section-label">PREFERENCES</div>
      <section className="p-list-group">
        <div className="p-list-row" style={{ cursor: 'default', flexWrap: 'wrap', gap: 10 }}>
          <span className="p-row-left">
            <Moon size={19} />
            <span>Theme Mode</span>
          </span>

          <div className="p-theme-pills" role="group" aria-label="Theme Mode">
            {[
              { id: 'light', label: 'White', icon: Sun },
              { id: 'dark', label: 'Dark', icon: Moon },
              { id: 'system', label: 'System', icon: Monitor },
            ].map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  className={`p-theme-btn ${themeMode === opt.id ? 'active' : ''}`}
                  onClick={() => onChangeTheme(opt.id)}
                >
                  <Icon size={13} /> {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-list-row" style={{ cursor: 'pointer' }} onClick={handleToggleNotifications}>
          <span className="p-row-left"><Bell size={19} /> {t(language, 'notification')}</span>
          <span className={`p-toggle-switch ${notificationsOn ? 'on' : ''}`}>
            <span className="p-toggle-knob" />
          </span>
        </div>

        <button type="button" className="p-list-row" onClick={() => openSubView('language')}>
          <span className="p-row-left">
            <Globe size={19} />
            <span>
              {t(language, 'language')}
              <small style={{ display: 'block', fontSize: 11, color: 'var(--sky-600)', fontWeight: 700 }}>
                Selected: {getLanguageInfo(language).native} ({getLanguageInfo(language).name})
              </small>
            </span>
          </span>
          <ChevronRight size={18} color="#94a3b8" />
        </button>
      </section>

      {/* EARNINGS */}
      <div className="p-section-label">EARNINGS</div>
      <section className="p-list-group">
        <button type="button" className="p-list-row" onClick={() => openSubView('rider_join')}>
          <span className="p-row-left"><Bike size={19} /> Join as a Delivery Man</span>
          <ChevronRight size={18} color="#94a3b8" />
        </button>

        <button type="button" className="p-list-row" onClick={() => openSubView('store_join')}>
          <span className="p-row-left"><Store size={19} /> Open Store</span>
          <ChevronRight size={18} color="#94a3b8" />
        </button>
      </section>

      {/* HELP & SUPPORT */}
      <div className="p-section-label">HELP & SUPPORT</div>
      <section className="p-list-group">
        <button type="button" className="p-list-row" onClick={() => openSubView('support')}>
          <span className="p-row-left"><Headphones size={19} /> Customer Support</span>
          <ChevronRight size={18} color="#94a3b8" />
        </button>

        <button type="button" className="p-list-row" onClick={() => openSubView('reviews')}>
          <span className="p-row-left"><Star size={19} /> Reviews & Ratings</span>
          <ChevronRight size={18} color="#94a3b8" />
        </button>
      </section>

      {/* Bottom Logout */}
      <div style={{ marginTop: 24, textAlign: 'center' }}>
        <button
          type="button"
          className="danger-btn"
          style={{ width: '100%', padding: '13px', fontSize: 14, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 14 }}
          onClick={onLogout}
        >
          <LogOut size={16} />
          Logout from zu online
        </button>
      </div>
    </main>
  );
}
