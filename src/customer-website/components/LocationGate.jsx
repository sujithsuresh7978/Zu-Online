import { useEffect, useState } from 'react';
import { MapPin, Navigation, Loader2, Globe } from 'lucide-react';

const QUICK_LOCATIONS = [
  'Sliema, Malta',
  'Valletta, Malta',
  'Msida, Malta',
  "St. Julian's, Malta",
];

/**
 * LocationGate:
 * 1. On localhost / HTTPS: asks browser GPS permission and reverse-geocodes via OpenStreetMap.
 * 2. On phone over local HTTP IP (where browsers block GPS): offers IP-based auto-detect,
 *    1-tap quick area buttons, and manual entry with clear validation!
 */
export default function LocationGate({ onLocationSaved, onCancel, isModal = false }) {
  const [status, setStatus] = useState('idle'); // 'idle' | 'detecting' | 'error'
  const [errorMsg, setErrorMsg] = useState('');
  const [manualAddress, setManualAddress] = useState('');
  const [manualError, setManualError] = useState('');

  const detectViaIpFallback = async () => {
    setStatus('detecting');
    setErrorMsg('');
    try {
      const res = await fetch('https://get.geojs.io/v1/ip/geo.json');
      if (res.ok) {
        const data = await res.json();
        const label = [data.city, data.country].filter(Boolean).join(', ') || 'Malta';
        onLocationSaved({
          label,
          lat: data.latitude ? Number(data.latitude) : null,
          lng: data.longitude ? Number(data.longitude) : null,
          source: 'ip',
          updatedAt: new Date().toISOString(),
        });
        return;
      }
    } catch {
      // Ignore and show helpful message
    }
    setStatus('error');
    setErrorMsg('Auto-detect could not complete. Please tap a quick location or type your area below.');
  };

  const detectAndSaveLocation = () => {
    // Mobile browsers block navigator.geolocation on non-HTTPS LAN IPs (http://10.x.x.x)
    if (!window.isSecureContext) {
      setStatus('error');
      setErrorMsg(
        'Mobile browsers block GPS on http:// IP links (HTTPS is required for GPS). Tap "Auto-Detect via Network" or choose your area below!'
      );
      return;
    }

    if (!navigator.geolocation) {
      setStatus('error');
      setErrorMsg('Your browser does not support GPS location. Please choose or type your area below.');
      return;
    }

    setStatus('detecting');
    setErrorMsg('');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        let label = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;

        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
          );
          if (res.ok) {
            const data = await res.json();
            const addr = data.address || {};
            const area =
              addr.suburb ||
              addr.neighbourhood ||
              addr.town ||
              addr.city ||
              addr.village ||
              addr.county;
            const country = addr.country;
            if (area && country) {
              label = `${area}, ${country}`;
            } else if (data.display_name) {
              label = data.display_name.split(',').slice(0, 2).join(', ');
            }
          }
        } catch {
          // Safe fallback to coordinates
        }

        onLocationSaved({
          label,
          lat: latitude,
          lng: longitude,
          source: 'gps',
          updatedAt: new Date().toISOString(),
        });
      },
      (err) => {
        setStatus('error');
        if (err.code === err.PERMISSION_DENIED) {
          setErrorMsg(
            'GPS permission was denied or blocked by browser. Use "Auto-Detect via Network" or select your area below!'
          );
        } else {
          setErrorMsg('Could not fetch GPS location. Use "Auto-Detect via Network" or type your area below.');
        }
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  useEffect(() => {
    if (!isModal && window.isSecureContext) {
      detectAndSaveLocation();
    } else if (!isModal && !window.isSecureContext) {
      setErrorMsg(
        'Phone browsers require HTTPS for GPS. Use "Auto-Detect via Network" or tap/type your location below!'
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveManualLabel = (value) => {
    const trimmed = value.trim();
    if (!trimmed) {
      setManualError('Please type your city or area name first (e.g. Sliema, Malta).');
      return;
    }
    setManualError('');
    onLocationSaved({
      label: trimmed,
      lat: null,
      lng: null,
      source: 'manual',
      updatedAt: new Date().toISOString(),
    });
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    saveManualLabel(manualAddress);
  };

  return (
    <div className="center-screen">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo-big">
            <MapPin size={26} />
          </div>
          <h2 className="auth-title">Set Your Location</h2>
          <p className="auth-subtitle">
            Save your area so <b>zu online</b> can show nearby restaurants & delivery charges.
          </p>
        </div>

        <div style={{ display: 'grid', gap: 10 }}>
          <button
            type="button"
            className="btn-primary"
            style={{ width: '100%' }}
            onClick={detectAndSaveLocation}
            disabled={status === 'detecting'}
          >
            {status === 'detecting' ? (
              <>
                <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
                Detecting your location...
              </>
            ) : (
              <>
                <Navigation size={17} />
                Allow & Auto-Save GPS Location
              </>
            )}
          </button>

          <button
            type="button"
            className="btn-secondary"
            style={{ width: '100%' }}
            onClick={detectViaIpFallback}
            disabled={status === 'detecting'}
          >
            <Globe size={16} />
            Auto-Detect via Network (Works on Phone HTTP)
          </button>
        </div>

        {errorMsg && (
          <p className="error-text" style={{ marginTop: 12, marginBottom: 0 }}>
            {errorMsg}
          </p>
        )}

        {/* 1-Tap Quick Locations */}
        <div style={{ marginTop: 18 }}>
          <div className="form-label">Quick Select Area (1-Tap)</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {QUICK_LOCATIONS.map((loc) => (
              <button
                key={loc}
                type="button"
                className="nav-btn"
                style={{ fontSize: 12, padding: '7px 11px' }}
                onClick={() => saveManualLabel(loc)}
              >
                📍 {loc}
              </button>
            ))}
          </div>
        </div>

        {/* Manual Input */}
        <form onSubmit={handleManualSubmit} style={{ marginTop: 18 }}>
          <div className="form-group" style={{ marginBottom: 10 }}>
            <label className="form-label">Or enter location manually</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Sliema, Malta"
              value={manualAddress}
              onChange={(e) => {
                setManualAddress(e.target.value);
                if (manualError) setManualError('');
              }}
            />
          </div>
          {manualError && <p className="error-text">{manualError}</p>}
          <button type="submit" className="btn-primary" style={{ width: '100%' }}>
            Save Manual Location & Continue →
          </button>
        </form>

        {isModal && onCancel && (
          <button
            type="button"
            className="btn-secondary"
            style={{ width: '100%', marginTop: 10, border: 'none' }}
            onClick={onCancel}
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}
