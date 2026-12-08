import L from 'leaflet';

export function makePinIcon(color = '#0284c7', size = 26) {
  const inner = Math.max(6, Math.round(size * 0.3));
  return L.divIcon({
    className: 'zu-map-pin-icon',
    html: `<div style="width:${size}px;height:${size}px;border-radius:50% 50% 50% 0;background:${color};transform:rotate(-45deg);border:3px solid #ffffff;box-shadow:0 4px 10px rgba(0,0,0,0.35);display:grid;place-items:center;"><div style="width:${inner}px;height:${inner}px;border-radius:50%;background:#fff;transform:rotate(45deg);"></div></div>`,
    iconSize: [size, size],
    iconAnchor: [Math.round(size / 2), size],
  });
}

export async function searchOsmPlaces(query) {
  const q = String(query || '').trim();
  if (!q) return [];
  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(q)}`
  );
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

export async function reverseGeocodeOsm(lat, lng) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`
    );
    if (!res.ok) return '';
    const data = await res.json();
    const addr = data.address || {};
    const road = addr.road || addr.pedestrian || addr.suburb || addr.neighbourhood;
    const area = addr.town || addr.city || addr.village || addr.county || addr.state;
    const country = addr.country;
    if (road && area) return `${road}, ${area}`;
    if (area && country) return `${area}, ${country}`;
    if (data.display_name) return data.display_name.split(',').slice(0, 2).join(', ');
  } catch {
    // offline or blocked fallback
  }
  return '';
}
