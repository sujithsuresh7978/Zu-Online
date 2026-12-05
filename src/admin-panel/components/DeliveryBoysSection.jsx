import { useState } from 'react';
import { PhoneCall, Clock } from 'lucide-react';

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
  zones,
  onAddDeliveryBoy,
  onToggleRiderDuty,
}) {
  const [subTab, setSubTab] = useState('default');

  // Rider Onboarding Fields (Driving Licence, Aadhaar/Passport, Photo, Passport Photo)
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicle, setVehicle] = useState('Scooter');
  const [zone, setZone] = useState(zones[0]?.name || 'Sliema');
  const [drivingLicence, setDrivingLicence] = useState('');
  const [idProofType, setIdProofType] = useState('Aadhaar Number');
  const [idProofNumber, setIdProofNumber] = useState('');
  const [photo, setPhoto] = useState('');
  const [idPhoto, setIdPhoto] = useState('');

  const handleFileUpload = (setter) => (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setter(reader.result);
    };
    reader.readAsDataURL(file);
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

  return (
    <div>
      <h1 className="section-title">Delivery Boys & Working Time</h1>
      <div className="subtab-bar">
        <button
          type="button"
          className={`nav-btn ${subTab === 'default' ? 'active' : ''}`}
          onClick={() => setSubTab('default')}
        >
          Riders & Working Time ({deliveryBoys.length})
        </button>
        <button
          type="button"
          className={`nav-btn ${subTab === 'add' ? 'active' : ''}`}
          onClick={() => setSubTab('add')}
        >
          Add Delivery Boy
        </button>
      </div>

      {subTab === 'default' ? (
        <div className="panel-card">
          <p className="section-subtitle" style={{ marginBottom: 14 }}>
            No fixed on/off shift limits — Admin can see live duty status and total working time for each rider.
          </p>
          {deliveryBoys.map((db) => (
            <div key={db.id} className="banner-list-item" style={{ alignItems: 'flex-start' }}>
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
                    {db.vehicle} • Zone: <b>{db.zone}</b> • DL: <code>{db.drivingLicence || '-'}</code>
                  </div>
                  <div style={{ fontSize: 12, color: '#475569' }}>
                    {db.idProofType || 'ID'}: <code>{db.idProofNumber || '-'}</code>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6, flexWrap: 'wrap' }}>
                    <span className={`status-badge ${db.isOnDuty ? 'open' : 'soon'}`}>
                      {db.isOnDuty ? 'ON DUTY' : 'OFF DUTY'}
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#0369a1', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={13} />
                      Working Time: {formatWorkedDuration(db.totalWorkedMinutes, db.dutyStartedAt, db.isOnDuty)}
                    </span>
                    {db.idPhoto && (
                      <a href={db.idPhoto} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: '#0284c7', fontWeight: 700 }}>
                        View ID Photo
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
                <button
                  type="button"
                  className={db.isOnDuty ? 'danger-btn' : 'nav-btn active'}
                  onClick={() => onToggleRiderDuty(db.id)}
                >
                  {db.isOnDuty ? 'Clock Off Duty' : 'Clock On Duty'}
                </button>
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
                <label className="form-label">Rider Photo (Upload)</label>
                <input type="file" accept="image/*" onChange={handleFileUpload(setPhoto)} style={{ fontSize: 12 }} />
              </div>
              <div>
                <label className="form-label">Passport / ID Photo (Upload)</label>
                <input type="file" accept="image/*" onChange={handleFileUpload(setIdPhoto)} style={{ fontSize: 12 }} />
              </div>
            </div>

            <button type="submit" className="btn-primary">
              Register Delivery Boy
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
