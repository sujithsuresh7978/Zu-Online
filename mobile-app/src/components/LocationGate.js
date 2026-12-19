import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Image,
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  Clock,
  Crosshair,
  Home,
  LocateOff,
  MapPin,
  Plus,
  Search,
  X,
} from 'lucide-react-native';
import { findMatchingZoneForLocation } from '../utils/geo';
import { useApp } from '../context/AppContext';
import { haptic } from '../utils/haptics';

const { width: SCREEN_W } = Dimensions.get('window');
const TILE_SIZE = 256;
const MAP_ZOOM = 15;
const RECENT_LOC_KEY = 'zu_mobile_recent_locations';

const DEFAULT_SAVED_SPOTS = [
  {
    id: 'spot-sliema',
    title: 'Home',
    label: 'Sliema, Malta',
    fullAddress: 'Triq ix-Xatt, Sliema SLM 1020, Malta',
    lat: 35.9122,
    lng: 14.5041,
  },
  {
    id: 'spot-valletta',
    title: 'Home',
    label: 'Valletta, Malta',
    fullAddress: 'Republic Street, Valletta VLT 1112, Malta',
    lat: 35.8989,
    lng: 14.5146,
  },
  {
    id: 'spot-msida',
    title: 'Home',
    label: 'Msida, Malta',
    fullAddress: 'Marina Street, Msida MSD 1200, Malta',
    lat: 35.8978,
    lng: 14.4894,
  },
];

function parseCoord(val, fallback) {
  if (val === '' || val === null || val === undefined) return fallback;
  const n = Number(val);
  return Number.isFinite(n) && Math.abs(n) <= 180 ? n : fallback;
}

function latLngToWorldPx(lat, lng, zoom) {
  const safeLat = parseCoord(lat, 35.9122);
  const safeLng = parseCoord(lng, 14.5041);
  const siny = Math.min(Math.max(Math.sin((safeLat * Math.PI) / 180), -0.9999), 0.9999);
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const x = ((safeLng + 180) / 360) * scale;
  const y = (0.5 - Math.log((1 + siny) / (1 - siny)) / (4 * Math.PI)) * scale;
  return { x, y };
}

function worldPxToLatLng(px, py, zoom) {
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const lng = (px / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * py) / scale;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return { lat, lng };
}

async function freeSearchPlaces(query) {
  const q = query.trim();
  if (!q) return [];
  // 1. Free OpenStreetMap Nominatim
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&q=${encodeURIComponent(
        q
      )}`,
      { headers: { 'User-Agent': 'zu-online-mobile/2.15' } }
    );
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        return data.map((p, idx) => ({
          id: String(p.place_id || idx),
          title: p.name || String(p.display_name || '').split(',')[0] || q,
          fullAddress: p.display_name || '',
          lat: Number(p.lat),
          lng: Number(p.lon),
        }));
      }
    }
  } catch {
    // Fallback to Photon
  }

  // 2. Free Photon Komoot OSM fallback
  try {
    const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=6`);
    if (res.ok) {
      const json = await res.json();
      const feats = Array.isArray(json?.features) ? json.features : [];
      return feats.map((f, idx) => {
        const props = f.properties || {};
        const coords = f.geometry?.coordinates || [14.5041, 35.9122];
        const parts = [props.name, props.street, props.city || props.town, props.country].filter(Boolean);
        return {
          id: String(props.osm_id || idx),
          title: props.name || props.street || parts[0] || q,
          fullAddress: parts.join(', '),
          lat: Number(coords[1]),
          lng: Number(coords[0]),
        };
      });
    }
  } catch {
    // ignore network errors
  }
  return [];
}

