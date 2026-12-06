import { useState } from 'react';
import { PhoneCall, Clock, Lock, Eye, EyeOff, X, Bike, CheckCircle2, Wallet } from 'lucide-react';
import { cropImageTo500x500 } from '../../shared/services/imageCrop';
import { maskSecret } from '../../shared/services/security';

function formatWorkedDuration(totalMinutes, dutyStartedAt, isOnDuty) {
  let mins = Number(totalMinutes || 0);
  if (isOnDuty && dutyStartedAt) {
    const liveDiff = Math.max(0, Math.floor((Date.now() - new Date(dutyStartedAt).getTime()) / 60000));
    mins += liveDiff;
  }
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return `${hrs}h ${rem}m`;
}

export default function DeliveryBoysSection({
  deliveryBoys,
  orders = [],
  zones,
  onAddDeliveryBoy,
  onUpdateDeliveryBoy,
  onToggleRiderDuty,
  subPerms = ['details_only', 'working_time', 'sensitive_docs', 'add_rider'],
}) {
  const canWorkingTime = subPerms.includes('working_time');
  const canSensitiveDocs = subPerms.includes('sensitive_docs');
  const canAddRider = subPerms.includes('add_rider');
  const [subTab, setSubTab] = useState('default');
  const [selectedBoyId, setSelectedBoyId] = useState(null);
  const [revealDocs, setRevealDocs] = useState(false);

  // Rider Onboarding Fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicle, setVehicle] = useState('Scooter');
  const [zone, setZone] = useState(zones[0]?.name || 'Sliema');
  const [drivingLicence, setDrivingLicence] = useState('');
  const [idProofType, setIdProofType] = useState('Aadhaar Number');
  const [idProofNumber, setIdProofNumber] = useState('');
  const [photo, setPhoto] = useState('');
  const [idPhoto, setIdPhoto] = useState('');

  // Modal Profile Edit Draft State
  const [editDraft, setEditDraft] = useState(null);
  const [savedMsg, setSavedMsg] = useState('');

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

  const openRiderProfile = (boy) => {
    setSelectedBoyId(boy.id);
    setRevealDocs(false);
    setSavedMsg('');
    setEditDraft({
      name: boy.name || '',
      phone: boy.phone || '',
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
      vehicle,
      zone,
      drivingLicence: drivingLicence.trim().toUpperCase(),
      idProofType,
      idProofNumber: idProofNumber.trim(),
      photo,
      idPhoto,
      isOnDuty: true,
      dutyStartedAt: new Date().toISOString(),
      totalWorkedMinutes: 0,
      status: 'Available',
    });

    setName('');
    setPhone('');
    setDrivingLicence('');
    setIdProofNumber('');
    setPhoto('');
    setIdPhoto('');
    setSubTab('default');
  };

  const handleSaveRiderProfile = (e) => {
    e.preventDefault();
    if (!selectedBoyId || !editDraft || !onUpdateDeliveryBoy) return;
    onUpdateDeliveryBoy(selectedBoyId, {
      name: editDraft.name.trim(),
      phone: editDraft.phone.trim(),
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
    setSavedMsg('Rider profile & secured documents updated!');
    setTimeout(() => setSavedMsg(''), 2500);
  };

  const activeRider = deliveryBoys.find((b) => b.id === selectedBoyId) || null;
  const riderOrders = activeRider
    ? orders.filter((o) => o.deliveryBoyId === activeRider.id)
    : [];
  const riderDelivered = riderOrders.filter((o) => o.status === 'Delivered');
  const riderCodCollected = riderOrders
    .filter((o) => (o.paymentMethod || '').toUpperCase().includes('COD') && o.codReceivedDate)
    .reduce((s, o) => s + Number(o.total || 0), 0);

  return (
    <div>
      <h1 className="section-title">
        {canWorkingTime ? 'Delivery Boys & Working Time' : 'Delivery Boys (Basic Details)'}
      </h1>
      <div className="subtab-bar">
        <button
          type="button"
          className={`nav-btn ${subTab === 'default' ? 'active' : ''}`}
          onClick={() => setSubTab('default')}
        >
          {canWorkingTime ? `Riders & Working Time (${deliveryBoys.length})` : `Rider Details (${deliveryBoys.length})`}
        </button>
        {canAddRider && (
          <button
            type="button"
            className={`nav-btn ${subTab === 'add' ? 'active' : ''}`}
            onClick={() => setSubTab('add')}
          >
            Add Delivery Boy
          </button>
        )}
      </div>

      {subTab === 'default' || !canAddRider ? (
        <div className="panel-card">
          <p className="section-subtitle" style={{ marginBottom: 14 }}>
            {canWorkingTime
              ? 'Click any rider to open their Full Profile, Delivery Stats, Payout Bank Vault & Secured KYC Documents.'
              : 'Viewing basic delivery rider contact, vehicle, and zone details.'}
          </p>
          {deliveryBoys.map((db) => (
            <div
              key={db.id}
              className="banner-list-item"
              style={{ alignItems: 'flex-start', cursor: canSensitiveDocs || canWorkingTime ? 'pointer' : 'default' }}
              onClick={() => {
                if (canSensitiveDocs || canWorkingTime) openRiderProfile(db);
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
                        {' '}• <Lock size={11} style={{ verticalAlign: '-1px' }} /> DL: <code>{maskSecret(db.drivingLicence, 4)}</code>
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
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#0369a1', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={13} />
                        Working Time: {formatWorkedDuration(db.totalWorkedMinutes, db.dutyStartedAt, db.isOnDuty)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div
                style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}
                onClick={(e) => e.stopPropagation()}
              >
                {canWorkingTime && (
                  <button
                    type="button"
                    className={db.isOnDuty ? 'danger-btn' : 'nav-btn active'}
                    onClick={() => onToggleRiderDuty(db.id)}
                  >
                    {db.isOnDuty ? 'Clock Off Duty' : 'Clock On Duty'}
                  </button>
                )}
                {(canSensitiveDocs || canWorkingTime) && (
                  <button
                    type="button"
                    className="nav-btn"
                    style={{ padding: '5px 10px', fontSize: 12 }}
                    onClick={() => openRiderProfile(db)}
                  >
                    View Profile
                  </button>
                )}
                <a href={`tel:${db.phone}`} className="nav-btn" style={{ textDecoration: 'none', padding: '6px 10px', fontSize: 12 }}>
                  <PhoneCall size={13} /> {db.phone}
                </a>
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
                <input type="text" className="form-input" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div>
                <label className="form-label">Mobile Number *</label>
                <input type="tel" className="form-input" value={phone} onChange={(e) => setPhone(e.target.value)} required />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label className="form-label">Vehicle Type</label>
                <input type="text" className="form-input" value={vehicle} onChange={(e) => setVehicle(e.target.value)} />
              </div>
              <div>
                <label className="form-label">Assigned Zone</label>
                <select className="form-input" value={zone} onChange={(e) => setZone(e.target.value)}>
                  {zones.map((z) => <option key={z.id} value={z.name}>{z.name}</option>)}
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
                <select className="form-input" value={idProofType} onChange={(e) => setIdProofType(e.target.value)}>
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
                <input type="file" accept="image/*" onChange={handleFileUpload(setPhoto)} style={{ fontSize: 12 }} />
              </div>
              <div>
                <label className="form-label">Passport / ID Photo (500×500 Secured)</label>
                <input type="file" accept="image/*" onChange={handleFileUpload(setIdPhoto)} style={{ fontSize: 12 }} />
              </div>
            </div>

            <button type="submit" className="btn-primary">
              Register Delivery Boy
            </button>
          </form>
        </div>
      )}

      {/* Delivery Boy Profile & Secured Documents Modal */}
      {activeRider && editDraft && (
        <div className="modal-backdrop" onClick={() => setSelectedBoyId(null)}>
          <div
            className="auth-card"
            style={{ maxWidth: 740, maxHeight: '90vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {editDraft.photo ? (
                  <img
                    src={editDraft.photo}
                    alt={activeRider.name}
                    style={{ width: 54, height: 54, borderRadius: '50%', objectFit: 'cover' }}
                  />
                ) : (
                  <div className="brand-badge" style={{ width: 54, height: 54, borderRadius: '50%' }}>
                    <Bike size={22} />
                  </div>
                )}
                <div>
                  <h2 style={{ fontSize: 19, fontWeight: 800 }}>
                    {activeRider.name} ({activeRider.id})
                  </h2>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    {activeRider.vehicle} • Zone: {activeRider.zone}
                  </div>
                </div>
              </div>
              <button type="button" className="nav-btn" onClick={() => setSelectedBoyId(null)}>
                <X size={16} /> Close
              </button>
            </div>

            <div className="categories-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', marginBottom: 14 }}>
              <div className="detail-subcard">
                <div className="sb-kpi-label">Delivered Orders</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#10b981', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={18} /> {riderDelivered.length}
                </div>
              </div>
              <div className="detail-subcard">
                <div className="sb-kpi-label">COD Settled</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#0284c7', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Wallet size={18} /> €{riderCodCollected.toFixed(2)}
                </div>
              </div>
              {canWorkingTime && (
                <div className="detail-subcard">
                  <div className="sb-kpi-label">Working Time</div>
                  <div style={{ fontSize: 20, fontWeight: 800 }}>
                    {formatWorkedDuration(activeRider.totalWorkedMinutes, activeRider.dutyStartedAt, activeRider.isOnDuty)}
                  </div>
                </div>
              )}
            </div>

            {savedMsg && (
              <div className="otp-demo-box" style={{ background: '#ecfdf5', borderColor: '#10b981', color: '#065f46' }}>
                ✓ {savedMsg}
              </div>
            )}

            <form onSubmit={handleSaveRiderProfile} style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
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
                    {zones.map((z) => <option key={z.id} value={z.name}>{z.name}</option>)}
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

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <label className="form-label">Driving Licence</label>
                      <input
                        type={revealDocs ? 'text' : 'password'}
                        className="form-input"
                        value={editDraft.drivingLicence}
                        onChange={(e) => setEditDraft((p) => ({ ...p, drivingLicence: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="form-label">{editDraft.idProofType || 'ID Proof'}</label>
                      <input
                        type={revealDocs ? 'text' : 'password'}
                        className="form-input"
                        value={editDraft.idProofNumber}
                        onChange={(e) => setEditDraft((p) => ({ ...p, idProofNumber: e.target.value }))}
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
                        onChange={(e) => setEditDraft((p) => ({ ...p, bankAccount: e.target.value }))}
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
                <button type="submit" className="btn-primary">
                  Save Rider Profile & Security Vault
                </button>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
