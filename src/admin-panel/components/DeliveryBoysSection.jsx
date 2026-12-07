import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bike,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MessageCircle,
  PhoneCall,
  ShoppingBag,
  Trash2,
  Wallet,
} from 'lucide-react';
import { cropImageTo500x500 } from '../../shared/services/imageCrop';
import { maskSecret } from '../../shared/services/security';

function formatWorkedDuration(totalMinutes, dutyStartedAt, isOnDuty) {
  let mins = Number(totalMinutes || 0);
  if (isOnDuty && dutyStartedAt) {
    const liveDiff = Math.max(
      0,
      Math.floor((Date.now() - new Date(dutyStartedAt).getTime()) / 60000)
    );
    mins += liveDiff;
  }
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return `${hrs}h ${rem}m`;
}

function toWhatsappDigits(phone) {
  return String(phone || '').replace(/[^\d]/g, '');
}

export default function DeliveryBoysSection({
  deliveryBoys,
  orders = [],
  zones,
  onAddDeliveryBoy,
  onUpdateDeliveryBoy,
  onDeleteDeliveryBoy,
  onToggleRiderDuty,
  subPerms = ['details_only', 'working_time', 'sensitive_docs', 'add_rider'],
}) {
  const canWorkingTime = subPerms.includes('working_time');
  const canSensitiveDocs = subPerms.includes('sensitive_docs');
  const canAddRider = subPerms.includes('add_rider');
  const [subTab, setSubTab] = useState('default');
  const [selectedBoyId, setSelectedBoyId] = useState(null);
  const [workspaceTab, setWorkspaceTab] = useState('statements');
  const [revealDocs, setRevealDocs] = useState(false);

  // Onboarding Form Fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [vehicle, setVehicle] = useState('Scooter');
  const [zone, setZone] = useState(zones[0]?.name || 'Sliema');
  const [drivingLicence, setDrivingLicence] = useState('');
  const [idProofType, setIdProofType] = useState('Aadhaar Number');
  const [idProofNumber, setIdProofNumber] = useState('');
  const [photo, setPhoto] = useState('');
  const [idPhoto, setIdPhoto] = useState('');

  // Workspace Edit Draft & Withdrawals / Statements
  const todayIso = new Date().toISOString().slice(0, 10);
  const [editDraft, setEditDraft] = useState(null);
  const [savedMsg, setSavedMsg] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [copiedStmt, setCopiedStmt] = useState(false);
  const [wdAmount, setWdAmount] = useState('');
  const [wdDate, setWdDate] = useState(todayIso);
  const [wdMethod, setWdMethod] = useState('Bank Transfer');
  const [wdNote, setWdNote] = useState('');

  // Delete Confirmation Popups
  const [pendingDeleteRider, setPendingDeleteRider] = useState(null);
  const [pendingDeleteWd, setPendingDeleteWd] = useState(null);

  const handleFileUpload = (setter) => async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const cropped = await cropImageTo500x500(file);
      setter(cropped);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') setter(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const openRiderWorkspace = (boy) => {
    setSelectedBoyId(boy.id);
    setWorkspaceTab('statements');
    setRevealDocs(false);
    setSavedMsg('');
    setFromDate('');
    setToDate('');
    setEditDraft({
      name: boy.name || '',
      phone: boy.phone || '',
      email: boy.email || '',
      vehicle: boy.vehicle || 'Scooter',
      zone: boy.zone || zones[0]?.name || 'Sliema',
      drivingLicence: boy.drivingLicence || '',
      idProofType: boy.idProofType || 'Aadhaar Number',
      idProofNumber: boy.idProofNumber || '',
      photo: boy.photo || '',
      idPhoto: boy.idPhoto || '',
      bankHolder: boy.bankDetails?.holderName || boy.name || '',
      bankName: boy.bankDetails?.bankName || '',
      bankAccount: boy.bankDetails?.accountNumber || '',
      bankCode: boy.bankDetails?.ibanOrIfsc || '',
    });
  };

  const handleAddRider = (e) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !drivingLicence.trim() || !idProofNumber.trim()) return;

    onAddDeliveryBoy({
      id: `DB-${Date.now().toString().slice(-3)}`,
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      vehicle,
      zone,
      drivingLicence: drivingLicence.trim().toUpperCase(),
      idProofType,
      idProofNumber: idProofNumber.trim(),
      photo,
      idPhoto,
      withdrawals: [],
      isOnDuty: true,
      dutyStartedAt: new Date().toISOString(),
      totalWorkedMinutes: 0,
      status: 'Available',
    });

    setName('');
    setPhone('');
    setEmail('');
    setDrivingLicence('');
    setIdProofNumber('');
    setPhoto('');
    setIdPhoto('');
    setSubTab('default');
    setSavedMsg('New delivery boy added & live!');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  const handleSaveRiderProfile = (e) => {
    e.preventDefault();
    if (!selectedBoyId || !editDraft || !onUpdateDeliveryBoy) return;
    onUpdateDeliveryBoy(selectedBoyId, {
      name: editDraft.name.trim(),
      phone: editDraft.phone.trim(),
      email: editDraft.email.trim(),
      vehicle: editDraft.vehicle.trim(),
      zone: editDraft.zone,
      ...(canSensitiveDocs
        ? {
            drivingLicence: editDraft.drivingLicence.trim().toUpperCase(),
            idProofType: editDraft.idProofType,
            idProofNumber: editDraft.idProofNumber.trim(),
            photo: editDraft.photo,
            idPhoto: editDraft.idPhoto,
            bankDetails: {
              holderName: editDraft.bankHolder.trim(),
              bankName: editDraft.bankName.trim(),
              accountNumber: editDraft.bankAccount.trim(),
              ibanOrIfsc: editDraft.bankCode.trim().toUpperCase(),
            },
          }
        : {}),
    });
    setSavedMsg('Rider profile & secured KYC documents updated!');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  const activeRider = deliveryBoys.find((b) => b.id === selectedBoyId) || null;
  const riderOrdersAll = useMemo(
    () => (activeRider ? orders.filter((o) => o.deliveryBoyId === activeRider.id) : []),
    [orders, activeRider]
  );

  const filteredRiderOrders = useMemo(() => {
    return riderOrdersAll.filter((o) => {
      const d = (o.createdAt || '').slice(0, 10);
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      return true;
    });
  }, [riderOrdersAll, fromDate, toDate]);

  const setQuickRange = (preset) => {
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    if (preset === 'today') {
      setFromDate(today);
      setToDate(today);
    } else if (preset === '7days') {
      setFromDate(new Date(now.getTime() - 6 * 86400000).toISOString().slice(0, 10));
      setToDate(today);
    } else if (preset === 'month') {
      setFromDate(`${today.slice(0, 7)}-01`);
      setToDate(today);
    } else {
      setFromDate('');
      setToDate('');
    }
  };

  // FULL PAGE RIDER WORKSPACE
  if (activeRider && editDraft) {
    const riderWithdrawals = activeRider.withdrawals || [];
    const filteredWithdrawals = riderWithdrawals.filter((w) => {
      const d = (w.date || '').slice(0, 10);
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      return true;
    });
    const deliveredOrders = filteredRiderOrders.filter((o) => o.status === 'Delivered');
    const codSettledAmt = filteredRiderOrders
      .filter((o) => (o.paymentMethod || '').toUpperCase().includes('COD') && o.codReceivedDate)
      .reduce((s, o) => s + Number(o.total || 0), 0);
    const wdTotal = filteredWithdrawals.reduce((s, w) => s + Number(w.amount || 0), 0);
    const dateLabel =
      fromDate || toDate ? `${fromDate || 'Start'} to ${toDate || 'Today'}` : 'All Dates';

    const riderStatementText = [
      `*zu online — Delivery Partner Statement*`,
      `Rider: ${activeRider.name} (${activeRider.id})`,
      `Zone: ${activeRider.zone} • Vehicle: ${activeRider.vehicle}`,
      `Period: ${dateLabel}`,
      ``,
      `• Assigned Orders: ${filteredRiderOrders.length} (Delivered: ${deliveredOrders.length})`,
      `• COD Collected & Settled: €${codSettledAmt.toFixed(2)}`,
      `• Payouts / Withdrawals Paid: €${wdTotal.toFixed(2)}`,
      canWorkingTime
        ? `• Working Time Logged: ${formatWorkedDuration(
            activeRider.totalWorkedMinutes,
            activeRider.dutyStartedAt,
            activeRider.isOnDuty
          )}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    const handleAddWithdrawal = (e) => {
      e.preventDefault();
      const amt = Number(wdAmount || 0);
      if (!Number.isFinite(amt) || amt <= 0 || !onUpdateDeliveryBoy) return;
      const entry = {
        id: `RWD-${Date.now()}`,
        amount: amt,
        date: wdDate || todayIso,
        method: wdMethod,
        note: wdNote.trim() || 'Rider Payout / Withdrawal',
      };
      onUpdateDeliveryBoy(activeRider.id, {
        withdrawals: [entry, ...riderWithdrawals],
      });
      setWdAmount('');
      setWdNote('');
      setSavedMsg(`Rider withdrawal €${amt.toFixed(2)} recorded!`);
      setTimeout(() => setSavedMsg(''), 3000);
    };

    return (
      <div>
        <div
          className="panel-card"
          style={{
            marginBottom: 14,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button type="button" className="nav-btn" onClick={() => setSelectedBoyId(null)}>
              <ArrowLeft size={15} /> Back to Riders
            </button>
            {editDraft.photo ? (
              <img
                src={editDraft.photo}
                alt={activeRider.name}
                style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover' }}
              />
            ) : (
              <div className="brand-badge" style={{ width: 52, height: 52, borderRadius: '50%' }}>
                <Bike size={22} />
              </div>
            )}
            <div>
              <h1 style={{ fontSize: 20, fontWeight: 900, margin: 0 }}>
                {activeRider.name} ({activeRider.id})
              </h1>
              <div style={{ fontSize: 12.5, color: '#64748b' }}>
                {activeRider.vehicle} • Zone: <b>{activeRider.zone}</b> • {activeRider.phone}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            {canWorkingTime && (
              <button
                type="button"
                className={activeRider.isOnDuty ? 'danger-btn' : 'nav-btn active'}
                onClick={() => onToggleRiderDuty(activeRider.id)}
              >
                {activeRider.isOnDuty ? 'Clock Off Duty' : 'Clock On Duty'}
              </button>
            )}
            {onDeleteDeliveryBoy && canAddRider && (
              <button
                type="button"
                className="danger-btn"
                onClick={() => setPendingDeleteRider(activeRider)}
              >
                <Trash2 size={14} /> Delete Rider
              </button>
            )}
          </div>
        </div>

        {savedMsg && (
          <div
            className="otp-demo-box"
            style={{ background: '#ecfdf5', borderColor: '#10b981', color: '#065f46', marginBottom: 14 }}
          >
            ✓ {savedMsg}
          </div>
        )}

        <div className="subtab-bar" style={{ marginBottom: 14 }}>
          <button
            type="button"
            className={`nav-btn ${workspaceTab === 'statements' ? 'active' : ''}`}
            onClick={() => setWorkspaceTab('statements')}
          >
            <ShoppingBag size={14} /> Orders, Statements & Withdrawals ({riderOrdersAll.length})
          </button>
          <button
            type="button"
            className={`nav-btn ${workspaceTab === 'profile' ? 'active' : ''}`}
            onClick={() => setWorkspaceTab('profile')}
          >
            <Edit2 size={14} /> Profile, KYC & Bank (Edit)
          </button>
        </div>

        {workspaceTab === 'statements' && (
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
                    onClick={() => {
                      const digits = toWhatsappDigits(activeRider.phone);
                      if (digits) {
                        window.open(
                          `https://wa.me/${digits}?text=${encodeURIComponent(riderStatementText)}`,
                          '_blank',
                          'noopener,noreferrer'
                        );
                      }
                    }}
                  >
                    <MessageCircle size={14} /> Send WhatsApp
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ width: 'auto', padding: '9px 14px', fontSize: 12 }}
                    onClick={() => {
                      const subj = `zu online Rider Statement (${dateLabel}) — ${activeRider.name}`;
                      window.location.href = `mailto:${encodeURIComponent(
                        activeRider.email || ''
                      )}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(
                        riderStatementText
                      )}`;
                    }}
                  >
                    <Mail size={14} /> Send Mail
                  </button>
                  <button
                    type="button"
                    className="nav-btn"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(riderStatementText);
                        setCopiedStmt(true);
                        setTimeout(() => setCopiedStmt(false), 2000);
                      } catch {
                        window.prompt('Copy Statement:', riderStatementText);
                      }
                    }}
                  >
                    {copiedStmt ? <Check size={14} /> : <Copy size={14} />}
                    {copiedStmt ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              </div>

              <div className="categories-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
                <div className="detail-subcard">
                  <div className="sb-kpi-label">Delivered Orders ({dateLabel})</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: '#10b981', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <CheckCircle2 size={18} /> {deliveredOrders.length}
                  </div>
                </div>
                <div className="detail-subcard">
                  <div className="sb-kpi-label">COD Settled ({dateLabel})</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: '#0284c7', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Wallet size={18} /> €{codSettledAmt.toFixed(2)}
                  </div>
                </div>
                <div className="detail-subcard">
                  <div className="sb-kpi-label">Withdrawals Paid</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: '#f59e0b' }}>
                    €{wdTotal.toFixed(2)}
                  </div>
                </div>
                {canWorkingTime && (
                  <div className="detail-subcard">
                    <div className="sb-kpi-label">Working Time</div>
                    <div style={{ fontSize: 20, fontWeight: 800 }}>
                      {formatWorkedDuration(
                        activeRider.totalWorkedMinutes,
                        activeRider.dutyStartedAt,
                        activeRider.isOnDuty
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="admin-grid" style={{ marginTop: 0 }}>
              <div className="panel-card">
                <h3 style={{ marginBottom: 10 }}>Record Rider Payout / Withdrawal</h3>
                <form onSubmit={handleAddWithdrawal} style={{ display: 'grid', gap: 10 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      className="form-input"
                      placeholder="Amount (€)"
                      value={wdAmount}
                      onChange={(e) => setWdAmount(e.target.value)}
                      required
                    />
                    <input
                      type="date"
                      className="form-input"
                      value={wdDate}
                      onChange={(e) => setWdDate(e.target.value)}
                      required
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <select
                      className="form-input"
                      value={wdMethod}
                      onChange={(e) => setWdMethod(e.target.value)}
                    >
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Cash">Cash</option>
                      <option value="UPI / Instant">UPI / Instant</option>
                    </select>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Note / Reference"
                      value={wdNote}
                      onChange={(e) => setWdNote(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn-primary">
                    Record Rider Withdrawal
                  </button>
                </form>

                <h4 style={{ marginTop: 16, marginBottom: 8 }}>
                  Withdrawals History ({filteredWithdrawals.length})
                </h4>
                {filteredWithdrawals.length === 0 ? (
                  <p className="section-subtitle">No withdrawals recorded yet.</p>
                ) : (
                  filteredWithdrawals.map((w) => (
                    <div key={w.id} className="banner-list-item">
                      <div>
                        <b>€{Number(w.amount).toFixed(2)}</b> • {w.method}
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                          {w.date} • {w.note}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="danger-btn"
                        style={{ padding: '4px 8px' }}
                        onClick={() => setPendingDeleteWd(w)}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))
                )}
              </div>

              <div className="panel-card">
                <h3 style={{ marginBottom: 10 }}>
                  Rider Orders ({filteredRiderOrders.length}) — {dateLabel}
                </h3>
                {filteredRiderOrders.length === 0 ? (
                  <p className="section-subtitle">No assigned orders in this date range.</p>
                ) : (
                  filteredRiderOrders.map((o) => (
                    <div key={o.id} className="banner-list-item">
                      <div>
                        <b>{o.id}</b> — {o.shopName} ({o.paymentMethod})
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                          {new Date(o.createdAt).toLocaleString()} • {o.customerName}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <b>€{Number(o.total || 0).toFixed(2)}</b>
                        <div style={{ fontSize: 11, fontWeight: 700, color: '#0284c7' }}>
                          {o.status}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {workspaceTab === 'profile' && (
          <div className="panel-card">
            <form onSubmit={handleSaveRiderProfile} style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
                <div>
                  <label className="form-label">Rider Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editDraft.name}
                    onChange={(e) => setEditDraft((p) => ({ ...p, name: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="form-label">Mobile Number</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={editDraft.phone}
                    onChange={(e) => setEditDraft((p) => ({ ...p, phone: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="form-label">Email ID</label>
                  <input
                    type="email"
                    className="form-input"
                    value={editDraft.email}
                    onChange={(e) => setEditDraft((p) => ({ ...p, email: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="form-label">Vehicle Type</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editDraft.vehicle}
                    onChange={(e) => setEditDraft((p) => ({ ...p, vehicle: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="form-label">Assigned Zone</label>
                  <select
                    className="form-input"
                    value={editDraft.zone}
                    onChange={(e) => setEditDraft((p) => ({ ...p, zone: e.target.value }))}
                  >
                    {zones.map((z) => (
                      <option key={z.id} value={z.name}>
                        {z.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {canSensitiveDocs && (
                <div className="detail-subcard" style={{ display: 'grid', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <b style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Lock size={14} color="#0284c7" /> Protected KYC Documents & Payout Bank Vault
                    </b>
                    <button
                      type="button"
                      className="nav-btn"
                      style={{ padding: '4px 10px', fontSize: 12 }}
                      onClick={() => setRevealDocs((r) => !r)}
                    >
                      {revealDocs ? <EyeOff size={13} /> : <Eye size={13} />}
                      {revealDocs ? 'Mask Docs' : 'Reveal Docs'}
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
                    <div>
                      <label className="form-label">Driving Licence</label>
                      <input
                        type={revealDocs ? 'text' : 'password'}
                        className="form-input"
                        value={editDraft.drivingLicence}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, drivingLicence: e.target.value }))
                        }
                      />
                    </div>
                    <div>
                      <label className="form-label">{editDraft.idProofType || 'ID Proof'}</label>
                      <input
                        type={revealDocs ? 'text' : 'password'}
                        className="form-input"
                        value={editDraft.idProofNumber}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, idProofNumber: e.target.value }))
                        }
                      />
                    </div>
                    <div>
                      <label className="form-label">Bank Name</label>
                      <input
                        type="text"
                        className="form-input"
                        value={editDraft.bankName}
                        onChange={(e) => setEditDraft((p) => ({ ...p, bankName: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="form-label">Account Number / IBAN</label>
                      <input
                        type={revealDocs ? 'text' : 'password'}
                        className="form-input"
                        value={editDraft.bankAccount}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, bankAccount: e.target.value }))
                        }
                      />
                    </div>
                    <div>
                      <label className="form-label">Update Rider Photo (500×500)</label>
                      <input
                        type="file"
                        accept="image/*"
                        style={{ fontSize: 12 }}
                        onChange={handleFileUpload((val) =>
                          setEditDraft((p) => ({ ...p, photo: val }))
                        )}
                      />
                    </div>
                    <div>
                      <label className="form-label">Update ID Photo (500×500)</label>
                      <input
                        type="file"
                        accept="image/*"
                        style={{ fontSize: 12 }}
                        onChange={handleFileUpload((val) =>
                          setEditDraft((p) => ({ ...p, idPhoto: val }))
                        )}
                      />
                    </div>
                  </div>

                  {revealDocs && editDraft.idPhoto && (
                    <div>
                      <a href={editDraft.idPhoto} target="_blank" rel="noreferrer" className="link-btn">
                        Open Uploaded ID Document Photo →
                      </a>
                    </div>
                  )}
                </div>
              )}

              {onUpdateDeliveryBoy && (
                <button type="submit" className="btn-primary" style={{ maxWidth: 300 }}>
                  Save Rider Profile & Security Vault
                </button>
              )}
            </form>
          </div>
        )}

        {/* Confirm Delete Rider */}
        {pendingDeleteRider && (
          <div className="modal-backdrop" onClick={() => setPendingDeleteRider(null)} style={{ zIndex: 120 }}>
            <div className="auth-card" style={{ maxWidth: 410 }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <AlertTriangle size={22} color="#dc2626" />
                <h3 style={{ fontSize: 18, fontWeight: 800 }}>Delete Delivery Boy?</h3>
              </div>
              <p className="section-subtitle" style={{ marginBottom: 16 }}>
                Are you sure you want to remove <b>{pendingDeleteRider.name}</b> ({pendingDeleteRider.id})?
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <button type="button" className="btn-secondary" onClick={() => setPendingDeleteRider(null)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="danger-btn"
                  onClick={() => {
                    onDeleteDeliveryBoy(pendingDeleteRider.id);
                    setPendingDeleteRider(null);
                    setSelectedBoyId(null);
                  }}
                >
                  Yes, Delete Rider
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Confirm Delete Withdrawal */}
        {pendingDeleteWd && (
          <div className="modal-backdrop" onClick={() => setPendingDeleteWd(null)} style={{ zIndex: 120 }}>
            <div className="auth-card" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
              <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 8 }}>Delete Withdrawal?</h3>
              <p className="section-subtitle" style={{ marginBottom: 16 }}>
                Remove payout of <b>€{Number(pendingDeleteWd.amount).toFixed(2)}</b>?
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <button type="button" className="btn-secondary" onClick={() => setPendingDeleteWd(null)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="danger-btn"
                  onClick={() => {
                    onUpdateDeliveryBoy(activeRider.id, {
                      withdrawals: (activeRider.withdrawals || []).filter(
                        (w) => w.id !== pendingDeleteWd.id
                      ),
                    });
                    setPendingDeleteWd(null);
                  }}
                >
                  Yes, Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <h1 className="section-title">
        {canWorkingTime ? 'Delivery Boys & Working Time' : 'Delivery Boys (Basic Details)'}
      </h1>
      {savedMsg && (
        <div
          className="otp-demo-box"
          style={{ background: '#ecfdf5', borderColor: '#10b981', color: '#065f46', marginBottom: 12 }}
        >
          ✓ {savedMsg}
        </div>
      )}

      <div className="subtab-bar">
        <button
          type="button"
          className={`nav-btn ${subTab === 'default' ? 'active' : ''}`}
          onClick={() => setSubTab('default')}
        >
          {canWorkingTime
            ? `Riders & Working Time (${deliveryBoys.length})`
            : `Rider Details (${deliveryBoys.length})`}
        </button>
        {canAddRider && (
          <button
            type="button"
            className={`nav-btn ${subTab === 'add' ? 'active' : ''}`}
            onClick={() => setSubTab('add')}
          >
            + Add Delivery Boy
          </button>
        )}
      </div>

      {subTab === 'default' || !canAddRider ? (
        <div className="panel-card">
          <p className="section-subtitle" style={{ marginBottom: 14 }}>
            {canWorkingTime
              ? 'Click any rider to open their Full Page Workspace (Orders, Date Statements, Withdrawals, WhatsApp/Email & KYC Vault).'
              : 'Viewing basic delivery rider contact, vehicle, and zone details.'}
          </p>
          {deliveryBoys.map((db) => (
            <div
              key={db.id}
              className="banner-list-item"
              style={{
                alignItems: 'flex-start',
                cursor: canSensitiveDocs || canWorkingTime ? 'pointer' : 'default',
              }}
              onClick={() => {
                if (canSensitiveDocs || canWorkingTime) openRiderWorkspace(db);
              }}
            >
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                {db.photo ? (
                  <img
                    src={db.photo}
                    alt={db.name}
                    style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover' }}
                  />
                ) : (
                  <div className="brand-badge" style={{ width: 52, height: 52, borderRadius: '50%' }}>
                    {db.name[0]}
                  </div>
                )}

                <div>
                  <div style={{ fontWeight: 800 }}>
                    {db.name} <span style={{ color: '#0284c7' }}>({db.id})</span>
                  </div>
                  <div style={{ fontSize: 12, color: '#475569' }}>
                    {db.vehicle} • Zone: <b>{db.zone}</b>
                    {canSensitiveDocs ? (
                      <>
                        {' '}
                        • <Lock size={11} style={{ verticalAlign: '-1px' }} /> DL:{' '}
                        <code>{maskSecret(db.drivingLicence, 4)}</code>
                      </>
                    ) : null}
                  </div>
                  {canSensitiveDocs && (
                    <div style={{ fontSize: 12, color: '#475569' }}>
                      {db.idProofType || 'ID'}: <code>{maskSecret(db.idProofNumber, 4)}</code>
                    </div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6, flexWrap: 'wrap' }}>
                    <span className={`status-badge ${db.isOnDuty ? 'open' : 'soon'}`}>
                      {db.isOnDuty ? 'ON DUTY' : 'OFF DUTY'}
                    </span>
                    {canWorkingTime && (
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          color: '#0369a1',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <Clock size={13} />
                        Working Time:{' '}
                        {formatWorkedDuration(db.totalWorkedMinutes, db.dutyStartedAt, db.isOnDuty)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div
                style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}
                onClick={(e) => e.stopPropagation()}
              >
                {canWorkingTime && (
                  <button
                    type="button"
                    className={db.isOnDuty ? 'danger-btn' : 'nav-btn active'}
                    onClick={() => onToggleRiderDuty(db.id)}
                  >
                    {db.isOnDuty ? 'Clock Off' : 'Clock On'}
                  </button>
                )}
                {(canSensitiveDocs || canWorkingTime) && (
                  <button
                    type="button"
                    className="nav-btn"
                    style={{ padding: '6px 10px', fontSize: 12 }}
                    onClick={() => openRiderWorkspace(db)}
                  >
                    Open Page
                  </button>
                )}
                <a
                  href={`tel:${db.phone}`}
                  className="nav-btn"
                  style={{ textDecoration: 'none', padding: '6px 10px', fontSize: 12 }}
                >
                  <PhoneCall size={13} />
                </a>
                {onDeleteDeliveryBoy && canAddRider && (
                  <button
                    type="button"
                    className="danger-btn"
                    style={{ padding: '6px 10px', fontSize: 12 }}
                    onClick={() => setPendingDeleteRider(db)}
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="panel-card" style={{ maxWidth: 640 }}>
          <h3 style={{ marginBottom: 14 }}>Register New Delivery Boy</h3>
          <form onSubmit={handleAddRider} style={{ display: 'grid', gap: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label className="form-label">Rider Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="form-label">Mobile Number *</label>
                <input
                  type="tel"
                  className="form-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              <div>
                <label className="form-label">Email ID</label>
                <input
                  type="email"
                  className="form-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <label className="form-label">Vehicle Type</label>
                <input
                  type="text"
                  className="form-input"
                  value={vehicle}
                  onChange={(e) => setVehicle(e.target.value)}
                />
              </div>
              <div>
                <label className="form-label">Assigned Zone</label>
                <select
                  className="form-input"
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                >
                  {zones.map((z) => (
                    <option key={z.id} value={z.name}>
                      {z.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="form-label">Driving Licence Number *</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. MLT-DL-99210"
                value={drivingLicence}
                onChange={(e) => setDrivingLicence(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: 12 }}>
              <div>
                <label className="form-label">ID Type *</label>
                <select
                  className="form-input"
                  value={idProofType}
                  onChange={(e) => setIdProofType(e.target.value)}
                >
                  <option value="Aadhaar Number">Aadhaar Number</option>
                  <option value="Passport Number">Passport Number</option>
                </select>
              </div>
              <div>
                <label className="form-label">{idProofType} *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Enter Aadhaar or Passport number"
                  value={idProofNumber}
                  onChange={(e) => setIdProofNumber(e.target.value)}
                  required
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label className="form-label">Rider Photo (500×500 Auto-Crop)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload(setPhoto)}
                  style={{ fontSize: 12 }}
                />
              </div>
              <div>
                <label className="form-label">Passport / ID Photo (500×500 Secured)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload(setIdPhoto)}
                  style={{ fontSize: 12 }}
                />
              </div>
            </div>

            <button type="submit" className="btn-primary">
              Register Delivery Boy
            </button>
          </form>
        </div>
      )}

      {/* Delete Rider Confirmation Popup */}
      {pendingDeleteRider && (
        <div className="modal-backdrop" onClick={() => setPendingDeleteRider(null)} style={{ zIndex: 120 }}>
          <div className="auth-card" style={{ maxWidth: 410 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <AlertTriangle size={22} color="#dc2626" />
              <h3 style={{ fontSize: 18, fontWeight: 800 }}>Delete Delivery Boy?</h3>
            </div>
            <p className="section-subtitle" style={{ marginBottom: 16 }}>
              Are you sure you want to delete <b>{pendingDeleteRider.name}</b> ({pendingDeleteRider.id})?
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setPendingDeleteRider(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="danger-btn"
                onClick={() => {
                  onDeleteDeliveryBoy(pendingDeleteRider.id);
                  setPendingDeleteRider(null);
                  setSavedMsg(`${pendingDeleteRider.name} deleted.`);
                  setTimeout(() => setSavedMsg(''), 3000);
                }}
              >
                Yes, Delete Rider
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
