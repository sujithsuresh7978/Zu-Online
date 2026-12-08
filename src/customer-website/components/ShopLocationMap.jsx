import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { calculateDistanceKm } from '../../shared/services/geo';
import { makePinIcon } from '../../shared/services/mapUtils';

export default function ShopLocationMap({
  shop,
  zones = [],
  savedLocation = null,
  height = 175,
}) {
  const elRef = useRef(null);

  const shopLat = Number(shop?.lat || 35.9122);
  const shopLng = Number(shop?.lng || 14.5041);
  const matchingZone = zones.find(
    (z) =>
      z.isActive !== false &&
      (z.name || '').toLowerCase() === (shop?.zone || '').toLowerCase()
  );

  const custLat = savedLocation?.lat ? Number(savedLocation.lat) : null;
  const custLng = savedLocation?.lng ? Number(savedLocation.lng) : null;
  const liveDist =
    custLat !== null && custLng !== null
      ? calculateDistanceKm(shopLat, shopLng, custLat, custLng)
      : null;

  useEffect(() => {
    if (!elRef.current || !shop) return undefined;

    const map = L.map(elRef.current, {
      center: [shopLat, shopLng],
      zoom: 13,
      zoomControl: false,
      attributionControl: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
    }).addTo(map);

    if (matchingZone) {
      const zLat = Number(matchingZone.lat ?? shopLat);
      const zLng = Number(matchingZone.lng ?? shopLng);
      L.circle([zLat, zLng], {
        radius: Math.max(0.5, Number(matchingZone.radiusKm || 5)) * 1000,
        color: '#0284c7',
        fillColor: '#38bdf8',
        fillOpacity: 0.16,
        weight: 1.5,
      }).addTo(map);
    }

    L.marker([shopLat, shopLng], { icon: makePinIcon('#0284c7', 24) })
      .bindTooltip(shop.name)
      .addTo(map);

    if (custLat !== null && custLng !== null) {
      L.marker([custLat, custLng], { icon: makePinIcon('#16a34a', 22) })
        .bindTooltip('Your Location')
        .addTo(map);
      try {
        map.fitBounds(
          [
            [shopLat, shopLng],
            [custLat, custLng],
          ],
          { padding: [26, 26], maxZoom: 14 }
        );
      } catch {
        // ignore bounds error
      }
    }

    setTimeout(() => map.invalidateSize(), 150);

    return () => map.remove();
  }, [shop, shopLat, shopLng, matchingZone, custLat, custLng]);

  return (
    <div>
      <div
        ref={elRef}
        style={{
          width: '100%',
          height,
          borderRadius: 12,
          overflow: 'hidden',
          border: '1px solid #cbd5e1',
          zIndex: 1,
        }}
      />
      <div style={{ fontSize: 11, color: '#64748b', marginTop: 5, fontWeight: 600 }}>
        📍 {shop?.zone || 'Malta'} •{' '}
        {liveDist !== null ? `${liveDist} km from your pin` : `${shop?.distanceKm || 1.2} km`}
        {matchingZone ? ` • ${matchingZone.radiusKm || 5} km zone` : ''}
      </div>
    </div>
  );
}
