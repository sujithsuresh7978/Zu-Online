import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin,
  Search,
  CircleDot,
  Hexagon,
  Ruler,
  RotateCcw,
  Trash2,
  Edit2,
  PlusCircle,
  CheckCircle2,
  Compass,
} from 'lucide-react';
import { calculateDistanceKm } from '../../shared/services/geo';

const QUICK_LOCATIONS = [
  { label: 'Sliema, Malta', lat: 35.9122, lng: 14.5041 },
  { label: 'Valletta, Malta', lat: 35.8989, lng: 14.5146 },
  { label: 'Mellieha, Malta', lat: 35.9564, lng: 14.3622 },
  { label: 'Msida, Malta', lat: 35.8978, lng: 14.4894 },
  { label: 'Bugibba, Malta', lat: 35.9492, lng: 14.4119 },
  { label: 'Kochi, Kerala', lat: 9.9312, lng: 76.2673 },
];

const ZONE_COLORS = ['#0284c7', '#16a34a', '#7c3aed', '#ea580c', '#0891b2', '#db2777'];

function makePinIcon(color = '#0284c7') {
  return L.divIcon({
    className: 'zu-map-pin-icon',
    html: `<div style="width:26px;height:26px;border-radius:50% 50% 50% 0;background:${color};transform:rotate(-45deg);border:3px solid #ffffff;box-shadow:0 4px 10px rgba(0,0,0,0.35);display:grid;place-items:center;"><div style="width:8px;height:8px;border-radius:50%;background:#fff;transform:rotate(45deg);"></div></div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 26],
  });
}

export default function ZonesMapSection({
  zones = [],
  subTab = 'default',
  onChangeSubTab,
  onAddZone,
  onUpdateZone,
  onToggleZone,
  onUpdateZoneRadius,
  onDeleteZone,
}) {
  // Editor state (shared for Add Zone and Edit Zone)
  const [editingZoneId, setEditingZoneId] = useState(null);
  const [zoneName, setZoneName] = useState('');
  const [deliveryCharge, setDeliveryCharge] = useState('2.5');
  const [minOrder, setMinOrder] = useState('5');
  const [radiusKm, setRadiusKm] = useState(5);
  const [centerLat, setCenterLat] = useState(35.9122);
  const [centerLng, setCenterLng] = useState(14.5041);
  const [drawMode, setDrawMode] = useState('circle'); // 'circle' | 'polygon'
  const [pickEdgeMode, setPickEdgeMode] = useState(false);
  const [polygonPoints, setPolygonPoints] = useState([]);

  // Map search (free Nominatim geocoding)
  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const [pendingDeleteZone, setPendingDeleteZone] = useState(null);
  const [feedback, setFeedback] = useState('');

  // Overview map refs (All Zones tab)
  const overviewMapElRef = useRef(null);
  const overviewMapObjRef = useRef(null);

  // Interactive Zone Editor map refs (Add/Edit Zone tab)
  const editorMapElRef = useRef(null);
  const editorMapObjRef = useRef(null);
  const editorLayerGroupRef = useRef(null);

  // Latest state refs so Leaflet map click handler always sees fresh mode/coords
  const modeStateRef = useRef({ drawMode, pickEdgeMode, centerLat, centerLng });
  modeStateRef.current = { drawMode, pickEdgeMode, centerLat, centerLng };

  const flash = (msg) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3500);
  };

  const resetForm = () => {
    setEditingZoneId(null);
    setZoneName('');
    setDeliveryCharge('2.5');
    setMinOrder('5');
    setRadiusKm(5);
    setCenterLat(35.9122);
    setCenterLng(14.5041);
    setDrawMode('circle');
    setPickEdgeMode(false);
    setPolygonPoints([]);
  };

  const startEditZone = (z) => {
    setEditingZoneId(z.id);
    setZoneName(z.name || '');
    setDeliveryCharge(String(z.deliveryCharge ?? 2.5));
    setMinOrder(String(z.minOrder ?? 5));
    setRadiusKm(Number(z.radiusKm || 5));
    setCenterLat(Number(z.lat ?? 35.9122));
    setCenterLng(Number(z.lng ?? 14.5041));
    const hasPoly = Array.isArray(z.polygon) && z.polygon.length >= 3;
    setDrawMode(hasPoly ? 'polygon' : 'circle');
    setPolygonPoints(hasPoly ? z.polygon : []);
    setPickEdgeMode(false);
    onChangeSubTab?.('add');
  };

  // Free OpenStreetMap Nominatim Geocoder
  const handlePlaceSearch = async (e) => {
    if (e) e.preventDefault();
    const q = searchText.trim();
    if (!q) return;
    setSearching(true);
    setSearchResults([]);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(q)}`
      );
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setSearchResults(data);
          const first = data[0];
          const nextLat = Number(first.lat);
          const nextLng = Number(first.lon);
          if (Number.isFinite(nextLat) && Number.isFinite(nextLng)) {
            setCenterLat(nextLat);
            setCenterLng(nextLng);
            if (!zoneName.trim()) {
              setZoneName((first.display_name || '').split(',')[0].trim());
            }
            editorMapObjRef.current?.setView([nextLat, nextLng], 13, { animate: true });
          }
        }
      }
    } catch {
      // Offline fallback: check built-in presets
      const localMatch = QUICK_LOCATIONS.find((p) =>
        p.label.toLowerCase().includes(q.toLowerCase())
      );
      if (localMatch) {
        setCenterLat(localMatch.lat);
        setCenterLng(localMatch.lng);
        if (!zoneName.trim()) setZoneName(localMatch.label.split(',')[0]);
        editorMapObjRef.current?.setView([localMatch.lat, localMatch.lng], 13, { animate: true });
      }
    } finally {
      setSearching(false);
    }
  };

  // 1. ALL ZONES OVERVIEW MAP
  useEffect(() => {
    if (subTab !== 'default' || !overviewMapElRef.current) return undefined;

    const map = L.map(overviewMapElRef.current, {
      center: [35.908, 14.495],
      zoom: 12,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    overviewMapObjRef.current = map;

    const bounds = [];
    zones.forEach((z, idx) => {
      const color = z.isActive === false ? '#94a3b8' : ZONE_COLORS[idx % ZONE_COLORS.length];
      const lat = Number(z.lat ?? 35.9122);
      const lng = Number(z.lng ?? 14.5041);
      const rKm = Number(z.radiusKm || 5);

      if (Array.isArray(z.polygon) && z.polygon.length >= 3) {
        const poly = L.polygon(z.polygon, {
          color,
          fillColor: color,
          fillOpacity: z.isActive === false ? 0.1 : 0.24,
          weight: 2.5,
        }).addTo(map);
        poly.bindTooltip(
          `<b>${z.name}</b> • Boundary Area (~${rKm} km) • €${Number(z.deliveryCharge || 0).toFixed(2)}`,
          { sticky: true }
        );
        z.polygon.forEach((pt) => bounds.push(pt));
      } else {
        const circle = L.circle([lat, lng], {
          radius: rKm * 1000,
          color,
          fillColor: color,
          fillOpacity: z.isActive === false ? 0.1 : 0.22,
          weight: 2.5,
        }).addTo(map);
        circle.bindTooltip(
          `<b>${z.name}</b> • ${rKm} km radius • €${Number(z.deliveryCharge || 0).toFixed(2)}`,
          { sticky: true }
        );
        bounds.push([lat, lng]);
      }

      L.marker([lat, lng], { icon: makePinIcon(color) })
        .addTo(map)
        .bindPopup(
          `<b>${z.name}</b><br/>Radius: ${rKm} km<br/>Delivery Fee: €${Number(
            z.deliveryCharge || 0
          ).toFixed(2)}`
        );
    });

    if (bounds.length > 0) {
      try {
        map.fitBounds(bounds, { padding: [45, 45], maxZoom: 13 });
      } catch {
        // ignore invalid bounds
      }
    }

    setTimeout(() => map.invalidateSize(), 150);

    return () => {
      map.remove();
      overviewMapObjRef.current = null;
    };
  }, [subTab, zones]);

  // 2. INTERACTIVE ADD / EDIT ZONE MAP INITIALIZATION
  useEffect(() => {
    if (subTab !== 'add' || !editorMapElRef.current) return undefined;

    const map = L.map(editorMapElRef.current, {
      center: [centerLat, centerLng],
      zoom: 12,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    editorMapObjRef.current = map;
    editorLayerGroupRef.current = group;

    map.on('click', (evt) => {
      const clickLat = Number(evt.latlng.lat.toFixed(6));
      const clickLng = Number(evt.latlng.lng.toFixed(6));
      const state = modeStateRef.current;

      if (state.drawMode === 'polygon') {
        setPolygonPoints((prev) => {
          const next = [...prev, [clickLat, clickLng]];
          // Update approximate centroid & coverage radius cleanly
          const avgLat = next.reduce((s, p) => s + p[0], 0) / next.length;
          const avgLng = next.reduce((s, p) => s + p[1], 0) / next.length;
          setCenterLat(Number(avgLat.toFixed(6)));
          setCenterLng(Number(avgLng.toFixed(6)));
          if (next.length >= 2) {
            const maxDist = Math.max(
              0.5,
              ...next.map((p) => calculateDistanceKm(avgLat, avgLng, p[0], p[1]) || 1)
            );
            setRadiusKm(Number(maxDist.toFixed(1)));
          }
          return next;
        });
      } else if (state.pickEdgeMode) {
        const dist = calculateDistanceKm(
          state.centerLat,
          state.centerLng,
          clickLat,
          clickLng
        );
        if (dist !== null) {
          const clamped = Math.min(50, Math.max(0.5, Number(dist.toFixed(1))));
          setRadiusKm(clamped);
          setPickEdgeMode(false);
        }
      } else {
        setCenterLat(clickLat);
        setCenterLng(clickLng);
      }
    });

    setTimeout(() => map.invalidateSize(), 150);

    return () => {
      map.remove();
      editorMapObjRef.current = null;
      editorLayerGroupRef.current = null;
    };
    // Initialize map once when entering 'add' tab
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subTab]);

  // 3. SYNC CIRCLE / MARKER / POLYGON LAYERS LIVE ON EDITOR MAP
  useEffect(() => {
    const map = editorMapObjRef.current;
    const group = editorLayerGroupRef.current;
    if (!map || !group || subTab !== 'add') return;

    group.clearLayers();

    if (drawMode === 'polygon' && polygonPoints.length > 0) {
      if (polygonPoints.length >= 3) {
        L.polygon(polygonPoints, {
          color: '#0284c7',
          fillColor: '#38bdf8',
          fillOpacity: 0.28,
          weight: 3,
        }).addTo(group);
      } else if (polygonPoints.length === 2) {
        L.polyline(polygonPoints, { color: '#0284c7', weight: 3, dashArray: '6 4' }).addTo(group);
      }

      polygonPoints.forEach((pt, idx) => {
        L.circleMarker(pt, {
          radius: 6,
          color: '#ffffff',
          weight: 2,
          fillColor: idx === 0 ? '#16a34a' : '#0284c7',
          fillOpacity: 1,
        })
          .bindTooltip(`Point ${idx + 1}`)
          .addTo(group);
      });
    } else {
      // Circle radius surroundings layer
      const circle = L.circle([centerLat, centerLng], {
        radius: Math.max(0.5, Number(radiusKm || 5)) * 1000,
        color: '#0284c7',
        fillColor: '#38bdf8',
        fillOpacity: 0.24,
        weight: 2.5,
      }).addTo(group);

      circle.bindTooltip(
        `${zoneName.trim() || 'Delivery Zone'} • ${Number(radiusKm || 5)} km radius`,
        { sticky: true }
      );

      // Draggable Center Pin
      const marker = L.marker([centerLat, centerLng], {
        draggable: true,
        icon: makePinIcon('#0284c7'),
      }).addTo(group);

      marker.on('dragend', (ev) => {
        const pos = ev.target.getLatLng();
        setCenterLat(Number(pos.lat.toFixed(6)));
        setCenterLng(Number(pos.lng.toFixed(6)));
      });
    }
  }, [subTab, centerLat, centerLng, radiusKm, drawMode, polygonPoints, zoneName]);

  const handleSaveZoneSubmit = (e) => {
    e.preventDefault();
    if (!zoneName.trim()) {
      alert('Please enter a Zone / City Name.');
      return;
    }
    if (drawMode === 'polygon' && polygonPoints.length < 3) {
      alert('Please click at least 3 boundary points on the map, or switch to Circle Radius (KM) mode.');
      return;
    }

    const payload = {
      name: zoneName.trim(),
      deliveryCharge: Number(deliveryCharge || 2.5),
      minOrder: Number(minOrder || 5),
      radiusKm: Math.max(0.5, Number(radiusKm || 5)),
      lat: Number(centerLat),
      lng: Number(centerLng),
      polygon: drawMode === 'polygon' ? polygonPoints : undefined,
      isActive: true,
    };

    if (editingZoneId && onUpdateZone) {
      onUpdateZone(editingZoneId, payload);
      flash(`Updated zone "${payload.name}" (${payload.radiusKm} km radius on map)!`);
    } else if (onAddZone) {
      onAddZone({
        id: `z-${Date.now()}`,
        ...payload,
      });
      flash(`Added new zone "${payload.name}" (${payload.radiusKm} km radius on map)!`);
    }
    resetForm();
    onChangeSubTab?.('default');
  };

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 12,
        }}
      >
        <div>
          <h1 className="sb-page-heading" style={{ marginBottom: 4 }}>
            Delivery Zones & Interactive Map Radius
          </h1>
          <p className="section-subtitle">
            Draw or pick delivery surroundings directly on OpenStreetMap, set exact KM radius, and manage delivery fees.
          </p>
        </div>

        {subTab !== 'add' && (
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              resetForm();
              onChangeSubTab?.('add');
            }}
          >
            <PlusCircle size={16} /> Add Zone on Map
          </button>
        )}
      </div>

      <div className="subtab-bar" style={{ marginBottom: 14 }}>
        <button
          type="button"
          className={`nav-btn ${subTab === 'default' ? 'active' : ''}`}
          onClick={() => onChangeSubTab?.('default')}
        >
          All Zones ({zones.length})
        </button>
        <button
          type="button"
          className={`nav-btn ${subTab === 'add' ? 'active' : ''}`}
          onClick={() => {
            if (!editingZoneId) resetForm();
            onChangeSubTab?.('add');
          }}
        >
          {editingZoneId ? 'Edit Zone on Map' : 'Add Zone (Map Radius)'}
        </button>
      </div>

      {feedback && (
        <div
          style={{
            background: '#ecfdf5',
            border: '1px solid #86efac',
            color: '#166534',
            padding: '10px 14px',
            borderRadius: 12,
            fontWeight: 700,
            fontSize: 13,
            marginBottom: 14,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <CheckCircle2 size={16} /> {feedback}
        </div>
      )}

      {/* ======================================================
          TAB 1: ALL ZONES + MASTER INTERACTIVE COVERAGE MAP
         ====================================================== */}
      {subTab === 'default' && (
        <div style={{ display: 'grid', gap: 16 }}>
          <div className="panel-card" style={{ padding: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Compass size={17} color="#0284c7" /> Active Delivery Surroundings Map (OpenStreetMap)
              </h3>
              <span style={{ fontSize: 12, color: '#64748b' }}>
                Hover over any circle/area to inspect zone radius & fee
              </span>
            </div>
            <div
              ref={overviewMapElRef}
              style={{
                width: '100%',
                height: 360,
                borderRadius: 14,
                overflow: 'hidden',
                border: '1px solid #cbd5e1',
                zIndex: 1,
              }}
            />
          </div>

          <div className="panel-card">
            <h3 style={{ marginBottom: 12 }}>Configured Delivery Zones ({zones.length})</h3>
            {zones.map((z, idx) => {
              const color = ZONE_COLORS[idx % ZONE_COLORS.length];
              const hasPoly = Array.isArray(z.polygon) && z.polygon.length >= 3;
              return (
                <div
                  key={z.id}
                  className="banner-list-item"
                  style={{ flexWrap: 'wrap', gap: 12 }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        background: z.isActive ? color : '#94a3b8',
                        flexShrink: 0,
                      }}
                    />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <b>{z.name}</b>
                        <span className={`status-badge ${z.isActive ? 'open' : 'soon'}`}>
                          {hasPoly ? `Map Polygon (${z.polygon.length} pts)` : `Circle ${z.radiusKm ?? 5} km`}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                        Delivery Charge: <b>€{Number(z.deliveryCharge).toFixed(2)}</b> • Coverage Radius:{' '}
                        <b>{z.radiusKm ?? 5} km</b> • Center:{' '}
                        {Number(z.lat ?? 35.9122).toFixed(4)}, {Number(z.lng ?? 14.5041).toFixed(4)}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <label style={{ fontSize: 12, fontWeight: 700 }}>
                      KM:
                      <input
                        type="number"
                        min="0.5"
                        max="50"
                        step="0.5"
                        className="form-input"
                        style={{
                          width: 72,
                          padding: '5px 8px',
                          fontSize: 13,
                          marginLeft: 6,
                          display: 'inline-block',
                        }}
                        value={z.radiusKm ?? 5}
                        onChange={(e) => onUpdateZoneRadius(z.id, Number(e.target.value || 1))}
                      />
                    </label>

                    <button
                      type="button"
                      className="nav-btn active"
                      style={{ padding: '6px 10px', fontSize: 12 }}
                      onClick={() => startEditZone(z)}
                    >
                      <Edit2 size={13} /> Edit on Map
                    </button>

                    <button
                      type="button"
                      className="nav-btn"
                      style={{ padding: '6px 10px', fontSize: 12 }}
                      onClick={() => onToggleZone(z.id)}
                    >
                      {z.isActive ? 'Active' : 'Disabled'}
                    </button>

                    {onDeleteZone && (
                      <button
                        type="button"
                        className="danger-btn"
                        style={{ padding: '6px 10px', fontSize: 12 }}
                        onClick={() => setPendingDeleteZone(z)}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ======================================================
          TAB 2: ADD / EDIT ZONE WITH INTERACTIVE MAP RADIUS SELECTOR
         ====================================================== */}
      {subTab === 'add' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
            gap: 16,
            alignItems: 'start',
          }}
        >
          {/* Left Controls Card */}
          <div className="panel-card">
            <h3 style={{ marginBottom: 10 }}>
              {editingZoneId ? `Edit Zone on Map: ${zoneName}` : 'Add New Delivery Zone on Map'}
            </h3>

            {/* Free Place Search (OpenStreetMap Nominatim) */}
            <form onSubmit={handlePlaceSearch} style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
              <input
                type="text"
                className="form-input"
                placeholder="Search city/area on map (e.g. Mellieha, Sliema, Kochi)..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
              <button type="submit" className="nav-btn active" disabled={searching}>
                <Search size={14} /> {searching ? '...' : 'Find'}
              </button>
            </form>

            {searchResults.length > 0 && (
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #cbd5e1',
                  borderRadius: 10,
                  padding: 6,
                  marginBottom: 10,
                  display: 'grid',
                  gap: 4,
                }}
              >
                {searchResults.map((r) => (
                  <button
                    key={r.place_id}
                    type="button"
                    className="nav-btn"
                    style={{ textAlign: 'left', fontSize: 11.5, padding: '5px 8px' }}
                    onClick={() => {
                      const la = Number(r.lat);
                      const lo = Number(r.lon);
                      setCenterLat(la);
                      setCenterLng(lo);
                      if (!zoneName.trim()) {
                        setZoneName((r.display_name || '').split(',')[0].trim());
                      }
                      editorMapObjRef.current?.setView([la, lo], 13, { animate: true });
                      setSearchResults([]);
                    }}
                  >
                    <MapPin size={12} /> {r.display_name}
                  </button>
                ))}
              </div>
            )}

            {/* Quick Location Presets */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
              {QUICK_LOCATIONS.map((loc) => (
                <button
                  key={loc.label}
                  type="button"
                  className="nav-btn"
                  style={{ fontSize: 11, padding: '3px 8px' }}
                  onClick={() => {
                    setCenterLat(loc.lat);
                    setCenterLng(loc.lng);
                    if (!zoneName.trim()) setZoneName(loc.label.split(',')[0]);
                    editorMapObjRef.current?.setView([loc.lat, loc.lng], 13, { animate: true });
                  }}
                >
                  📍 {loc.label.split(',')[0]}
                </button>
              ))}
            </div>

            <form onSubmit={handleSaveZoneSubmit} style={{ display: 'grid', gap: 12 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Zone / City Name *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Mellieha Surroundings"
                  value={zoneName}
                  onChange={(e) => setZoneName(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Delivery Charge (€)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    className="form-input"
                    value={deliveryCharge}
                    onChange={(e) => setDeliveryCharge(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Min Order (€)</label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    className="form-input"
                    value={minOrder}
                    onChange={(e) => setMinOrder(e.target.value)}
                  />
                </div>
              </div>

              {/* Draw Mode Switcher: Circle Radius (KM) vs Polygon Boundary */}
              <div className="otp-demo-box" style={{ marginBottom: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 8 }}>
                  Map Surroundings Selection Mode
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                  <button
                    type="button"
                    className={`nav-btn ${drawMode === 'circle' ? 'active' : ''}`}
                    style={{ fontSize: 12, padding: '6px 10px' }}
                    onClick={() => {
                      setDrawMode('circle');
                      setPickEdgeMode(false);
                    }}
                  >
                    <CircleDot size={14} /> Circle Radius (KM)
                  </button>
                  <button
                    type="button"
                    className={`nav-btn ${drawMode === 'polygon' ? 'active' : ''}`}
                    style={{ fontSize: 12, padding: '6px 10px' }}
                    onClick={() => {
                      setDrawMode('polygon');
                      setPickEdgeMode(false);
                    }}
                  >
                    <Hexagon size={14} /> Draw Area Boundary
                  </button>
                </div>

                {drawMode === 'circle' ? (
                  <div style={{ display: 'grid', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label className="form-label" style={{ margin: 0 }}>
                        Zone Radius (km): <b style={{ color: '#0284c7' }}>{radiusKm} km</b>
                      </label>
                      <button
                        type="button"
                        className={`nav-btn ${pickEdgeMode ? 'active' : ''}`}
                        style={{ padding: '4px 9px', fontSize: 11 }}
                        onClick={() => setPickEdgeMode((p) => !p)}
                      >
                        <Ruler size={12} />{' '}
                        {pickEdgeMode ? 'Click Outer Edge on Map...' : 'Measure Radius on Map'}
                      </button>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 84px', gap: 10, alignItems: 'center' }}>
                      <input
                        type="range"
                        min="0.5"
                        max="35"
                        step="0.5"
                        value={radiusKm}
                        onChange={(e) => setRadiusKm(Number(e.target.value))}
                      />
                      <input
                        type="number"
                        min="0.5"
                        max="50"
                        step="0.5"
                        className="form-input"
                        style={{ padding: '6px 8px', fontSize: 13, fontWeight: 700 }}
                        value={radiusKm}
                        onChange={(e) => setRadiusKm(Number(e.target.value || 1))}
                        required
                      />
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gap: 8 }}>
                    <div style={{ fontSize: 12, color: '#0369a1' }}>
                      Click multiple points on the map to draw the exact boundary ({polygonPoints.length} point{polygonPoints.length === 1 ? '' : 's'} placed). Approx coverage: <b>{radiusKm} km</b>.
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="nav-btn"
                        style={{ fontSize: 11, padding: '4px 9px' }}
                        onClick={() => setPolygonPoints((prev) => prev.slice(0, -1))}
                        disabled={polygonPoints.length === 0}
                      >
                        Undo Point
                      </button>
                      <button
                        type="button"
                        className="nav-btn"
                        style={{ fontSize: 11, padding: '4px 9px' }}
                        onClick={() => setPolygonPoints([])}
                        disabled={polygonPoints.length === 0}
                      >
                        <RotateCcw size={12} /> Clear Points
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="form-label">Center Latitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    className="form-input"
                    value={centerLat}
                    onChange={(e) => setCenterLat(Number(e.target.value || 0))}
                  />
                </div>
                <div>
                  <label className="form-label">Center Longitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    className="form-input"
                    value={centerLng}
                    onChange={(e) => setCenterLng(Number(e.target.value || 0))}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button type="submit" className="btn-primary">
                  <PlusCircle size={16} />{' '}
                  {editingZoneId ? 'Save Updated Zone' : `Save Zone (${radiusKm} km)`}
                </button>
                {editingZoneId && (
                  <button
                    type="button"
                    className="nav-btn"
                    onClick={() => {
                      resetForm();
                      onChangeSubTab?.('default');
                    }}
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Right Live Interactive Map Card */}
          <div className="panel-card" style={{ padding: 14 }}>
            <div
              style={{
                background: pickEdgeMode ? '#fef3c7' : '#f0f9ff',
                border: `1px solid ${pickEdgeMode ? '#f59e0b' : '#bae6fd'}`,
                color: pickEdgeMode ? '#92400e' : '#0369a1',
                padding: '8px 12px',
                borderRadius: 10,
                fontSize: 12,
                fontWeight: 700,
                marginBottom: 10,
              }}
            >
              {drawMode === 'polygon'
                ? 'Polygon Mode: Click points around the map surroundings to draw your custom boundary.'
                : pickEdgeMode
                ? 'Radius Measure Active: Click an outer point on the map to set the exact KM radius from the pin!'
                : `Radius Mode: Click map or drag the blue pin to move center • Highlighted circle shows ${radiusKm} km delivery surroundings.`}
            </div>

            <div
              ref={editorMapElRef}
              style={{
                width: '100%',
                height: 450,
                borderRadius: 14,
                overflow: 'hidden',
                border: '1px solid #cbd5e1',
                zIndex: 1,
              }}
            />
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {pendingDeleteZone && (
        <div className="modal-backdrop" onClick={() => setPendingDeleteZone(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginBottom: 8 }}>Delete Zone?</h3>
            <p className="section-subtitle" style={{ marginBottom: 16 }}>
              Remove delivery zone <b>{pendingDeleteZone.name}</b> ({pendingDeleteZone.radiusKm} km)?
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="nav-btn"
                onClick={() => setPendingDeleteZone(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="danger-btn"
                onClick={() => {
                  onDeleteZone?.(pendingDeleteZone.id);
                  setPendingDeleteZone(null);
                  flash('Zone removed.');
                }}
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
