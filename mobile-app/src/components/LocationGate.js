import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { CheckCircle2, Globe, MapPin, Navigation, Search, X } from 'lucide-react-native';
import { findMatchingZoneForLocation } from '../utils/geo';

const QUICK_SPOTS = [
  { label: 'Sliema, Malta', zone: 'Sliema', lat: 35.9122, lng: 14.5041 },
  { label: 'Valletta, Malta', zone: 'Valletta', lat: 35.8989, lng: 14.5146 },
  { label: 'Msida, Malta', zone: 'Msida', lat: 35.8978, lng: 14.4894 },
  { label: "St. Julian's, Malta", zone: "St. Julian's", lat: 35.9181, lng: 14.4901 },
];

export default function LocationGate({
  zones = [],
  savedLocation = null,
  onLocationSaved,
  onCancel,
  isModal = false,
}) {
  const activeZones = useMemo(() => zones.filter((z) => z.isActive !== false), [zones]);
  const [pinLat, setPinLat] = useState(Number(savedLocation?.lat ?? activeZones[0]?.lat ?? 35.9122));
  const [pinLng, setPinLng] = useState(Number(savedLocation?.lng ?? activeZones[0]?.lng ?? 14.5041));
  const [addressLabel, setAddressLabel] = useState(savedLocation?.label || 'Sliema, Malta');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const matchedZone = useMemo(
    () => findMatchingZoneForLocation(activeZones, addressLabel, { lat: pinLat, lng: pinLng }),
    [activeZones, addressLabel, pinLat, pinLng]
  );

  const detectGps = async () => {
    setDetecting(true);
    setErrorMsg('');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErrorMsg('Location permission denied. Pick a Malta area below.');
        setDetecting(false);
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const la = Number(pos.coords.latitude.toFixed(6));
      const lo = Number(pos.coords.longitude.toFixed(6));
      setPinLat(la);
      setPinLng(lo);

      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${la}&lon=${lo}`,
          { headers: { 'User-Agent': 'zu-online-mobile/1.0' } }
        );
        if (res.ok) {
          const data = await res.json();
          const addr = data.address || {};
          const parts = [addr.suburb || addr.town || addr.city || addr.village, addr.country].filter(Boolean);
          if (parts.length) {
            setAddressLabel(parts.join(', '));
            setDetecting(false);
            return;
          }
        }
      } catch {
        // fallback to zone match
      }
      const hit = findMatchingZoneForLocation(activeZones, '', { lat: la, lng: lo });
      setAddressLabel(hit ? `${hit.name}, Malta` : `${la.toFixed(4)}, ${lo.toFixed(4)}`);
    } catch {
      setErrorMsg('Could not detect GPS. Please select a zone or search below.');
    } finally {
      setDetecting(false);
    }
  };

  const handleSearch = async () => {
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    setErrorMsg('');
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=mt&q=${encodeURIComponent(q)}`,
        { headers: { 'User-Agent': 'zu-online-mobile/1.0' } }
      );
      if (res.ok) {
        const data = await res.json();
        setSearchResults(Array.isArray(data) ? data : []);
      }
    } catch {
      setErrorMsg('Search failed. Please pick from quick spots or zones below.');
    } finally {
      setSearching(false);
    }
  };

  const confirmLocation = () => {
    onLocationSaved({
      label: addressLabel,
      zone: matchedZone?.name || addressLabel.split(',')[0].trim(),
      lat: pinLat,
      lng: pinLng,
    });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={styles.iconBadge}>
            <MapPin size={22} color="#0284c7" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Set Your Delivery Location</Text>
            <Text style={styles.sub}>Find nearby restaurants & accurate delivery fees</Text>
          </View>
          {isModal && onCancel && (
            <TouchableOpacity onPress={onCancel} style={styles.closeBtn}>
              <X size={20} color="#475569" />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity style={styles.gpsBtn} onPress={detectGps} disabled={detecting}>
          {detecting ? <ActivityIndicator color="#fff" size="small" /> : <Navigation size={16} color="#fff" />}
          <Text style={styles.gpsBtnText}>{detecting ? 'Detecting GPS...' : 'Use Current GPS Location'}</Text>
        </TouchableOpacity>

        {!!errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}

        <View style={styles.searchRow}>
          <Search size={16} color="#64748b" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search street or town in Malta..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
          />
          <TouchableOpacity style={styles.searchGoBtn} onPress={handleSearch}>
            <Text style={styles.searchGoText}>{searching ? '...' : 'Find'}</Text>
          </TouchableOpacity>
        </View>

        {searchResults.map((place) => (
          <TouchableOpacity
            key={String(place.place_id)}
            style={styles.resultRow}
            onPress={() => {
              setPinLat(Number(place.lat));
              setPinLng(Number(place.lon));
              setAddressLabel(place.display_name.split(',').slice(0, 2).join(', '));
              setSearchResults([]);
            }}
          >
            <Globe size={15} color="#0284c7" />
            <Text style={styles.resultText} numberOfLines={2}>
              {place.display_name}
            </Text>
          </TouchableOpacity>
        ))}

        <Text style={styles.sectionLabel}>Quick Malta Spots</Text>
        <View style={styles.chipsWrap}>
          {QUICK_SPOTS.map((spot) => (
            <TouchableOpacity
              key={spot.label}
              style={[styles.chip, addressLabel === spot.label && styles.chipActive]}
              onPress={() => {
                setPinLat(spot.lat);
                setPinLng(spot.lng);
                setAddressLabel(spot.label);
              }}
            >
              <Text style={[styles.chipText, addressLabel === spot.label && styles.chipTextActive]}>
                {spot.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.sectionLabel}>Serviceable Delivery Zones</Text>
        {activeZones.map((z) => {
          const isSelected = matchedZone?.id === z.id;
          return (
            <TouchableOpacity
              key={z.id}
              style={[styles.zoneRow, isSelected && styles.zoneRowActive]}
              onPress={() => {
                setPinLat(Number(z.lat ?? 35.9122));
                setPinLng(Number(z.lng ?? 14.5041));
                setAddressLabel(`${z.name}, Malta`);
              }}
            >
              <View>
                <Text style={styles.zoneName}>{z.name}</Text>
                <Text style={styles.zoneSub}>Delivery Fee: €{Number(z.deliveryCharge ?? 2.5).toFixed(2)}</Text>
              </View>
              {isSelected && <CheckCircle2 size={18} color="#0284c7" />}
            </TouchableOpacity>
          );
        })}

        <View style={styles.selectedBox}>
          <Text style={styles.selectedLabel}>Selected Address</Text>
          <Text style={styles.selectedVal}>{addressLabel}</Text>
          <Text style={styles.selectedZone}>
            {matchedZone
              ? `✓ Covered by ${matchedZone.name} Zone (€${Number(matchedZone.deliveryCharge ?? 2.5).toFixed(2)} delivery)`
              : 'Standard Malta Delivery Area'}
          </Text>
        </View>

        <TouchableOpacity style={styles.confirmBtn} onPress={confirmLocation}>
          <Text style={styles.confirmBtnText}>Confirm Delivery Location →</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8fafc' },
  container: { padding: 18, paddingBottom: 36 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#e0f2fe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 19, fontWeight: '900', color: '#0f172a' },
  sub: { fontSize: 12, color: '#64748b', marginTop: 2 },
  closeBtn: { padding: 6 },
  gpsBtn: {
    backgroundColor: '#0284c7',
    borderRadius: 13,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 12,
  },
  gpsBtnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  errorText: { color: '#dc2626', fontSize: 12, fontWeight: '700', marginBottom: 10 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingLeft: 12,
    paddingRight: 6,
    marginBottom: 12,
  },
  searchInput: { flex: 1, paddingVertical: 10, paddingHorizontal: 8, fontSize: 14 },
  searchGoBtn: { backgroundColor: '#e0f2fe', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 },
  searchGoText: { color: '#0284c7', fontWeight: '800', fontSize: 12 },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 10,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  resultText: { flex: 1, fontSize: 12, color: '#334155' },
  sectionLabel: { fontSize: 13, fontWeight: '800', color: '#334155', marginTop: 8, marginBottom: 8 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  chipActive: { backgroundColor: '#0284c7', borderColor: '#0284c7' },
  chipText: { fontSize: 12, fontWeight: '700', color: '#334155' },
  chipTextActive: { color: '#fff' },
  zoneRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  zoneRowActive: { borderColor: '#0284c7', backgroundColor: '#f0f9ff' },
  zoneName: { fontWeight: '800', color: '#0f172a', fontSize: 14 },
  zoneSub: { fontSize: 12, color: '#64748b', marginTop: 2 },
  selectedBox: {
    backgroundColor: '#e0f2fe',
    borderRadius: 14,
    padding: 14,
    marginTop: 10,
    marginBottom: 14,
  },
  selectedLabel: { fontSize: 11, fontWeight: '800', color: '#0369a1', textTransform: 'uppercase' },
  selectedVal: { fontSize: 16, fontWeight: '900', color: '#0f172a', marginTop: 2 },
  selectedZone: { fontSize: 12, color: '#0284c7', fontWeight: '700', marginTop: 4 },
  confirmBtn: {
    backgroundColor: '#0284c7',
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  confirmBtnText: { color: '#fff', fontWeight: '900', fontSize: 15 },
});
