// Geographic distance & delivery-zone boundary helpers (Haversine + Polygon check)

export function calculateDistanceKm(lat1, lng1, lat2, lng2) {
  const aLat = Number(lat1);
  const aLng = Number(lng1);
  const bLat = Number(lat2);
  const bLng = Number(lng2);
  if (
    !Number.isFinite(aLat) ||
    !Number.isFinite(aLng) ||
    !Number.isFinite(bLat) ||
    !Number.isFinite(bLng)
  ) {
    return null;
  }
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const a =
    sinDLat * sinDLat +
    Math.cos((aLat * Math.PI) / 180) *
      Math.cos((bLat * Math.PI) / 180) *
      sinDLng *
      sinDLng;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

export function isPointInPolygon(lat, lng, polygon = []) {
  if (!Array.isArray(polygon) || polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = Number(polygon[i][0]);
    const yi = Number(polygon[i][1]);
    const xj = Number(polygon[j][0]);
    const yj = Number(polygon[j][1]);

    const intersect =
      yi > lng !== yj > lng &&
      lat < ((xj - xi) * (lng - yi)) / (yj - yi || 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function isPointInsideZone(lat, lng, zone) {
  if (!zone || !zone.isActive) return false;
  if (Array.isArray(zone.polygon) && zone.polygon.length >= 3) {
    return isPointInPolygon(Number(lat), Number(lng), zone.polygon);
  }
  if (zone.lat !== undefined && zone.lng !== undefined) {
    const dist = calculateDistanceKm(lat, lng, zone.lat, zone.lng);
    if (dist !== null) {
      return dist <= Number(zone.radiusKm || 5);
    }
  }
  return false;
}

export function findMatchingZoneForLocation(zones = [], locationLabel = '', coords = null) {
  const activeZones = zones.filter((z) => z.isActive !== false);
  const lower = String(locationLabel || '').toLowerCase();

  if (coords && Number.isFinite(Number(coords.lat)) && Number.isFinite(Number(coords.lng))) {
    const cLat = Number(coords.lat);
    const cLng = Number(coords.lng);
    const matching = activeZones.filter((z) => isPointInsideZone(cLat, cLng, z));
    if (matching.length > 0) {
      if (lower) {
        const labelMatch = matching.find((z) =>
          lower.includes(String(z.name || '').toLowerCase())
        );
        if (labelMatch) return labelMatch;
      }
      // Tie-break overlapping nearby zones by nearest zone center
      return [...matching].sort((a, b) => {
        const da = calculateDistanceKm(cLat, cLng, a.lat ?? 0, a.lng ?? 0) ?? 9999;
        const db = calculateDistanceKm(cLat, cLng, b.lat ?? 0, b.lng ?? 0) ?? 9999;
        return da - db;
      })[0];
    }
  }
  if (!lower) return null;
  return activeZones.find((z) => lower.includes(String(z.name || '').toLowerCase())) || null;
}