async function freeReverseGeocode(lat, lng) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&lat=${lat}&lon=${lng}`,
      { headers: { 'User-Agent': 'zu-online-mobile/2.15' } }
    );
    if (res.ok) {
      const data = await res.json();
      const addr = data.address || {};
      const shortTitle =
        addr.house_number ||
        addr.building ||
        addr.road ||
        addr.suburb ||
        addr.town ||
        addr.city ||
        'Selected Pin';
      const fullAddress =
        data.display_name ||
        [addr.house_number, addr.road, addr.suburb || addr.town || addr.city, addr.country, addr.postcode]
          .filter(Boolean)
          .join(', ');
      return { shortTitle, fullAddress };
    }
  } catch {
    // ignore reverse errors
  }
  return null;
}

export default function LocationGate({
  zones = [],
  savedLocation = null,
  onLocationSaved,
  onCancel,
  isModal = false,
}) {
  const { user, setUser, isDark } = useApp();
  const activeZones = useMemo(() => zones.filter((z) => z.isActive !== false), [zones]);

  const [mode, setMode] = useState('list'); // 'list' | 'map'
  const [permGranted, setPermGranted] = useState(true);
  const [detecting, setDetecting] = useState(false);

  const [pinLat, setPinLat] = useState(() =>
    parseCoord(savedLocation?.lat, parseCoord(activeZones[0]?.lat, 35.9122))
  );
  const [pinLng, setPinLng] = useState(() =>
    parseCoord(savedLocation?.lng, parseCoord(activeZones[0]?.lng, 14.5041))
  );
  const [shortTitle, setShortTitle] = useState(savedLocation?.shortTitle || savedLocation?.zone || 'Sliema');
  const [addressLabel, setAddressLabel] = useState(savedLocation?.label || 'Sliema, Malta');

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const panStartCoord = useRef({ lat: pinLat, lng: pinLng });
  const autoPromptedRef = useRef(false);

  const matchedZone = useMemo(
    () => findMatchingZoneForLocation(activeZones, addressLabel, { lat: pinLat, lng: pinLng }),
    [activeZones, addressLabel, pinLat, pinLng]
  );

  // Saved addresses from user profile + fallback defaults
  const savedAddresses = useMemo(() => {
    const userAddrs = Array.isArray(user?.savedAddresses) ? user.savedAddresses : [];
    if (userAddrs.length > 0) return userAddrs;
    return DEFAULT_SAVED_SPOTS;
  }, [user?.savedAddresses]);

  useEffect(() => {
    panStartCoord.current = { lat: pinLat, lng: pinLng };
  }, [pinLat, pinLng]);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(RECENT_LOC_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setRecentSearches(parsed);
        }
      } catch {
        // ignore
      }

      try {
        const perm = await Location.getForegroundPermissionsAsync();
        const granted = perm.status === 'granted';
        setPermGranted(granted);
        if (!granted && !autoPromptedRef.current && !isModal) {
          autoPromptedRef.current = true;
          const req = await Location.requestForegroundPermissionsAsync();
          setPermGranted(req.status === 'granted');
        }
      } catch {
        setPermGranted(false);
      }
    })();
  }, [isModal]);

  const updatePinAndReverse = async (la, lo, presetTitle = '', presetFull = '') => {
    const cleanLat = Number(la.toFixed(6));
    const cleanLng = Number(lo.toFixed(6));
    setPinLat(cleanLat);
    setPinLng(cleanLng);

    if (presetFull) {
      setShortTitle(presetTitle || presetFull.split(',')[0]);
      setAddressLabel(presetFull);
      return;
    }

    const rev = await freeReverseGeocode(cleanLat, cleanLng);
    if (rev) {
      setShortTitle(rev.shortTitle);
      setAddressLabel(rev.fullAddress);
    } else {
      const hit = findMatchingZoneForLocation(activeZones, '', { lat: cleanLat, lng: cleanLng });
      setShortTitle(hit?.name || 'Pinned Spot');
      setAddressLabel(hit ? `${hit.name}, Malta` : `${cleanLat.toFixed(4)}, ${cleanLng.toFixed(4)}`);
    }
  };

  const requestAndDetectGps = async (openMap = true) => {
    haptic.light();
    setDetecting(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      const ok = status === 'granted';
      setPermGranted(ok);
      if (!ok) {
        setDetecting(false);
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      if (openMap) setMode('map');
      await updatePinAndReverse(pos.coords.latitude, pos.coords.longitude);
    } catch {
      // keep existing coordinates
    } finally {
      setDetecting(false);
    }
  };

  const handleSearch = async () => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    const hits = await freeSearchPlaces(q);
    setSearchResults(hits);
    setSearching(false);
  };

  const saveRecentAndApply = async (locObj) => {
    haptic.medium();
    const entry = {
      id: `rec-${Date.now()}`,
      title: locObj.shortTitle || locObj.label.split(',')[0].trim(),
      label: locObj.label,
      lat: locObj.lat,
      lng: locObj.lng,
    };

    const nextRecent = [
      entry,
      ...recentSearches.filter((r) => r.label !== entry.label),
    ].slice(0, 5);
    setRecentSearches(nextRecent);
    AsyncStorage.setItem(RECENT_LOC_KEY, JSON.stringify(nextRecent)).catch(() => {});

    if (user) {
      const prevAddrs = Array.isArray(user.savedAddresses) ? user.savedAddresses : [];
      const exists = prevAddrs.some((a) => a.fullAddress === locObj.label || a.label === locObj.label);
      if (!exists) {
        const nextAddrs = [
          {
            id: `addr-${Date.now()}`,
            title: 'Home',
            label: locObj.label,
            fullAddress: locObj.label,
            lat: locObj.lat,
            lng: locObj.lng,
          },
          ...prevAddrs,
        ].slice(0, 6);
        setUser({ ...user, savedAddresses: nextAddrs }).catch(() => {});
      }
    }

    onLocationSaved({
      label: locObj.label,
      zone: locObj.zone || matchedZone?.name || locObj.label.split(',')[0].trim(),
      lat: locObj.lat,
      lng: locObj.lng,
    });
  };

  const pickPlaceResult = (place, openMapFirst = false) => {
    setSearchResults([]);
    setSearchQuery('');
    setPinLat(place.lat);
    setPinLng(place.lng);
    setShortTitle(place.title);
    setAddressLabel(place.fullAddress || place.title);
    if (openMapFirst) {
      setMode('map');
    } else {
      saveRecentAndApply({
        shortTitle: place.title,
        label: place.fullAddress || place.title,
        lat: place.lat,
        lng: place.lng,
      });
    }
  };

  const removeRecent = (id) => {
    const next = recentSearches.filter((r) => r.id !== id);
    setRecentSearches(next);
    AsyncStorage.setItem(RECENT_LOC_KEY, JSON.stringify(next)).catch(() => {});
  };

  // Drag / pan handler for Free OpenStreetMap Slippy Tile Grid
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_evt, gs) => {
        setPanOffset({ x: gs.dx, y: gs.dy });
      },
      onPanResponderRelease: (_evt, gs) => {
        const { lat, lng } = panStartCoord.current;
        const centerPx = latLngToWorldPx(lat, lng, MAP_ZOOM);
        const nextCoord = worldPxToLatLng(centerPx.x - gs.dx, centerPx.y - gs.dy, MAP_ZOOM);
        setPanOffset({ x: 0, y: 0 });
        updatePinAndReverse(nextCoord.lat, nextCoord.lng);
      },
    })
  ).current;

  // Compute 3x3 OSM tiles centered at pinLat, pinLng
  const worldCenter = latLngToWorldPx(pinLat, pinLng, MAP_ZOOM);
  const centerTileX = Math.floor(worldCenter.x / TILE_SIZE);
  const centerTileY = Math.floor(worldCenter.y / TILE_SIZE);
  const offsetInsideCenterTileX = worldCenter.x - centerTileX * TILE_SIZE;
  const offsetInsideCenterTileY = worldCenter.y - centerTileY * TILE_SIZE;

  const bg = isDark ? '#0D0F11' : '#F8FAFC';
  const cardBg = isDark ? '#181B1F' : '#FFFFFF';
  const borderCol = isDark ? '#2A3040' : '#E5E7EB';
  const txtCol = isDark ? '#F8FAFC' : '#0F172A';
  const mutedCol = isDark ? '#9CA3AF' : '#64748B';

  if (mode === 'map') {
    const mapTiles = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = centerTileX + dx;
        const ty = centerTileY + dy;
        mapTiles.push({
          key: `${tx}-${ty}`,
          tx,
          ty,
          dx,
          dy,
        });
      }
    }

    return (
      <View style={styles.mapScreen}>
        {/* Interactive OpenStreetMap 3x3 Free Tile Grid */}
        <View style={styles.mapCanvas} {...panResponder.panHandlers}>
          <View
            style={[
              styles.tilesContainer,
              {
                transform: [
                  { translateX: -offsetInsideCenterTileX + panOffset.x },
                  { translateY: -offsetInsideCenterTileY + panOffset.y },
                ],
              },
            ]}
          >
            {mapTiles.map((t) => (
              <Image
                key={t.key}
                source={{ uri: `https://tile.openstreetmap.org/${MAP_ZOOM}/${t.tx}/${t.ty}.png` }}
                style={{
                  position: 'absolute',
                  width: TILE_SIZE,
                  height: TILE_SIZE,
                  left: t.dx * TILE_SIZE,
                  top: t.dy * TILE_SIZE,
                }}
                resizeMode="cover"
                fadeDuration={0}
              />
            ))}
          </View>

          {/* Center Pin Marker + Blue Live Dot (Matches Screenshot 1) */}
          <View style={styles.centerPinOverlay} pointerEvents="none">
            <View style={styles.gpsBlueHalo}>
              <View style={styles.gpsBlueDot} />
            </View>
            <View style={styles.pinShadowWrap}>
              <MapPin size={38} color="#007AFF" fill="#007AFF" />
              <View style={styles.pinWhiteCenter} />
            </View>
          </View>
        </View>

        {/* Top Floating Search Overlay */}
        <SafeAreaView style={styles.mapTopOverlay} edges={['top']} pointerEvents="box-none">
          <View style={styles.mapSearchRow}>
            <TouchableOpacity style={styles.roundWhiteBtn} onPress={() => setMode('list')}>
              <ArrowLeft size={20} color="#0F172A" />
            </TouchableOpacity>
            <View style={styles.mapSearchPill}>
              <Search size={17} color="#64748B" />
              <TextInput
                style={styles.mapSearchInput}
                placeholder="Search for a place..."
                placeholderTextColor="#94A3B8"
                value={searchQuery}
                onChangeText={setSearchQuery}
                onSubmitEditing={handleSearch}
                returnKeyType="search"
              />
              {searching ? (
                <ActivityIndicator size="small" color="#007AFF" />
              ) : (
                !!searchQuery && (
                  <TouchableOpacity
                    onPress={() => {
                      setSearchQuery('');
                      setSearchResults([]);
                    }}
                  >
                    <X size={16} color="#64748B" />
                  </TouchableOpacity>
                )
              )}
            </View>
          </View>

          {searchResults.length > 0 && (
            <View style={styles.mapResultsCard}>
              {searchResults.slice(0, 4).map((p) => (
                <TouchableOpacity
                  key={p.id}
                  style={styles.mapResultRow}
                  onPress={() => {
                    haptic.selection();
                    pickPlaceResult(p, true);
                  }}
                >
                  <MapPin size={14} color="#007AFF" />
                  <Text style={styles.mapResultText} numberOfLines={2}>
                    {p.fullAddress || p.title}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Floating Crosshair GPS Locate Button */}
          <TouchableOpacity
            style={styles.locateFab}
            onPress={() => {
              haptic.medium();
              requestAndDetectGps(true);
            }}
            disabled={detecting}
          >
            {detecting ? (
              <ActivityIndicator size="small" color="#007AFF" />
            ) : (
              <Crosshair size={21} color="#007AFF" />
            )}
          </TouchableOpacity>
        </SafeAreaView>

        {/* Bottom Sheet matching Screenshot 1 */}
        <View style={[styles.bottomSheet, { backgroundColor: cardBg }]}>
          <View style={styles.sheetHandle} />

          {!matchedZone ? (
            <View style={styles.outOfAreaBanner}>
              <AlertTriangle size={16} color="#DC2626" />
              <Text style={styles.outOfAreaText}>Delivery not available in this area</Text>
            </View>
          ) : (
            <View style={styles.inAreaBanner}>
              <Text style={styles.inAreaText}>
                ✓ Delivering in {matchedZone.name} Zone (€
                {Number(matchedZone.deliveryCharge ?? 2.5).toFixed(2)} delivery)
              </Text>
            </View>
          )}

          <View style={styles.addingRow}>
            <View style={styles.softPinBox}>
              <MapPin size={18} color="#007AFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.addingCaption, { color: mutedCol }]}>Adding address at</Text>
              <Text style={[styles.addingTitle, { color: txtCol }]} numberOfLines={1}>
                {shortTitle}
              </Text>
              <Text style={[styles.addingFull, { color: mutedCol }]} numberOfLines={2}>
                {addressLabel}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.useLocBtn}
            activeOpacity={0.9}
            onPress={() =>
              saveRecentAndApply({
                shortTitle,
                label: addressLabel,
                lat: pinLat,
                lng: pinLng,
                zone: matchedZone?.name,
              })
            }
          >
            <Text style={styles.useLocText}>Use this location</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Screen 1: Address Search, Enable Location Banner, Recent Searches, Saved Addresses (Matches Screenshot 2)
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: bg }]} edges={['top']}>
      {/* Header */}
      <View style={styles.listHeader}>
        {isModal && onCancel ? (
          <TouchableOpacity onPress={onCancel} hitSlop={8} style={{ padding: 4 }}>
            <ArrowLeft size={21} color={txtCol} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 24 }} />
        )}
        <View style={{ flex: 1 }}>
          <Text style={[styles.listHeaderTitle, { color: txtCol }]}>Select Location</Text>
          <Text style={[styles.listHeaderSub, { color: mutedCol }]}>
            Search or pick from saved addresses
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.listScroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Rounded Search Box */}
        <View style={[styles.searchBox, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <Search size={18} color={mutedCol} />
          <TextInput
            style={[styles.searchBoxInput, { color: txtCol }]}
            placeholder="Search building, street or area..."
            placeholderTextColor={mutedCol}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          {searching ? (
            <ActivityIndicator size="small" color="#007AFF" />
          ) : (
            !!searchQuery && (
              <TouchableOpacity
                onPress={() => {
                  setSearchQuery('');
                  setSearchResults([]);
                }}
              >
                <X size={16} color={mutedCol} />
              </TouchableOpacity>
            )
          )}
        </View>

        {searchResults.length > 0 && (
          <View style={[styles.searchResultsWrap, { backgroundColor: cardBg, borderColor: borderCol }]}>
            {searchResults.map((place) => (
              <TouchableOpacity
                key={place.id}
                style={[styles.searchHitRow, { borderBottomColor: borderCol }]}
                onPress={() => {
                  haptic.selection();
                  pickPlaceResult(place, true);
                }}
              >
                <MapPin size={15} color="#007AFF" />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.searchHitTitle, { color: txtCol }]} numberOfLines={1}>
                    {place.title}
                  </Text>
                  <Text style={[styles.searchHitSub, { color: mutedCol }]} numberOfLines={1}>
                    {place.fullAddress}
                  </Text>
                </View>
                <ChevronRight size={16} color={mutedCol} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Enable Location Access Banner (Sky-Blue Glass) */}
        {!permGranted ? (
          <View style={styles.enableCard}>
            <View style={styles.enableIconCircle}>
              <LocateOff size={18} color="#0284C7" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.enableTitle}>Enable location access</Text>
              <Text style={styles.enableSub}>Allow location for a better experience</Text>
            </View>
            <TouchableOpacity
              style={styles.enablePillBtn}
              onPress={() => {
                haptic.medium();
                requestAndDetectGps(true);
              }}
              disabled={detecting}
            >
              <Text style={styles.enablePillText}>{detecting ? '...' : 'Enable'}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.enableCard}
            onPress={() => {
              haptic.medium();
              requestAndDetectGps(true);
            }}
            disabled={detecting}
          >
            <View style={styles.enableIconCircle}>
              <Crosshair size={18} color="#0284C7" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.enableTitle}>Use current GPS location</Text>
              <Text style={styles.enableSub}>Detect my live delivery pin on map</Text>
            </View>
            <View style={styles.enablePillBtn}>
              <Text style={styles.enablePillText}>{detecting ? '...' : 'Locate'}</Text>
            </View>
          </TouchableOpacity>
        )}

        {/* + Add New Address Card (Opens Interactive Free OSM Map) */}
        <TouchableOpacity
          style={[styles.addNewCard, { backgroundColor: cardBg, borderColor: borderCol }]}
          onPress={() => setMode('map')}
        >
          <Plus size={20} color={mutedCol} />
          <Text style={[styles.addNewText, { color: txtCol }]}>Add new address</Text>
          <ChevronRight size={18} color={mutedCol} />
        </TouchableOpacity>

        {/* RECENT SEARCHES */}
        {recentSearches.length > 0 && (
          <>
            <Text style={[styles.secCap, { color: mutedCol }]}>RECENT SEARCHES</Text>
            {recentSearches.map((rec) => (
              <View
                key={rec.id}
                style={[styles.itemCard, { backgroundColor: cardBg, borderColor: borderCol }]}
              >
                <TouchableOpacity
                  style={styles.itemLeftTap}
                  onPress={() =>
                    saveRecentAndApply({
                      shortTitle: rec.title,
                      label: rec.label,
                      lat: rec.lat,
                      lng: rec.lng,
                    })
                  }
                >
                  <View style={[styles.circleClock, isDark && { backgroundColor: '#272D3A' }]}>
                    <Clock size={16} color={mutedCol} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemTitle, { color: txtCol }]} numberOfLines={1}>
                      {rec.title}
                    </Text>
                    <Text style={[styles.itemSub, { color: mutedCol }]} numberOfLines={1}>
                      {rec.label}
                    </Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => removeRecent(rec.id)} hitSlop={8}>
                  <X size={16} color={mutedCol} />
                </TouchableOpacity>
              </View>
            ))}
          </>
        )}

        {/* SAVED ADDRESSES */}
        <Text style={[styles.secCap, { color: mutedCol }]}>SAVED ADDRESSES</Text>
        {savedAddresses.map((addr) => (
          <TouchableOpacity
            key={addr.id}
            style={[styles.itemCard, { backgroundColor: cardBg, borderColor: borderCol }]}
            onPress={() =>
              saveRecentAndApply({
                shortTitle: addr.title || 'Home',
                label: addr.fullAddress || addr.label,
                lat: addr.lat,
                lng: addr.lng,
              })
            }
          >
            <View style={[styles.homeIconCircle, isDark && { backgroundColor: '#1E293B' }]}>
              <Home size={16} color="#0284c7" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.itemTitle, { color: txtCol }]} numberOfLines={1}>
                {addr.title || 'Home'}
              </Text>
              <Text style={[styles.itemSub, { color: mutedCol }]} numberOfLines={1}>
                {user?.name ? `${user.name}, ` : ''}
                {addr.fullAddress || addr.label}
              </Text>
            </View>
            <ChevronRight size={17} color={mutedCol} />
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  listHeaderTitle: { fontSize: 17, fontWeight: '800' },
  listHeaderSub: { fontSize: 12.5, fontWeight: '500', marginTop: 1 },
  listScroll: { paddingHorizontal: 16, paddingBottom: 36 },

  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    marginBottom: 14,
  },
  searchBoxInput: { flex: 1, fontSize: 14, fontWeight: '600' },
  searchResultsWrap: {
    borderWidth: 1,
    borderRadius: 14,
    marginBottom: 14,
    overflow: 'hidden',
  },
  searchHitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderBottomWidth: 1,
  },
  searchHitTitle: { fontSize: 13.5, fontWeight: '700' },
  searchHitSub: { fontSize: 11.5, marginTop: 1 },

  enableCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
  },
  enableIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  enableTitle: { fontSize: 14, fontWeight: '800', color: '#0369A1' },
  enableSub: { fontSize: 11.5, color: '#0284C7', marginTop: 1 },
  enablePillBtn: {
    backgroundColor: 'rgba(0, 122, 255, 0.92)',
    borderWidth: 1.1,
    borderTopColor: 'rgba(255, 255, 255, 0.72)',
    borderColor: 'rgba(56, 189, 248, 0.5)',
    borderRadius: 999,
    paddingHorizontal: 15,
    paddingVertical: 7,
  },
  enablePillText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },

  addNewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 16,
    padding: 15,
    marginBottom: 20,
  },
  addNewText: { flex: 1, fontSize: 14.5, fontWeight: '700' },

  secCap: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginBottom: 10,
    marginTop: 6,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 16,
    padding: 13,
    marginBottom: 10,
  },
  itemLeftTap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  circleClock: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  homeIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: { fontSize: 14.5, fontWeight: '700' },
  itemSub: { fontSize: 11.5, marginTop: 2 },

  // Map View (Screenshot 1)
  mapScreen: { flex: 1, backgroundColor: '#BAE6FD' },
  mapCanvas: { flex: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  tilesContainer: {
    position: 'absolute',
    left: SCREEN_W / 2,
    top: '45%',
  },
  centerPinOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    top: '45%',
    marginTop: -36,
  },
  gpsBlueHalo: {
    position: 'absolute',
    bottom: -14,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(37, 99, 235, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsBlueDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: '#2563EB',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  pinShadowWrap: { alignItems: 'center', justifyContent: 'center' },
  pinWhiteCenter: {
    position: 'absolute',
    top: 10,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FFFFFF',
  },

  mapTopOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  mapSearchRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  roundWhiteBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1.2,
    borderTopColor: '#FFFFFF',
    borderColor: 'rgba(203, 213, 225, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 8,
  },
  mapSearchPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingHorizontal: 14,
    height: 44,
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 8,
  },
  mapSearchInput: { flex: 1, fontSize: 14, color: '#0F172A', fontWeight: '600' },
  mapResultsCard: {
    marginTop: 8,
    marginLeft: 54,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 6,
    elevation: 6,
  },
  mapResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  mapResultText: { flex: 1, fontSize: 12.5, color: '#0F172A', fontWeight: '600' },
  locateFab: {
    alignSelf: 'flex-end',
    marginTop: 14,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1.2,
    borderTopColor: '#FFFFFF',
    borderColor: 'rgba(203, 213, 225, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 8,
  },

  bottomSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 24,
    elevation: 16,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 12,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    marginBottom: 14,
  },
  outOfAreaBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  outOfAreaText: { color: '#DC2626', fontSize: 12.5, fontWeight: '700' },
  inAreaBanner: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 14,
  },
  inAreaText: { color: '#047857', fontSize: 12.5, fontWeight: '700' },

  addingRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 16 },
  softPinBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addingCaption: { fontSize: 11.5, fontWeight: '600' },
  addingTitle: { fontSize: 16, fontWeight: '800', marginTop: 1 },
  addingFull: { fontSize: 12, lineHeight: 17, marginTop: 2 },
  useLocBtn: {
    backgroundColor: 'rgba(0, 122, 255, 0.92)',
    borderWidth: 1.3,
    borderTopColor: 'rgba(255, 255, 255, 0.72)',
    borderColor: 'rgba(56, 189, 248, 0.50)',
    borderRadius: 999,
    paddingVertical: 15,
    alignItems: 'center',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 6,
  },
  useLocText: { color: '#FFFFFF', fontSize: 15.5, fontWeight: '800' },
});
