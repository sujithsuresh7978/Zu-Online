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
  Download,
  Edit2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MessageCircle,
  PhoneCall,
  Search,
  ShoppingBag,
  Star,
  Trash2,
  UserCheck,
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
  currentEmployee = null,
  onAddDeliveryBoy,
  onUpdateDeliveryBoy,
  onDeleteDeliveryBoy,
  onToggleRiderDuty,
  onBulkSetRiderDuty,
  onCollectAllRiderCod,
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

  // Delete & Bulk Action Confirmation Popups
  const [pendingDeleteRider, setPendingDeleteRider] = useState(null);
  const [pendingDeleteWd, setPendingDeleteWd] = useState(null);
  const [pendingBulkAction, setPendingBulkAction] = useState(null); // { type: 'activate' | 'deactivate' | 'collect_cod' }

  // Table Filters, Sorting & Pagination (Deliveryman List View)
  const [searchQuery, setSearchQuery] = useState('');
  const [zoneFilter, setZoneFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('sl'); // 'sl' | 'name' | 'orders' | 'cash' | 'status'
  const [sortDir, setSortDir] = useState('asc');
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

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

  // Precompute metrics per rider cleanly for Table View (placed BEFORE early return!)
  const riderRows = useMemo(() => {
    return deliveryBoys.map((db, index) => {
      const assignedAll = orders.filter((o) => o.deliveryBoyId === db.id);
      const currentlyAssigned = assignedAll.filter(
        (o) => !['Delivered', 'Cancelled', 'Rejected'].includes(o.status)
      ).length;
      const cashInHand = assignedAll
        .filter(
          (o) =>
            (o.paymentMethod || '').toUpperCase().includes('COD') &&
            !['Cancelled', 'Rejected'].includes(o.status) &&
            !o.codReceivedDate
        )
        .reduce((s, o) => s + Number(o.total || 0), 0);

      return {
        ...db,
        sl: index + 1,
        totalOrdersCount: assignedAll.length,
        currentlyAssignedCount: currentlyAssigned,
        cashInHand,
        ratingVal: Number(db.rating ?? 5.0),
      };
    });
  }, [deliveryBoys, orders]);

  const filteredRiderRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = riderRows.filter((r) => {
      if (zoneFilter !== 'ALL' && (r.zone || '').toLowerCase() !== zoneFilter.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return (
        (r.name || '').toLowerCase().includes(q) ||
        (r.phone || '').toLowerCase().includes(q) ||
        (r.zone || '').toLowerCase().includes(q) ||
        (r.id || '').toLowerCase().includes(q)
      );
    });

    const sorted = [...list].sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'name') cmp = (a.name || '').localeCompare(b.name || '');
      else if (sortBy === 'orders') cmp = a.totalOrdersCount - b.totalOrdersCount;
      else if (sortBy === 'cash') cmp = a.cashInHand - b.cashInHand;
      else if (sortBy === 'status') cmp = Number(Boolean(b.isOnDuty)) - Number(Boolean(a.isOnDuty));
      else cmp = a.sl - b.sl;
      return sortDir === 'desc' ? -cmp : cmp;
    });
    return sorted;
  }, [riderRows, searchQuery, zoneFilter, sortBy, sortDir]);

  const totalCashInHand = useMemo(
    () => filteredRiderRows.reduce((s, r) => s + r.cashInHand, 0),
    [filteredRiderRows]
  );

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

        <div
        className="otp-demo-box"
        style={{
          background: '#eff6ff',
          borderColor: '#93c5fd',
          color: '#1e3a8a',
          marginBottom: 12,
          fontSize: 12,
        }}
      >
        <b>Portfolio / Demo Privacy Notice:</b> Rider profiles use synthetic sample IDs (<code>DEMO-ID-*</code> / <code>DEMO-DL-*</code>). Uploaded ID scans and raw KYC numbers are masked and <b>not</b> persisted in browser <code>localStorage</code>.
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

  const totalPages = Math.max(1, Math.ceil(filteredRiderRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const visibleRiderRows = filteredRiderRows.slice(startIdx, startIdx + pageSize);

  const toggleSort = (col) => {
    if (sortBy === col) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const handleExportRidersCsv = () => {
    const header = [
      'Sl',
      'Rider ID',
      'Name',
      'Rating',
      'Contact Info',
      'Zone',
      'Total Orders',
      'Cash In Hand (€)',
      'Currently Assigned Orders',
      'Active Status',
    ];
    const rows = filteredRiderRows.map((r, i) => [
      i + 1,
      r.id,
      `"${(r.name || '').replace(/"/g, '""')}"`,
      r.ratingVal.toFixed(1),
      `"${r.phone || ''}"`,
      `"${r.zone || ''}"`,
      r.totalOrdersCount,
      r.cashInHand.toFixed(2),
      r.currentlyAssignedCount,
      r.isOnDuty ? 'Online' : 'Offline',
    ]);
    const csv = [header.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zu-deliveryman-list-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const executeBulkAction = () => {
    if (!pendingBulkAction) return;
    const ids = filteredRiderRows.map((r) => r.id);
    if (pendingBulkAction.type === 'activate') {
      onBulkSetRiderDuty?.(ids, true);
      setSavedMsg(`Activated ${ids.length} rider(s) to Online!`);
    } else if (pendingBulkAction.type === 'deactivate') {
      onBulkSetRiderDuty?.(ids, false);
      setSavedMsg(`Set ${ids.length} rider(s) Offline.`);
    } else if (pendingBulkAction.type === 'collect_cod') {
      onCollectAllRiderCod?.(ids, currentEmployee?.name || currentEmployee?.id || 'Admin');
      setSavedMsg(`Collected pending COD balances for ${ids.length} rider(s)!`);
    }
    setPendingBulkAction(null);
    setTimeout(() => setSavedMsg(''), 3500);
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 12 }}>
        <h1 className="sb-page-heading" style={{ marginBottom: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
          <UserCheck size={21} color="#0284c7" />
          Deliveryman
        </h1>

        <div className="subtab-bar" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className={`nav-btn ${subTab === 'default' ? 'active' : ''}`}
            onClick={() => setSubTab('default')}
          >
            Deliveryman List ({deliveryBoys.length})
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
      </div>

      <div
        className="otp-demo-box"
        style={{
          background: '#eff6ff',
          borderColor: '#93c5fd',
          color: '#1e3a8a',
          marginBottom: 12,
          fontSize: 12,
        }}
      >
        <b>Portfolio / Demo Privacy Notice:</b> Rider profiles use synthetic sample IDs (<code>DEMO-ID-*</code> / <code>DEMO-DL-*</code>). Uploaded ID scans and raw KYC numbers are masked and <b>not</b> persisted in browser <code>localStorage</code>.
      </div>

      {savedMsg && (
        <div
          className="otp-demo-box"
          style={{ background: '#ecfdf5', borderColor: '#10b981', color: '#065f46', marginBottom: 12 }}
        >
          ✓ {savedMsg}
        </div>
      )}

      {subTab === 'default' || !canAddRider ? (
        <div className="sb-table-card" style={{ padding: 16 }}>
          {/* Top Summary & Zone Dropdown Row matching reference */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
              marginBottom: 14,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 800, fontSize: 15, color: '#0f172a' }}>
                  Deliveryman List
                </span>
                <span
                  style={{
                    background: '#e2e8f0',
                    color: '#0f172a',
                    fontSize: 12,
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: 6,
                  }}
                >
                  {filteredRiderRows.length}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 700, fontSize: 14, color: '#334155' }}>
                  Total Cash In Hand
                </span>
                <span
                  style={{
                    background: '#e2e8f0',
                    color: '#0f172a',
                    fontSize: 12.5,
                    fontWeight: 800,
                    padding: '3px 9px',
                    borderRadius: 6,
                  }}
                >
                  €{totalCashInHand.toFixed(2)}
                </span>
              </div>
            </div>

            <select
              aria-label="Filter riders by zone"
              className="form-input"
              style={{ width: 'auto', minWidth: 160, padding: '7px 12px', fontSize: 13 }}
              value={zoneFilter}
              onChange={(e) => {
                setZoneFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">All Zones</option>
              {zones.map((z) => (
                <option key={z.id} value={z.name}>
                  {z.name}
                </option>
              ))}
            </select>
          </div>

          {/* Search + Export Row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
              marginBottom: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div className="ym-search-group">
                <input
                  type="text"
                  className="ym-search-input"
                  placeholder="Ex : search name"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                />
                <button type="button" className="ym-search-btn" aria-label="Search riders">
                  <Search size={15} />
                </button>
              </div>

              <button
                type="button"
                className="ym-tool-btn"
                onClick={handleExportRidersCsv}
              >
                <Download size={14} /> Export
              </button>
            </div>
          </div>

          {/* 3 Color Action Buttons Row: Active All / Deactive All / Collect COD [All] */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
            {canWorkingTime && (
              <>
                <button
                  type="button"
                  style={{
                    border: 'none',
                    borderRadius: 8,
                    padding: '8px 16px',
                    fontSize: 13,
                    fontWeight: 700,
                    background: '#16a34a',
                    color: '#ffffff',
                    cursor: 'pointer',
                  }}
                  onClick={() => setPendingBulkAction({ type: 'activate' })}
                >
                  Active All Rider(s)
                </button>
                <button
                  type="button"
                  style={{
                    border: 'none',
                    borderRadius: 8,
                    padding: '8px 16px',
                    fontSize: 13,
                    fontWeight: 700,
                    background: '#ef4444',
                    color: '#ffffff',
                    cursor: 'pointer',
                  }}
                  onClick={() => setPendingBulkAction({ type: 'deactivate' })}
                >
                  Deactive All Rider(s)
                </button>
              </>
            )}

            <button
              type="button"
              style={{
                border: 'none',
                borderRadius: 8,
                padding: '8px 16px',
                fontSize: 13,
                fontWeight: 700,
                background: '#0891b2',
                color: '#ffffff',
                cursor: 'pointer',
              }}
              onClick={() => setPendingBulkAction({ type: 'collect_cod' })}
            >
              Collect COD [All]
            </button>
          </div>

          {/* Tabular Deliveryman Grid */}
          <div className="sb-table-scroll">
            <table className="sb-data-table">
              <thead>
                <tr>
                  <th onClick={() => toggleSort('sl')} style={{ cursor: 'pointer' }}>
                    Sl {sortBy === 'sl' ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
                  </th>
                  <th onClick={() => toggleSort('name')} style={{ cursor: 'pointer' }}>
                    Name {sortBy === 'name' ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
                  </th>
                  <th>Contact Info</th>
                  <th>Zone</th>
                  <th onClick={() => toggleSort('orders')} style={{ cursor: 'pointer' }}>
                    Total Orders {sortBy === 'orders' ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
                  </th>
                  <th onClick={() => toggleSort('cash')} style={{ cursor: 'pointer' }}>
                    Cash In Hand {sortBy === 'cash' ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
                  </th>
                  <th onClick={() => toggleSort('status')} style={{ cursor: 'pointer' }}>
                    Availability Status {sortBy === 'status' ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
                  </th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleRiderRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: 26, color: '#64748b' }}>
                      No delivery riders match your search or zone filter.
                    </td>
                  </tr>
                ) : (
                  visibleRiderRows.map((db, idx) => (
                    <tr
                      key={db.id}
                      style={{
                        cursor: canSensitiveDocs || canWorkingTime ? 'pointer' : 'default',
                      }}
                      onClick={() => {
                        if (canSensitiveDocs || canWorkingTime) openRiderWorkspace(db);
                      }}
                    >
                      <td style={{ fontWeight: 700, color: '#475569' }}>
                        {startIdx + idx + 1}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          {db.photo ? (
                            <img
                              src={db.photo}
                              alt={db.name}
                              style={{
                                width: 42,
                                height: 42,
                                borderRadius: 10,
                                objectFit: 'cover',
                                flexShrink: 0,
                              }}
                            />
                          ) : (
                            <div
                              style={{
                                width: 42,
                                height: 42,
                                borderRadius: 10,
                                background: '#e0f2fe',
                                color: '#0369a1',
                                fontWeight: 800,
                                display: 'grid',
                                placeItems: 'center',
                                flexShrink: 0,
                              }}
                            >
                              {db.name[0]}
                            </div>
                          )}
                          <div>
                            <div style={{ fontWeight: 700, color: '#0f172a' }}>{db.name}</div>
                            <div
                              style={{
                                fontSize: 12,
                                fontWeight: 700,
                                color: '#0891b2',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 3,
                              }}
                            >
                              <Star size={11} fill="#0891b2" color="#0891b2" />
                              {db.ratingVal.toFixed(1)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ fontSize: 13, color: '#334155' }}>
                        <div>{db.phone}</div>
                        {db.email && (
                          <div style={{ fontSize: 11, color: '#64748b' }}>{db.email}</div>
                        )}
                      </td>
                      <td style={{ fontWeight: 600 }}>{db.zone}</td>
                      <td style={{ fontWeight: 700 }}>{db.totalOrdersCount}</td>
                      <td style={{ fontWeight: 800, color: db.cashInHand > 0 ? '#0f172a' : '#475569' }}>
                        €{db.cashInHand.toFixed(2)}
                      </td>
                      <td style={{ fontSize: 12.5 }}>
                        <div style={{ color: '#475569' }}>
                          Currently assigned orders : <b>{db.currentlyAssignedCount}</b>
                        </div>
                        <div style={{ marginTop: 2 }}>
                          Active status :{' '}
                          <b style={{ color: db.isOnDuty ? '#16a34a' : '#64748b' }}>
                            {db.isOnDuty ? 'Online' : 'Offline'}
                          </b>
                        </div>
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          {canWorkingTime && (
                            <button
                              type="button"
                              className={db.isOnDuty ? 'danger-btn' : 'nav-btn active'}
                              style={{ padding: '4px 8px', fontSize: 11 }}
                              onClick={() => onToggleRiderDuty(db.id)}
                            >
                              {db.isOnDuty ? 'Offline' : 'Online'}
                            </button>
                          )}
                          {(canSensitiveDocs || canWorkingTime) && (
                            <button
                              type="button"
                              className="nav-btn"
                              style={{ padding: '4px 8px', fontSize: 11 }}
                              onClick={() => openRiderWorkspace(db)}
                            >
                              Open
                            </button>
                          )}
                          {db.cashInHand > 0 && onCollectAllRiderCod && (
                            <button
                              type="button"
                              className="nav-btn active"
                              style={{ padding: '4px 8px', fontSize: 11, background: '#0891b2', borderColor: '#0891b2' }}
                              onClick={() => {
                                onCollectAllRiderCod([db.id], currentEmployee?.name || 'Admin');
                                setSavedMsg(`Collected €${db.cashInHand.toFixed(2)} COD from ${db.name}`);
                                setTimeout(() => setSavedMsg(''), 3000);
                              }}
                            >
                              Collect COD
                            </button>
                          )}
                          {onDeleteDeliveryBoy && canAddRider && (
                            <button
                              type="button"
                              className="danger-btn"
                              style={{ padding: '4px 7px', fontSize: 11 }}
                              onClick={() => setPendingDeleteRider(db)}
                              title="Delete rider"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="sb-table-footer" style={{ marginTop: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                className="nav-btn"
                style={{ padding: '4px 10px', fontSize: 12 }}
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                ‹
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                <button
                  key={pNum}
                  type="button"
                  className={`nav-btn ${safePage === pNum ? 'active' : ''}`}
                  style={{
                    padding: '4px 10px',
                    fontSize: 12,
                    ...(safePage === pNum
                      ? { background: '#0891b2', borderColor: '#0891b2', color: '#fff' }
                      : {}),
                  }}
                  onClick={() => setPage(pNum)}
                >
                  {pNum}
                </button>
              ))}
              <button
                type="button"
                className="nav-btn"
                style={{ padding: '4px 10px', fontSize: 12 }}
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                ›
              </button>
            </div>

            <select
              className="sb-page-size-select"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
            >
              <option value={10}>10 / page</option>
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
            </select>
          </div>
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

      {/* Bulk Action Confirmation Popup */}
      {pendingBulkAction && (
        <div className="modal-backdrop" onClick={() => setPendingBulkAction(null)} style={{ zIndex: 120 }}>
          <div className="auth-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 8 }}>
              {pendingBulkAction.type === 'activate'
                ? 'Activate All Visible Riders?'
                : pendingBulkAction.type === 'deactivate'
                ? 'Deactivate All Visible Riders?'
                : 'Collect All Pending COD Balances?'}
            </h3>
            <p className="section-subtitle" style={{ marginBottom: 16 }}>
              {pendingBulkAction.type === 'collect_cod'
                ? `Mark €${totalCashInHand.toFixed(2)} Cash In Hand across ${filteredRiderRows.length} visible rider(s) as Received?`
                : `Apply to ${filteredRiderRows.length} rider(s) currently shown (${zoneFilter === 'ALL' ? 'All Zones' : zoneFilter})?`}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setPendingBulkAction(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className={pendingBulkAction.type === 'deactivate' ? 'danger-btn' : 'btn-primary'}
                onClick={executeBulkAction}
              >
                Confirm
              </button>
            </div>
          </div>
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
