import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin,
  Navigation,
  Loader2,
  Globe,
  Search,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { findMatchingZoneForLocation } from '../../shared/services/geo';
import { makePinIcon, reverseGeocodeOsm, searchOsmPlaces } from '../../shared/services/mapUtils';

const FALLBACK_QUICK_SPOTS = [
  { label: 'Sliema, Malta', lat: 35.9122, lng: 14.5041 },
  { label: 'Valletta, Malta', lat: 35.8989, lng: 14.5146 },
  { label: 'Msida, Malta', lat: 35.8978, lng: 14.4894 },
  { label: "St. Julian's, Malta", lat: 35.9181, lng: 14.4901 },
];

export default function LocationGate({
  zones = [],
  savedLocation = null,
  onLocationSaved,
  onCancel,
  isModal = false,
}) {
  const activeZones = useMemo(
    () => zones.filter((z) => z.isActive !== false),
    [zones]
  );

  const [pinLat, setPinLat] = useState(
    Number(savedLocation?.lat ?? activeZones[0]?.lat ?? 35.9122)
  );
  const [pinLng, setPinLng] = useState(
    Number(savedLocation?.lng ?? activeZones[0]?.lng ?? 14.5041)
  );
  const [addressLabel, setAddressLabel] = useState(
    savedLocation?.label || 'Sliema, Malta'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const [status, setStatus] = useState('idle'); // 'idle' | 'detecting' | 'error'
  const [errorMsg, setErrorMsg] = useState('');

  const mapElRef = useRef(null);
  const mapObjRef = useRef(null);
  const pinMarkerRef = useRef(null);

  const matchedZone = useMemo(
    () =>
      findMatchingZoneForLocation(activeZones, addressLabel, {
        lat: pinLat,
        lng: pinLng,
      }),
    [activeZones, addressLabel, pinLat, pinLng]
  );

  const handleMapCoordinatePick = async (nextLat, nextLng, presetLabel = '') => {
    const la = Number(nextLat.toFixed(6));
    const lo = Number(nextLng.toFixed(6));
    setPinLat(la);
    setPinLng(lo);
    setErrorMsg('');

    if (presetLabel) {
      setAddressLabel(presetLabel);
      return;
    }

    const revLabel = await reverseGeocodeOsm(la, lo);
    if (revLabel) {
      setAddressLabel(revLabel);
    } else {
      const zoneHit = findMatchingZoneForLocation(activeZones, '', { lat: la, lng: lo });
      setAddressLabel(zoneHit ? `${zoneHit.name} (${la.toFixed(3)}, ${lo.toFixed(3)})` : `${la.toFixed(4)}, ${lo.toFixed(4)}`);
    }
  };

  const detectViaIpFallback = async () => {
    setStatus('detecting');
    setErrorMsg('');
    try {
      const res = await fetch('https://get.geojs.io/v1/ip/geo.json');
      if (res.ok) {
        const data = await res.json();
        const la = data.latitude ? Number(data.latitude) : 35.9122;
        const lo = data.longitude ? Number(data.longitude) : 14.5041;
        const label = [data.city, data.country].filter(Boolean).join(', ') || 'Malta';
        setPinLat(la);
        setPinLng(lo);
        setAddressLabel(label);
        mapObjRef.current?.setView([la, lo], 14, { animate: true });
        setStatus('idle');
        return;
      }
    } catch {
      // Ignore network fallback errors
    }
    setStatus('error');
    setErrorMsg('Auto-detect could not complete. Please search or click on the map below.');
  };

  const detectAndSaveLocation = () => {
    if (!window.isSecureContext) {
      setStatus('error');
      setErrorMsg('Browser requires HTTPS for GPS. Click anywhere on the map or search your area.');
      return;
    }
    if (!navigator.geolocation) {
      setStatus('error');
      setErrorMsg('GPS is not supported in this browser. Pick your pin on the map instead.');
      return;
    }

    setStatus('detecting');
    setErrorMsg('');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setPinLat(latitude);
        setPinLng(longitude);
        mapObjRef.current?.setView([latitude, longitude], 14, { animate: true });
        const label = (await reverseGeocodeOsm(latitude, longitude)) || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
        setAddressLabel(label);
        setStatus('idle');
      },
      (err) => {
        setStatus('error');
        if (err.code === err.PERMISSION_DENIED) {
          setErrorMsg('GPS permission denied. Click on the map or select a zone below!');
        } else {
          setErrorMsg('Could not detect GPS. Click on the map or type your address below.');
        }
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Initialize OpenStreetMap + Leaflet map with Zone coverage circles & customer pin
  useEffect(() => {
    if (!mapElRef.current) return undefined;

    const map = L.map(mapElRef.current, {
      center: [pinLat, pinLng],
      zoom: 13,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    mapObjRef.current = map;

    // Draw all active delivery zone surroundings cleanly
    activeZones.forEach((z) => {
      const la = Number(z.lat ?? 35.9122);
      const lo = Number(z.lng ?? 14.5041);
      const rMeters = Math.max(0.5, Number(z.radiusKm || 5)) * 1000;
      if (Array.isArray(z.polygon) && z.polygon.length >= 3) {
        L.polygon(z.polygon, {
          color: '#0284c7',
          fillColor: '#38bdf8',
          fillOpacity: 0.14,
          weight: 1.5,
        })
          .bindTooltip(`${z.name} Zone • €${Number(z.deliveryCharge || 0).toFixed(2)}`)
          .addTo(map);
      } else {
        L.circle([la, lo], {
          radius: rMeters,
          color: '#0284c7',
          fillColor: '#38bdf8',
          fillOpacity: 0.12,
          weight: 1.5,
          dashArray: '4 4',
        })
          .bindTooltip(`${z.name} (${z.radiusKm || 5} km)`)
          .addTo(map);
      }
    });

    // Customer draggable pinpoint
    const marker = L.marker([pinLat, pinLng], {
      draggable: true,
      icon: makePinIcon('#16a34a', 30),
    }).addTo(map);
    pinMarkerRef.current = marker;

    marker.on('dragend', (ev) => {
      const pos = ev.target.getLatLng();
      handleMapCoordinatePick(pos.lat, pos.lng);
    });

    map.on('click', (evt) => {
      marker.setLatLng(evt.latlng);
      handleMapCoordinatePick(evt.latlng.lat, evt.latlng.lng);
    });

    setTimeout(() => map.invalidateSize(), 150);

    return () => {
      map.remove();
      mapObjRef.current = null;
      pinMarkerRef.current = null;
    };
    // Initialize map once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep marker synced when user taps a preset or searches an address
  useEffect(() => {
    if (pinMarkerRef.current) {
      pinMarkerRef.current.setLatLng([pinLat, pinLng]);
    }
  }, [pinLat, pinLng]);

  const handleSearchAddress = async (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    try {
      const hits = await searchOsmPlaces(q);
      setSearchResults(hits);
      if (hits.length > 0) {
        const first = hits[0];
        const la = Number(first.lat);
        const lo = Number(first.lon);
        const shortName = (first.display_name || q).split(',').slice(0, 2).join(', ');
        mapObjRef.current?.setView([la, lo], 14, { animate: true });
        await handleMapCoordinatePick(la, lo, shortName);
      }
    } catch {
      const localMatch =
        activeZones.find((z) => z.name.toLowerCase().includes(q.toLowerCase())) ||
        FALLBACK_QUICK_SPOTS.find((s) => s.label.toLowerCase().includes(q.toLowerCase()));
      if (localMatch) {
        const la = Number(localMatch.lat);
        const lo = Number(localMatch.lng);
        mapObjRef.current?.setView([la, lo], 14, { animate: true });
        handleMapCoordinatePick(la, lo, localMatch.name || localMatch.label);
      }
    } finally {
      setSearching(false);
    }
  };

  const handleConfirmLocation = (e) => {
    if (e) e.preventDefault();
    const trimmed = addressLabel.trim();
    if (!trimmed) {
      setErrorMsg('Please select a point on the map or enter your delivery address.');
      return;
    }
    onLocationSaved({
      label: trimmed,
      lat: pinLat,
      lng: pinLng,
      zoneId: matchedZone?.id || '',
      zoneName: matchedZone?.name || '',
      source: 'map',
      updatedAt: new Date().toISOString(),
    });
  };

  const quickSpots =
    activeZones.length > 0
      ? activeZones.map((z) => ({
          label: `${z.name}, Malta`,
          shortLabel: z.name,
          lat: Number(z.lat ?? 35.9122),
          lng: Number(z.lng ?? 14.5041),
        }))
      : FALLBACK_QUICK_SPOTS.map((s) => ({ ...s, shortLabel: s.label.split(',')[0] }));

  const cardInner = (
    <div
      className="auth-card bolt-loc-modal-card"
      style={{ maxWidth: 680, width: '100%', padding: 20 }}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Modal Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: '#e0f2fe',
              color: '#0284c7',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <MapPin size={20} />
          </div>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 900, margin: 0 }}>
              Delivery Address & Live Map
            </h2>
            <p className="section-subtitle" style={{ margin: 0, fontSize: 12 }}>
              Search or move the green pin inside highlighted blue delivery zones
            </p>
          </div>
        </div>

        {isModal && onCancel && (
          <button
            type="button"
            className="nav-btn"
            style={{ padding: '6px 9px' }}
            onClick={onCancel}
            aria-label="Close address map modal"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Address Search & GPS Row */}
      <form onSubmit={handleSearchAddress} style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={15} style={{ position: 'absolute', left: 11, top: 12, color: '#64748b' }} />
          <input
            type="text"
            className="form-input"
            style={{ paddingLeft: 34 }}
            placeholder="Search street, area, or city on map..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <button type="submit" className="nav-btn active" disabled={searching}>
          {searching ? 'Finding...' : 'Search Map'}
        </button>
        <button
          type="button"
          className="nav-btn"
          onClick={detectAndSaveLocation}
          disabled={status === 'detecting'}
          title="Use GPS location"
        >
          {status === 'detecting' ? (
            <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
          ) : (
            <Navigation size={14} />
          )}
          GPS
        </button>
        <button
          type="button"
          className="nav-btn"
          onClick={detectViaIpFallback}
          disabled={status === 'detecting'}
          title="Auto-detect via network"
        >
          <Globe size={14} /> Net
        </button>
      </form>

      {searchResults.length > 0 && (
        <div
          style={{
            background: '#f8fafc',
            border: '1px solid #cbd5e1',
            borderRadius: 10,
            padding: 6,
            marginBottom: 8,
            display: 'grid',
            gap: 4,
            maxHeight: 130,
            overflowY: 'auto',
          }}
        >
          {searchResults.map((r) => (
            <button
              key={r.place_id}
              type="button"
              className="nav-btn"
              style={{ textAlign: 'left', fontSize: 12, padding: '5px 8px' }}
              onClick={() => {
                const la = Number(r.lat);
                const lo = Number(r.lon);
                const shortName = (r.display_name || '').split(',').slice(0, 2).join(', ');
                mapObjRef.current?.setView([la, lo], 14, { animate: true });
                handleMapCoordinatePick(la, lo, shortName);
                setSearchResults([]);
              }}
            >
              <MapPin size={12} /> {r.display_name}
            </button>
          ))}
        </div>
      )}

      {/* Quick Zone Chips */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
        {quickSpots.map((spot) => (
          <button
            key={spot.label}
            type="button"
            className="nav-btn"
            style={{ fontSize: 11.5, padding: '4px 10px' }}
            onClick={() => {
              mapObjRef.current?.setView([spot.lat, spot.lng], 13, { animate: true });
              handleMapCoordinatePick(spot.lat, spot.lng, spot.label);
            }}
          >
            📍 {spot.shortLabel}
          </button>
        ))}
      </div>

      {/* Live Interactive OpenStreetMap */}
      <div
        ref={mapElRef}
        style={{
          width: '100%',
          height: 280,
          borderRadius: 14,
          overflow: 'hidden',
          border: '1.5px solid #cbd5e1',
          marginBottom: 10,
          zIndex: 1,
        }}
      />

      {/* Zone Match Status Indicator */}
      <div
        style={{
          padding: '8px 12px',
          borderRadius: 10,
          fontSize: 12.5,
          fontWeight: 700,
          marginBottom: 10,
          display: 'flex',
          alignItems: 'center',
          gap: 7,
          background: matchedZone ? '#dcfce7' : '#fef3c7',
          color: matchedZone ? '#166534' : '#92400e',
          border: `1px solid ${matchedZone ? '#86efac' : '#fcd34d'}`,
        }}
      >
        {matchedZone ? (
          <>
            <CheckCircle2 size={15} />
            Inside <b>{matchedZone.name}</b> Zone • Delivery Fee €
            {Number(matchedZone.deliveryCharge || 0).toFixed(2)} ({matchedZone.radiusKm || 5} km coverage)
          </>
        ) : (
          <>
            <AlertCircle size={15} />
            Outside highlighted blue zones — move green pin into a delivery zone or confirm manually
          </>
        )}
      </div>

      {errorMsg && (
        <p className="error-text" style={{ marginBottom: 8 }}>
          {errorMsg}
        </p>
      )}

      {/* Selected Address Label + Confirm */}
      <form onSubmit={handleConfirmLocation} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <input
          type="text"
          className="form-input"
          style={{ flex: '1 1 240px' }}
          placeholder="Delivery address / area name..."
          value={addressLabel}
          onChange={(e) => setAddressLabel(e.target.value)}
          required
        />
        <button type="submit" className="btn-primary" style={{ padding: '11px 18px' }}>
          Confirm Delivery Address →
        </button>
      </form>
    </div>
  );

  if (isModal) {
    return (
      <div className="pcm-backdrop" style={{ zIndex: 130 }} onClick={onCancel}>
        {cardInner}
      </div>
    );
  }

  return <div className="center-screen">{cardInner}</div>;
}
