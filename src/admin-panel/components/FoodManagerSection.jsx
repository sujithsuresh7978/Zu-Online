import { useMemo, useState } from 'react';
import {
  UtensilsCrossed,
  PlusCircle,
  Upload,
  Download,
  Clock,
  Star,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Search,
  Tag,
  ImagePlus,
  Layers,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { cropImageTo500x500 } from '../../shared/services/imageCrop';
import AddonGroupsEditor, { sanitizeAddonGroups } from './AddonGroupsEditor';

export const FOOD_SUB_PAGES = [
  { id: 'add_new', label: 'Add New' },
  { id: 'list', label: 'List' },
  { id: 'new_request', label: 'Pending Item List' },
  { id: 'gallery', label: 'Product Gallery' },
  { id: 'import', label: 'Bulk Import' },
  { id: 'export', label: 'Bulk Export' },
];

const SUGGESTED_TAGS = [
  'Bestseller',
  'Halal',
  'Spicy',
  'Chef Special',
  'Combo',
  'Crispy',
  'Healthy',
  'Kids Favorite',
];

function ItemSwitch({ checked, onChange, color = '#0891b2', label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={label}
      onClick={onChange}
      style={{
        width: 42,
        height: 22,
        borderRadius: 999,
        border: 'none',
        padding: 2,
        cursor: 'pointer',
        background: checked ? color : '#cbd5e1',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: checked ? 'flex-end' : 'flex-start',
        transition: 'background 0.18s ease',
      }}
    >
      <span
        style={{
          width: 18,
          height: 18,
          borderRadius: '50%',
          background: '#ffffff',
          boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
        }}
      />
    </button>
  );
}

export default function FoodManagerSection({
  activeSubPage = 'list',
  onChangeSubPage,
  foodItems = [],
  shops = [],
  foodCategories = [],
  canAddFood = true,
  onAddFoodItem,
  onUpdateFoodItem,
  onDeleteFoodItem,
  onUpdateFoodImage,
  onToggleFoodAvailable,
}) {
  // List filters
  const [search, setSearch] = useState('');
  const [filterCatId, setFilterCatId] = useState('all');
  const [filterSubCat, setFilterSubCat] = useState('all');
  const [filterTypeFlag, setFilterTypeFlag] = useState('all');
  const [sortBy, setSortBy] = useState('default');
  const [sortDir, setSortDir] = useState('asc');
  const [confirmDeleteItem, setConfirmDeleteItem] = useState(null);
  const [feedback, setFeedback] = useState('');

  // Multi-language tabs ('default' | 'en' | 'ml')
  const [langTab, setLangTab] = useState('default');
  const [editingId, setEditingId] = useState(null);

  // Item Info (Default, English, Malayalam)
  const [foodName, setFoodName] = useState('');
  const [description, setDescription] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [descEn, setDescEn] = useState('');
  const [nameMl, setNameMl] = useState('');
  const [descMl, setDescMl] = useState('');

  // Item Images
  const [thumbnail500, setThumbnail500] = useState('');
  const [galleryImages, setGalleryImages] = useState([]);
  const [cropping, setCropping] = useState(false);

  // Item Details
  const [shopId, setShopId] = useState(shops[0]?.id || '');
  const [catId, setCatId] = useState(foodCategories[0]?.id || '');
  const [subCategory, setSubCategory] = useState('');
  const [itemType, setItemType] = useState('Non veg'); // 'Non veg' | 'Veg' | 'Vegan' | 'Halal'
  const [basePrice, setBasePrice] = useState('1');
  const [offerType, setOfferType] = useState('percentage'); // 'percentage' | 'amount' | 'none'
  const [offerValue, setOfferValue] = useState('0');
  const [maxPurchaseLimit, setMaxPurchaseLimit] = useState('');
  const [isSignature, setIsSignature] = useState(false);
  const [isRecommended, setIsRecommended] = useState(false);
  const [isSpecialOffer, setIsSpecialOffer] = useState(false);
  const [isPopular, setIsPopular] = useState(false);
  const [isTwoEuro, setIsTwoEuro] = useState(false);
  const [isAvailable, setIsAvailable] = useState(true);
  const [emoji, setEmoji] = useState('🍽️');
  const [dietaryNote, setDietaryNote] = useState('');

  // Food Variations (supports multiple named variations + backwards-compatible Portion variants)
  const [variations, setVariations] = useState([]); // [{ id, name, multiSelect, required, options: [{ id, label, price }] }]

  // Addons
  const [addonGroups, setAddonGroups] = useState([]);

  // Tags
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState([]);

  // Available Time Schedule
  const [allDayAvailable, setAllDayAvailable] = useState(true);
  const [availableStart, setAvailableStart] = useState('');
  const [availableEnd, setAvailableEnd] = useState('');

  // Import state
  const [importText, setImportText] = useState('');
  const [importDefaultShopId, setImportDefaultShopId] = useState(shops[0]?.id || '');

  const flashMsg = (msg) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3500);
  };

  const approvedList = useMemo(
    () => foodItems.filter((f) => f.approvalStatus !== 'pending'),
    [foodItems]
  );

  const pendingRequests = useMemo(
    () => foodItems.filter((f) => f.approvalStatus === 'pending'),
    [foodItems]
  );

  const filterSubCategories = useMemo(() => {
    if (filterCatId === 'all') {
      const allSubs = new Set();
      foodCategories.forEach((c) => (c.subCategories || []).forEach((s) => allSubs.add(s)));
      foodItems.forEach((f) => f.subCategory && allSubs.add(f.subCategory));
      return Array.from(allSubs);
    }
    const found = foodCategories.find((c) => c.id === filterCatId);
    return found?.subCategories || [];
  }, [filterCatId, foodCategories, foodItems]);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = approvedList.filter((item) => {
      if (filterCatId !== 'all' && item.foodCategoryId !== filterCatId) return false;
      if (filterSubCat !== 'all' && (item.subCategory || '') !== filterSubCat) return false;
      if (filterTypeFlag === 'recommended' && !item.isRecommended) return false;
      if (filterTypeFlag === 'special_offer' && !item.isSpecialOffer && !item.isTopOffer) return false;
      if (filterTypeFlag === 'signature' && !item.isSignature) return false;
      if (filterTypeFlag === 'veg' && item.itemType !== 'Veg' && item.itemType !== 'Vegan') return false;
      if (filterTypeFlag === 'nonveg' && item.itemType === 'Veg') return false;
      if (filterTypeFlag === 'available' && item.isAvailable === false) return false;
      if (filterTypeFlag === 'out_of_stock' && item.isAvailable !== false) return false;
      if (!q) return true;
      return (
        (item.name || '').toLowerCase().includes(q) ||
        (item.restaurant || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q) ||
        (item.subCategory || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q)
      );
    });

    if (sortBy === 'default') return list;
    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'name') cmp = (a.name || '').localeCompare(b.name || '');
      else if (sortBy === 'category') cmp = (a.category || '').localeCompare(b.category || '');
      else if (sortBy === 'price') cmp = Number(a.price || 0) - Number(b.price || 0);
      else if (sortBy === 'recommended') cmp = Number(Boolean(b.isRecommended)) - Number(Boolean(a.isRecommended));
      else if (sortBy === 'status') cmp = Number(b.isAvailable !== false) - Number(a.isAvailable !== false);
      return sortDir === 'desc' ? -cmp : cmp;
    });
  }, [approvedList, filterCatId, filterSubCat, filterTypeFlag, search, sortBy, sortDir]);

  const toggleSort = (col) => {
    if (sortBy === col) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const selectedCatObj = foodCategories.find((c) => c.id === catId) || foodCategories[0] || null;
  const availableSubCats = selectedCatObj?.subCategories || [];

  const computedPricing = useMemo(() => {
    const raw = isTwoEuro ? 2 : Number(basePrice || 0);
    if (!Number.isFinite(raw) || raw <= 0) {
      return { base: 0, final: 0, discountAmt: 0 };
    }
    const val = Number(offerValue || 0);
    if (offerType === 'percentage' && val > 0) {
      const clampedPct = Math.min(95, Math.max(0, val));
      const final = Math.max(0.1, Number((raw * (1 - clampedPct / 100)).toFixed(2)));
      return { base: raw, final, discountAmt: Number((raw - final).toFixed(2)) };
    }
    if (offerType === 'amount' && val > 0) {
      const final = Math.max(0.1, Number((raw - val).toFixed(2)));
      return { base: raw, final, discountAmt: Number((raw - final).toFixed(2)) };
    }
    return { base: raw, final: raw, discountAmt: 0 };
  }, [basePrice, offerType, offerValue, isTwoEuro]);

  const resetForm = () => {
    setLangTab('default');
    setEditingId(null);
    setFoodName('');
    setDescription('');
    setNameEn('');
    setDescEn('');
    setNameMl('');
    setDescMl('');
    setThumbnail500('');
    setGalleryImages([]);
    setShopId(shops[0]?.id || '');
    setCatId(foodCategories[0]?.id || '');
    setSubCategory('');
    setItemType('Non veg');
    setBasePrice('1');
    setOfferType('percentage');
    setOfferValue('0');
    setMaxPurchaseLimit('');
    setIsSignature(false);
    setIsRecommended(false);
    setIsSpecialOffer(false);
    setIsPopular(false);
    setIsTwoEuro(false);
    setIsAvailable(true);
    setEmoji('🍽️');
    setDietaryNote('');
    setVariations([]);
    setAddonGroups([]);
    setTags([]);
    setTagInput('');
    setAllDayAvailable(true);
    setAvailableStart('');
    setAvailableEnd('');
  };

  const startEditItem = (item) => {
    setLangTab('default');
    setEditingId(item.id);
    setFoodName(item.name || '');
    setDescription(item.description || '');
    setNameEn(item.translations?.en?.name || item.name || '');
    setDescEn(item.translations?.en?.description || item.description || '');
    setNameMl(item.translations?.ml?.name || '');
    setDescMl(item.translations?.ml?.description || '');
    setThumbnail500(item.image || '');
    setGalleryImages(Array.isArray(item.galleryImages) ? item.galleryImages : []);
    setShopId(item.shopId || shops[0]?.id || '');
    setCatId(item.foodCategoryId || foodCategories[0]?.id || '');
    setSubCategory(item.subCategory || '');
    setItemType(item.itemType || 'Non veg');
    const orig = Number(item.originalPrice || item.price || 1);
    setBasePrice(String(orig > 0 ? orig : 1));
    setOfferType(item.offerType || 'percentage');
    setOfferValue(item.offerValue ? String(item.offerValue) : '0');
    setMaxPurchaseLimit(item.maxPurchaseLimit ? String(item.maxPurchaseLimit) : '');
    setIsSignature(Boolean(item.isSignature));
    setIsRecommended(Boolean(item.isRecommended));
    setIsSpecialOffer(Boolean(item.isSpecialOffer || item.isTopOffer));
    setIsPopular(Boolean(item.isPopular));
    setIsTwoEuro(Boolean(item.isTwoEuro));
    setIsAvailable(item.isAvailable !== false);
    setEmoji(item.emoji || '🍽️');
    setDietaryNote(item.dietaryNote || '');

    if (Array.isArray(item.variationGroups) && item.variationGroups.length > 0) {
      setVariations(item.variationGroups);
    } else if (Array.isArray(item.variants) && item.variants.length > 0) {
      setVariations([
        {
          id: 'var-portions',
          name: 'Portion Size',
          multiSelect: false,
          required: true,
          options: item.variants.map((v, idx) => ({
            id: `vopt-${idx}`,
            label: v.label,
            price: Number(v.price),
          })),
        },
      ]);
    } else {
      setVariations([]);
    }

    setAddonGroups(Array.isArray(item.addonGroups) ? item.addonGroups : []);
    setTags(Array.isArray(item.tags) ? item.tags : []);
    const hasTime = Boolean(item.availableStart && item.availableEnd);
    setAllDayAvailable(!hasTime);
    setAvailableStart(item.availableStart || '');
    setAvailableEnd(item.availableEnd || '');
    onChangeSubPage?.('add_new');
  };

  // Variations handlers
  const addNewVariation = (preset = null) => {
    const uid = `${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setVariations((prev) => [
      ...prev,
      preset || {
        id: `var-${uid}`,
        name: '',
        multiSelect: false,
        required: true,
        options: [{ id: `vo-${uid}-0`, label: '', price: Number(computedPricing.final || 1) }],
      },
    ]);
  };

  const handleSaveFoodSubmit = (e, submitAsPending = false) => {
    if (e) e.preventDefault();
    const resolvedName = (foodName.trim() || nameEn.trim()).trim();
    if (!resolvedName) {
      alert('Please enter Item Name (Default or English).');
      return;
    }
    const targetShop = shops.find((s) => s.id === shopId) || shops[0];
    if (!targetShop) {
      alert('Please select a Shop.');
      return;
    }
    if (computedPricing.final <= 0) {
      alert('Please enter a valid Price greater than 0.');
      return;
    }

    const catObj = foodCategories.find((c) => c.id === catId) || foodCategories[0];

    const cleanVariations = variations
      .map((vg, vi) => ({
        id: vg.id || `var-${vi}`,
        name: String(vg.name || '').trim() || 'Variation',
        multiSelect: Boolean(vg.multiSelect),
        required: Boolean(vg.required),
        options: (vg.options || [])
          .filter((o) => String(o.label || '').trim())
          .map((o, oi) => ({
            id: o.id || `vo-${vi}-${oi}`,
            label: String(o.label).trim(),
            price: Math.max(0, Number(o.price || 0)),
          })),
      }))
      .filter((vg) => vg.options.length > 0);

    // Sync first single-choice variation into legacy `variants` array for portion compatibility
    const firstSingleVar = cleanVariations.find((v) => !v.multiSelect);
    const legacyVariants = firstSingleVar
      ? firstSingleVar.options.map((o) => ({ label: o.label, price: Number(o.price) }))
      : undefined;

    // Convert additional multi-select variation groups cleanly into addonGroups too if desired
    const resolvedAddonGroups = sanitizeAddonGroups(addonGroups);

    const payload = {
      name: resolvedName,
      description: (description.trim() || descEn.trim()).trim(),
      translations: {
        en: {
          name: (nameEn.trim() || resolvedName).trim(),
          description: (descEn.trim() || description.trim()).trim(),
        },
        ml: {
          name: nameMl.trim(),
          description: descMl.trim(),
        },
      },
      shopId: targetShop.id,
      restaurant: targetShop.name,
      foodCategoryId: catObj?.id || catId,
      category: catObj?.name || 'Special',
      subCategory: subCategory.trim(),
      itemType,
      price: computedPricing.final,
      originalPrice:
        offerType !== 'none' && Number(offerValue || 0) > 0 ? computedPricing.base : undefined,
      offerType: offerType !== 'none' && Number(offerValue || 0) > 0 ? offerType : 'none',
      offerValue: offerType !== 'none' && Number(offerValue || 0) > 0 ? Number(offerValue) : 0,
      maxPurchaseLimit: Number(maxPurchaseLimit) > 0 ? Number(maxPurchaseLimit) : undefined,
      isSignature,
      isRecommended,
      isSpecialOffer,
      isTopOffer: isSpecialOffer || (offerType !== 'none' && Number(offerValue || 0) > 0),
      isPopular,
      emoji: emoji || '🍽️',
      isTwoEuro: isTwoEuro || computedPricing.final === 2,
      isAvailable,
      image: thumbnail500 || galleryImages[0] || undefined,
      galleryImages,
      availableStart: allDayAvailable ? '' : availableStart,
      availableEnd: allDayAvailable ? '' : availableEnd,
      variants: legacyVariants,
      variationGroups: cleanVariations,
      addonGroups: resolvedAddonGroups,
      tags,
      dietaryNote: dietaryNote.trim() || (itemType === 'Halal' ? 'Halal Certified' : ''),
      approvalStatus: submitAsPending ? 'pending' : 'approved',
    };

    if (editingId && onUpdateFoodItem) {
      onUpdateFoodItem(editingId, payload);
      flashMsg(`Updated "${payload.name}" cleanly.`);
      resetForm();
      onChangeSubPage?.(submitAsPending ? 'new_request' : 'list');
    } else if (onAddFoodItem) {
      onAddFoodItem({
        id: `food-${Date.now()}`,
        vertical: targetShop.vertical || 'food',
        ...payload,
      });
      flashMsg(
        submitAsPending
          ? `"${payload.name}" added to Pending Item List for review.`
          : `"${payload.name}" added cleanly to ${targetShop.name}!`
      );
      resetForm();
      onChangeSubPage?.(submitAsPending ? 'new_request' : 'list');
    }
  };

  // CSV / JSON Export helpers
  const buildExportCsv = () => {
    const header = [
      'id',
      'name',
      'restaurant',
      'category',
      'subCategory',
      'itemType',
      'description',
      'price',
      'offerType',
      'offerValue',
      'maxPurchaseLimit',
      'isSignature',
      'isRecommended',
      'tags',
      'availableStart',
      'availableEnd',
      'isAvailable',
    ];
    const escapeCell = (val) => {
      const s = String(val ?? '');
      return s.includes(',') || s.includes('"') || s.includes('\n')
        ? `"${s.replace(/"/g, '""')}"`
        : s;
    };
    const rows = foodItems.map((item) =>
      [
        item.id,
        item.name,
        item.restaurant,
        item.category,
        item.subCategory || '',
        item.itemType || 'Non veg',
        item.description || '',
        Number(item.price || 0).toFixed(2),
        item.offerType || 'none',
        item.offerValue || 0,
        item.maxPurchaseLimit || '',
        Boolean(item.isSignature),
        Boolean(item.isRecommended),
        (item.tags || []).join('|'),
        item.availableStart || '',
        item.availableEnd || '',
        item.isAvailable !== false,
      ].map(escapeCell)
    );
    return [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  };

  const downloadFile = (content, filename, mime) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const parseImportRows = (rawText) => {
    const trimmed = (rawText || '').trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      const parsed = JSON.parse(trimmed);
      return Array.isArray(parsed) ? parsed : [parsed];
    }
    const lines = trimmed.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) return [];
    const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
    return lines.slice(1).map((line) => {
      const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
      const obj = {};
      headers.forEach((h, idx) => {
        obj[h] = cols[idx] ?? '';
      });
      return obj;
    });
  };

  const handleImportSubmit = () => {
    try {
      const rows = parseImportRows(importText);
      if (rows.length === 0) {
        alert('No valid food rows found.');
        return;
      }
      const defaultShop = shops.find((s) => s.id === importDefaultShopId) || shops[0];
      let imported = 0;
      rows.forEach((row, idx) => {
        const name = String(row.name || '').trim();
        const price = Number(row.price || 0);
        if (!name || !Number.isFinite(price) || price <= 0) return;
        const matchedShop =
          shops.find(
            (s) =>
              s.id === row.shopId ||
              s.name.toLowerCase() === String(row.restaurant || '').toLowerCase()
          ) || defaultShop;
        const matchedCat =
          foodCategories.find(
            (c) =>
              c.id === row.foodCategoryId ||
              c.name.toLowerCase() === String(row.category || '').toLowerCase()
          ) || foodCategories[0];

        onAddFoodItem?.({
          id: `food-imp-${Date.now()}-${idx}`,
          vertical: matchedShop?.vertical || 'food',
          name,
          shopId: matchedShop?.id || '',
          restaurant: matchedShop?.name || row.restaurant || 'Kitchen',
          foodCategoryId: matchedCat?.id || '',
          category: matchedCat?.name || row.category || 'Special',
          subCategory: String(row.subCategory || '').trim(),
          itemType: row.itemType || 'Non veg',
          description: String(row.description || '').trim(),
          price,
          offerType: row.offerType || 'none',
          offerValue: Number(row.offerValue || 0),
          maxPurchaseLimit: row.maxPurchaseLimit ? Number(row.maxPurchaseLimit) : undefined,
          isSignature: String(row.isSignature).toLowerCase() === 'true',
          isRecommended: String(row.isRecommended).toLowerCase() === 'true',
          tags: row.tags ? String(row.tags).split('|').filter(Boolean) : [],
          availableStart: String(row.availableStart || '').trim(),
          availableEnd: String(row.availableEnd || '').trim(),
          isAvailable: String(row.isAvailable).toLowerCase() !== 'false',
          approvalStatus: 'approved',
          emoji: '🍽️',
        });
        imported += 1;
      });
      flashMsg(`Successfully imported ${imported} food item(s)!`);
      setImportText('');
      onChangeSubPage?.('list');
    } catch (err) {
      alert(`Import parse error: ${err?.message || 'Invalid JSON/CSV format'}`);
    }
  };

  const activeLangName = langTab === 'default' ? foodName : langTab === 'en' ? nameEn : nameMl;
  const activeLangDesc = langTab === 'default' ? description : langTab === 'en' ? descEn : descMl;

  const setActiveLangName = (val) => {
    if (langTab === 'default') setFoodName(val);
    else if (langTab === 'en') setNameEn(val);
    else setNameMl(val);
  };

  const setActiveLangDesc = (val) => {
    if (langTab === 'default') setDescription(val);
    else if (langTab === 'en') setDescEn(val);
    else setDescMl(val);
  };

  return (
    <div>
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
          }}
        >
          ✓ {feedback}
        </div>
      )}

      {/* ======================================================
          1. ITEM LIST (Screenshot 1 Table Layout)
         ====================================================== */}
      {activeSubPage === 'list' && (
        <div style={{ display: 'grid', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 className="sb-page-heading" style={{ marginBottom: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <UtensilsCrossed size={20} color="#0891b2" />
              Item List
            </h1>
            <span
              style={{
                background: '#e2e8f0',
                color: '#0f172a',
                fontSize: 12,
                fontWeight: 800,
                padding: '2px 9px',
                borderRadius: 6,
              }}
            >
              {filteredList.length}
            </span>
          </div>

          {/* Search Data Filter Card matching screenshot 1 */}
          <div className="panel-card" style={{ padding: 16 }}>
            <h3 style={{ marginBottom: 12, fontSize: 15, fontWeight: 800 }}>Search data</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
              <select
                className="form-input"
                value={filterCatId}
                onChange={(e) => {
                  setFilterCatId(e.target.value);
                  setFilterSubCat('all');
                }}
              >
                <option value="all">All category</option>
                {foodCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon} {c.name}
                  </option>
                ))}
              </select>

              <select
                className="form-input"
                value={filterSubCat}
                onChange={(e) => setFilterSubCat(e.target.value)}
              >
                <option value="all">All sub category</option>
                {filterSubCategories.map((sc) => (
                  <option key={sc} value={sc}>
                    {sc}
                  </option>
                ))}
              </select>

              <select
                className="form-input"
                value={filterTypeFlag}
                onChange={(e) => setFilterTypeFlag(e.target.value)}
              >
                <option value="all">All</option>
                <option value="recommended">Recommended</option>
                <option value="signature">Signature Specials ★</option>
                <option value="veg">Veg / Vegan</option>
                <option value="nonveg">Non veg</option>
                <option value="available">Active Status (In Stock)</option>
                <option value="out_of_stock">Out of Stock</option>
              </select>
            </div>
          </div>

          {/* Item Data Table Card */}
          <div className="sb-table-card" style={{ padding: 16 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                gap: 10,
                flexWrap: 'wrap',
                marginBottom: 14,
              }}
            >
              <div className="ym-search-group">
                <input
                  type="text"
                  className="ym-search-input"
                  placeholder="Ex search name"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <button type="button" className="ym-search-btn" aria-label="Search items">
                  <Search size={15} />
                </button>
              </div>

              {canAddFood && (
                <button
                  type="button"
                  style={{
                    border: 'none',
                    borderRadius: 8,
                    padding: '9px 16px',
                    fontSize: 13,
                    fontWeight: 700,
                    background: '#0891b2',
                    color: '#ffffff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    cursor: 'pointer',
                  }}
                  onClick={() => {
                    resetForm();
                    onChangeSubPage?.('add_new');
                  }}
                >
                  <PlusCircle size={15} /> Add New Item
                </button>
              )}
            </div>

            <div className="sb-table-scroll">
              <table className="sb-data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th onClick={() => toggleSort('name')} style={{ cursor: 'pointer' }}>
                      Name {sortBy === 'name' ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
                    </th>
                    <th onClick={() => toggleSort('category')} style={{ cursor: 'pointer' }}>
                      Category {sortBy === 'category' ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
                    </th>
                    <th onClick={() => toggleSort('price')} style={{ cursor: 'pointer' }}>
                      Price {sortBy === 'price' ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
                    </th>
                    <th onClick={() => toggleSort('recommended')} style={{ cursor: 'pointer' }}>
                      Recommended {sortBy === 'recommended' ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
                    </th>
                    <th>Special Offer</th>
                    <th onClick={() => toggleSort('status')} style={{ cursor: 'pointer' }}>
                      Status {sortBy === 'status' ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
                    </th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredList.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: 26, color: '#64748b' }}>
                        No food items match the current filters.
                      </td>
                    </tr>
                  ) : (
                    filteredList.map((item, idx) => (
                      <tr key={item.id}>
                        <td style={{ fontWeight: 700, color: '#475569' }}>{idx + 1}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.name}
                                style={{
                                  width: 46,
                                  height: 46,
                                  borderRadius: 10,
                                  objectFit: 'cover',
                                  flexShrink: 0,
                                }}
                              />
                            ) : (
                              <div
                                style={{
                                  width: 46,
                                  height: 46,
                                  borderRadius: 10,
                                  background: '#f1f5f9',
                                  display: 'grid',
                                  placeItems: 'center',
                                  fontSize: 22,
                                  flexShrink: 0,
                                }}
                              >
                                {item.emoji || '🍽️'}
                              </div>
                            )}
                            <div>
                              <div style={{ fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <span>{item.name}</span>
                                {item.isSignature && (
                                  <span style={{ fontSize: 10, fontWeight: 800, background: '#fef3c7', color: '#b45309', padding: '1px 6px', borderRadius: 5 }}>
                                    ★ Sig
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: 11.5, color: '#64748b' }}>
                                {item.restaurant}
                                {item.itemType ? ` • ${item.itemType}` : ''}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{item.category}</div>
                          {item.subCategory && (
                            <div style={{ fontSize: 11, color: '#64748b' }}>{item.subCategory}</div>
                          )}
                        </td>
                        <td style={{ fontWeight: 700 }}>
                          €{Number(item.price || 0).toFixed(2)}
                          {item.originalPrice && Number(item.originalPrice) > Number(item.price) && (
                            <div style={{ fontSize: 11, color: '#94a3b8', textDecoration: 'line-through' }}>
                              €{Number(item.originalPrice).toFixed(2)}
                            </div>
                          )}
                        </td>
                        <td>
                          <ItemSwitch
                            checked={Boolean(item.isRecommended)}
                            label={`Toggle Recommended for ${item.name}`}
                            onChange={() =>
                              onUpdateFoodItem?.(item.id, {
                                isRecommended: !item.isRecommended,
                              })
                            }
                          />
                        </td>
                        <td>
                          <ItemSwitch
                            checked={Boolean(item.isSpecialOffer || item.isTopOffer)}
                            label={`Toggle Special Offer for ${item.name}`}
                            color="#ea580c"
                            onChange={() => {
                              const next = !(item.isSpecialOffer || item.isTopOffer);
                              onUpdateFoodItem?.(item.id, {
                                isSpecialOffer: next,
                                isTopOffer: next,
                              });
                            }}
                          />
                        </td>
                        <td>
                          <ItemSwitch
                            checked={item.isAvailable !== false}
                            label={`Toggle Status for ${item.name}`}
                            color="#059669"
                            onChange={() => onToggleFoodAvailable?.(item.id)}
                          />
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            {canAddFood && (
                              <button
                                type="button"
                                onClick={() => startEditItem(item)}
                                title="Edit Item"
                                style={{
                                  width: 30,
                                  height: 30,
                                  borderRadius: 7,
                                  border: '1px solid #0891b2',
                                  background: '#ffffff',
                                  color: '#0891b2',
                                  display: 'grid',
                                  placeItems: 'center',
                                  cursor: 'pointer',
                                }}
                              >
                                <Edit2 size={14} />
                              </button>
                            )}
                            {onDeleteFoodItem && canAddFood && (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteItem(item)}
                                title="Delete Item"
                                style={{
                                  width: 30,
                                  height: 30,
                                  borderRadius: 7,
                                  border: '1px solid #ef4444',
                                  background: '#ffffff',
                                  color: '#ef4444',
                                  display: 'grid',
                                  placeItems: 'center',
                                  cursor: 'pointer',
                                }}
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================
          2. ADD NEW ITEM (Screenshots 2, 3 & 4 Multi-Card Layout)
         ====================================================== */}
      {activeSubPage === 'add_new' && (
        <form onSubmit={(e) => handleSaveFoodSubmit(e, false)} style={{ display: 'grid', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <h1 className="sb-page-heading" style={{ marginBottom: 0 }}>
              {editingId ? `Edit Item: ${foodName}` : 'Add New Item'}
            </h1>
            <button
              type="button"
              className="nav-btn"
              onClick={() => onChangeSubPage?.('list')}
            >
              ← Back to Item List
            </button>
          </div>

          {/* Language Underline Tabs: Default | English(EN) | Malayalam - മലയാളം(ML) */}
          <div style={{ display: 'flex', gap: 22, borderBottom: '1px solid #e2e8f0', paddingBottom: 2 }}>
            {[
              { id: 'default', label: 'Default' },
              { id: 'en', label: 'English(EN)' },
              { id: 'ml', label: 'Malayalam - മലയാളം(ML)' },
            ].map((lt) => {
              const active = langTab === lt.id;
              return (
                <button
                  key={lt.id}
                  type="button"
                  onClick={() => setLangTab(lt.id)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    padding: '8px 2px 10px',
                    fontSize: 13.5,
                    fontWeight: active ? 800 : 600,
                    color: active ? '#0891b2' : '#475569',
                    borderBottom: active ? '2.5px solid #0891b2' : '2.5px solid transparent',
                    cursor: 'pointer',
                  }}
                >
                  {lt.label}
                </button>
              );
            })}
          </div>

          {/* TOP ROW: 2-Column Item Info & Item Image */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
            {/* Card 1: Item Info */}
            <div className="panel-card">
              <h3 style={{ marginBottom: 14, fontSize: 15, fontWeight: 800 }}>Item Info</h3>
              <div className="form-group">
                <label className="form-label">
                  Name ({langTab === 'default' ? 'Default' : langTab === 'en' ? 'EN' : 'ML'}) *
                </label>
                <input
                  type="text"
                  className="form-input"
                  placeholder={langTab === 'ml' ? 'ഉദാ. ചിക്കൻ ദം ബിരിയാണി' : 'New item'}
                  value={activeLangName}
                  onChange={(e) => setActiveLangName(e.target.value)}
                  required={langTab === 'default'}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">
                  Short description ({langTab === 'default' ? 'Default' : langTab === 'en' ? 'EN' : 'ML'})
                </label>
                <textarea
                  rows={4}
                  className="form-input"
                  placeholder="Write a short description..."
                  value={activeLangDesc}
                  onChange={(e) => setActiveLangDesc(e.target.value)}
                />
              </div>
            </div>

            {/* Card 2: Item Image */}
            <div className="panel-card">
              <h3 style={{ marginBottom: 14, fontSize: 15, fontWeight: 800 }}>Item Image</h3>

              <div className="form-group">
                <label className="form-label">Item images</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {galleryImages.map((img, gi) => (
                    <div key={gi} style={{ position: 'relative', width: 78, height: 78 }}>
                      <img
                        src={img}
                        alt={`Item ${gi + 1}`}
                        style={{ width: '100%', height: '100%', borderRadius: 10, objectFit: 'cover', border: '1px solid #cbd5e1' }}
                      />
                      <button
                        type="button"
                        onClick={() => setGalleryImages((prev) => prev.filter((_, idx) => idx !== gi))}
                        style={{
                          position: 'absolute',
                          top: -6,
                          right: -6,
                          width: 20,
                          height: 20,
                          borderRadius: '50%',
                          border: 'none',
                          background: '#ef4444',
                          color: '#fff',
                          fontSize: 12,
                          cursor: 'pointer',
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <label
                    style={{
                      width: 78,
                      height: 78,
                      borderRadius: 10,
                      border: '1.5px dashed #94a3b8',
                      background: '#f0f9ff',
                      display: 'grid',
                      placeItems: 'center',
                      cursor: 'pointer',
                      color: '#0891b2',
                    }}
                    title="Add item gallery image"
                  >
                    <ImagePlus size={24} />
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const cropped = await cropImageTo500x500(file);
                        setGalleryImages((prev) => [...prev, cropped]);
                        if (!thumbnail500) setThumbnail500(cropped);
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">
                  Item thumbnail <span style={{ color: '#ef4444' }}>* ( Ratio 1:1 )</span>
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  {thumbnail500 ? (
                    <img
                      src={thumbnail500}
                      alt="Item thumbnail"
                      style={{ width: 84, height: 84, borderRadius: 10, objectFit: 'cover', border: '1.5px solid #0891b2' }}
                    />
                  ) : (
                    <div
                      style={{
                        width: 84,
                        height: 84,
                        borderRadius: 10,
                        background: '#f0f9ff',
                        border: '1.5px dashed #cbd5e1',
                        display: 'grid',
                        placeItems: 'center',
                        color: '#94a3b8',
                      }}
                    >
                      <ImagePlus size={24} />
                    </div>
                  )}
                  <div style={{ flex: 1, minWidth: 180 }}>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setCropping(true);
                        try {
                          setThumbnail500(await cropImageTo500x500(file));
                        } finally {
                          setCropping(false);
                        }
                      }}
                    />
                    <input
                      type="url"
                      className="form-input"
                      style={{ marginTop: 6, padding: '6px 10px', fontSize: 12 }}
                      placeholder="Or paste image URL (https://...)"
                      value={thumbnail500}
                      onChange={(e) => setThumbnail500(e.target.value)}
                    />
                    {cropping && <div style={{ fontSize: 11, color: '#0284c7', marginTop: 4 }}>Auto-cropping 1:1 (500×500)...</div>}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* CARD 3: Item Details (Screenshot 3 Layout) */}
          <div className="panel-card">
            <h3 style={{ marginBottom: 14, fontSize: 15, fontWeight: 800 }}>Item Details</h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginBottom: 12 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Select Shop / Store *</label>
                <select
                  className="form-input"
                  value={shopId}
                  onChange={(e) => setShopId(e.target.value)}
                  required
                >
                  {shops.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.zone})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Category *</label>
                <select
                  className="form-input"
                  value={catId}
                  onChange={(e) => {
                    setCatId(e.target.value);
                    setSubCategory('');
                  }}
                >
                  {foodCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.icon} {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Sub category</label>
                <input
                  type="text"
                  className="form-input"
                  list="item-subcat-list"
                  placeholder="---Select or type---"
                  value={subCategory}
                  onChange={(e) => setSubCategory(e.target.value)}
                />
                <datalist id="item-subcat-list">
                  {availableSubCats.map((sc) => (
                    <option key={sc} value={sc} />
                  ))}
                </datalist>
              </div>
            </div>

            {/* Quick Clickable Existing Categories Pills */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
              {foodCategories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`nav-btn ${catId === c.id ? 'active' : ''}`}
                  style={{ fontSize: 11.5, padding: '4px 10px', borderRadius: 999 }}
                  onClick={() => {
                    setCatId(c.id);
                    setSubCategory('');
                  }}
                >
                  {c.icon} {c.name}
                </button>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 12 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Item type</label>
                <select
                  className="form-input"
                  value={itemType}
                  onChange={(e) => setItemType(e.target.value)}
                >
                  <option value="Non veg">Non veg</option>
                  <option value="Veg">Veg</option>
                  <option value="Vegan">Vegan</option>
                  <option value="Halal">Halal</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Price (€) *</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  className="form-input"
                  value={isTwoEuro ? '2.00' : basePrice}
                  onChange={(e) => setBasePrice(e.target.value)}
                  disabled={isTwoEuro}
                  required={!isTwoEuro}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Discount type</label>
                <select
                  className="form-input"
                  value={offerType}
                  onChange={(e) => setOfferType(e.target.value)}
                >
                  <option value="percentage">Percent (%)</option>
                  <option value="amount">Amount (€)</option>
                  <option value="none">None</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Discount</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max={offerType === 'percentage' ? '95' : undefined}
                  className="form-input"
                  value={offerValue}
                  onChange={(e) => setOfferValue(e.target.value)}
                  disabled={offerType === 'none'}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Maximum Purchase Quantity Limit</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  className="form-input"
                  placeholder="Ex: 10"
                  value={maxPurchaseLimit}
                  onChange={(e) => setMaxPurchaseLimit(e.target.value)}
                />
              </div>
            </div>

            {computedPricing.base > 0 && (
              <div
                style={{
                  background: '#f0f9ff',
                  border: '1px solid #bae6fd',
                  borderRadius: 10,
                  padding: '8px 12px',
                  fontSize: 12.5,
                  marginBottom: 12,
                }}
              >
                Selling Price: <b>€{computedPricing.final.toFixed(2)}</b>
                {computedPricing.discountAmt > 0 && (
                  <span>
                    {' '}
                    (<s>€{computedPricing.base.toFixed(2)}</s> • Save €{computedPricing.discountAmt.toFixed(2)})
                  </span>
                )}
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
              <label
                className="perm-check"
                style={{
                  background: isSignature ? '#fef3c7' : '#f8fafc',
                  border: `1px solid ${isSignature ? '#f59e0b' : '#e2e8f0'}`,
                  padding: '6px 12px',
                  borderRadius: 10,
                  fontWeight: 800,
                }}
              >
                <input
                  type="checkbox"
                  checked={isSignature}
                  onChange={(e) => setIsSignature(e.target.checked)}
                />
                <Star size={14} color={isSignature ? '#d97706' : '#64748b'} />
                Signature Product (Top of Shop Menu)
              </label>

              <label className="perm-check">
                <input
                  type="checkbox"
                  checked={isRecommended}
                  onChange={(e) => setIsRecommended(e.target.checked)}
                />
                Recommended
              </label>

              <label
                className="perm-check"
                style={{
                  background: isSpecialOffer ? '#ffedd5' : '#f8fafc',
                  border: `1px solid ${isSpecialOffer ? '#f97316' : '#e2e8f0'}`,
                  padding: '6px 12px',
                  borderRadius: 10,
                  fontWeight: 800,
                }}
              >
                <input
                  type="checkbox"
                  checked={isSpecialOffer}
                  onChange={(e) => setIsSpecialOffer(e.target.checked)}
                />
                Special Offer
              </label>

              <label className="perm-check">
                <input
                  type="checkbox"
                  checked={isPopular}
                  onChange={(e) => setIsPopular(e.target.checked)}
                />
                Popular Badge
              </label>

              <label className="perm-check">
                <input
                  type="checkbox"
                  checked={isTwoEuro}
                  onChange={(e) => setIsTwoEuro(e.target.checked)}
                />
                €2 Deal
              </label>

              <label className="perm-check">
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                />
                In Stock
              </label>
            </div>
          </div>

          {/* CARD 4: Food Variations (Screenshot 3 Layout) */}
          <div className="panel-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Layers size={16} color="#0891b2" /> Food Variations
              </h3>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="nav-btn"
                  style={{ fontSize: 12 }}
                  onClick={() =>
                    addNewVariation({
                      id: `var-portions-${Date.now()}`,
                      name: 'Portion Size',
                      multiSelect: false,
                      required: true,
                      options: [
                        { id: `vo-q-${Date.now()}`, label: 'Quarter', price: 7.5 },
                        { id: `vo-h-${Date.now()}`, label: 'Half', price: 11.5 },
                        { id: `vo-f-${Date.now()}`, label: 'Full', price: 18.5 },
                      ],
                    })
                  }
                >
                  + Portions Preset
                </button>
                <button
                  type="button"
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#0891b2',
                    fontWeight: 800,
                    fontSize: 13.5,
                    cursor: 'pointer',
                  }}
                  onClick={() => addNewVariation()}
                >
                  Add new variation +
                </button>
              </div>
            </div>

            {variations.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '22px 12px', color: '#94a3b8', fontSize: 13 }}>
                <div style={{ fontSize: 22, marginBottom: 4 }}>⊞</div>
                No variation added
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                {variations.map((vg, vi) => (
                  <div
                    key={vg.id || vi}
                    style={{ border: '1px solid #cbd5e1', borderRadius: 12, padding: 12, display: 'grid', gap: 10 }}
                  >
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto', gap: 8, alignItems: 'center' }}>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Variation Name (e.g. Size, Crust, Portion)"
                        value={vg.name}
                        onChange={(e) =>
                          setVariations((prev) =>
                            prev.map((v, idx) => (idx === vi ? { ...v, name: e.target.value } : v))
                          )
                        }
                      />
                      <label className="perm-check" style={{ fontSize: 12 }}>
                        <input
                          type="checkbox"
                          checked={Boolean(vg.required)}
                          onChange={(e) =>
                            setVariations((prev) =>
                              prev.map((v, idx) => (idx === vi ? { ...v, required: e.target.checked } : v))
                            )
                          }
                        />
                        Required
                      </label>
                      <label className="perm-check" style={{ fontSize: 12 }}>
                        <input
                          type="checkbox"
                          checked={Boolean(vg.multiSelect)}
                          onChange={(e) =>
                            setVariations((prev) =>
                              prev.map((v, idx) => (idx === vi ? { ...v, multiSelect: e.target.checked } : v))
                            )
                          }
                        />
                        Multiple
                      </label>
                      <button
                        type="button"
                        className="danger-btn"
                        style={{ padding: '5px 8px' }}
                        onClick={() => setVariations((prev) => prev.filter((_, idx) => idx !== vi))}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>

                    {(vg.options || []).map((opt, oi) => (
                      <div key={opt.id || oi} style={{ display: 'grid', gridTemplateColumns: '1fr 120px auto', gap: 8 }}>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="Option Name (e.g. Half, Large, Thin Crust)"
                          value={opt.label}
                          onChange={(e) =>
                            setVariations((prev) =>
                              prev.map((v, idx) =>
                                idx === vi
                                  ? {
                                      ...v,
                                      options: v.options.map((o, j) =>
                                        j === oi ? { ...o, label: e.target.value } : o
                                      ),
                                    }
                                  : v
                              )
                            )
                          }
                        />
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          className="form-input"
                          placeholder="Price (€)"
                          value={opt.price}
                          onChange={(e) =>
                            setVariations((prev) =>
                              prev.map((v, idx) =>
                                idx === vi
                                  ? {
                                      ...v,
                                      options: v.options.map((o, j) =>
                                        j === oi ? { ...o, price: Number(e.target.value || 0) } : o
                                      ),
                                    }
                                  : v
                              )
                            )
                          }
                        />
                        <button
                          type="button"
                          className="nav-btn"
                          style={{ color: '#dc2626' }}
                          onClick={() =>
                            setVariations((prev) =>
                              prev.map((v, idx) =>
                                idx === vi
                                  ? { ...v, options: v.options.filter((_, j) => j !== oi) }
                                  : v
                              )
                            )
                          }
                        >
                          ×
                        </button>
                      </div>
                    ))}

                    <div>
                      <button
                        type="button"
                        className="nav-btn"
                        style={{ fontSize: 12, padding: '4px 10px' }}
                        onClick={() =>
                          setVariations((prev) =>
                            prev.map((v, idx) =>
                              idx === vi
                                ? {
                                    ...v,
                                    options: [
                                      ...(v.options || []),
                                      { id: `vo-${Date.now()}`, label: '', price: 0 },
                                    ],
                                  }
                                : v
                            )
                          )
                        }
                      >
                        + Add Option
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* CARD 5: Addons (Screenshot 3 & 4 Layout) */}
          <div className="panel-card">
            <h3 style={{ marginBottom: 10, fontSize: 15, fontWeight: 800 }}>
              <Sparkles size={15} color="#0891b2" style={{ verticalAlign: '-2px', marginRight: 6 }} />
              Addons & Customer Suggestions
            </h3>
            <div className="form-group" style={{ marginBottom: 10 }}>
              <label className="form-label">Dietary / Combo Highlight Note</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Halal • * SUPER DEAL! * French Fries + Soft Drink ONLY €4"
                value={dietaryNote}
                onChange={(e) => setDietaryNote(e.target.value)}
              />
            </div>
            <AddonGroupsEditor addonGroups={addonGroups} onChange={setAddonGroups} />
          </div>

          {/* CARD 6: Tags (Screenshot 4 Layout) */}
          <div className="panel-card">
            <h3 style={{ marginBottom: 10, fontSize: 15, fontWeight: 800 }}>
              <Tag size={15} color="#0891b2" style={{ verticalAlign: '-2px', marginRight: 6 }} />
              Tags
            </h3>
            <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
              <input
                type="text"
                className="form-input"
                placeholder="Search tags or type tag & click Add..."
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const clean = tagInput.trim();
                    if (clean && !tags.includes(clean)) {
                      setTags((p) => [...p, clean]);
                      setTagInput('');
                    }
                  }
                }}
              />
              <button
                type="button"
                className="nav-btn active"
                onClick={() => {
                  const clean = tagInput.trim();
                  if (clean && !tags.includes(clean)) {
                    setTags((p) => [...p, clean]);
                    setTagInput('');
                  }
                }}
              >
                + Add Tag
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {SUGGESTED_TAGS.map((st) => {
                const active = tags.includes(st);
                return (
                  <button
                    key={st}
                    type="button"
                    className={`nav-btn ${active ? 'active' : ''}`}
                    style={{ fontSize: 11.5, padding: '4px 10px', borderRadius: 999 }}
                    onClick={() =>
                      setTags((p) => (p.includes(st) ? p.filter((x) => x !== st) : [...p, st]))
                    }
                  >
                    {active ? '✓ ' : '+ '}
                    {st}
                  </button>
                );
              })}
              {tags
                .filter((tg) => !SUGGESTED_TAGS.includes(tg))
                .map((tg) => (
                  <span key={tg} className="status-badge open" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                    {tg}
                    <button
                      type="button"
                      onClick={() => setTags((p) => p.filter((x) => x !== tg))}
                      style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontWeight: 800 }}
                    >
                      ×
                    </button>
                  </span>
                ))}
            </div>
          </div>

          {/* CARD 7: Available Time Schedule (Screenshot 4 Layout) */}
          <div className="panel-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Clock size={15} color="#0891b2" /> Available Time Schedule
              </h3>
              <label className="perm-check">
                <input
                  type="checkbox"
                  checked={allDayAvailable}
                  onChange={(e) => setAllDayAvailable(e.target.checked)}
                />
                Available All Day
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Available time starts</label>
                <input
                  type="time"
                  className="form-input"
                  value={availableStart}
                  disabled={allDayAvailable}
                  onChange={(e) => setAvailableStart(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Available time ends</label>
                <input
                  type="time"
                  className="form-input"
                  value={availableEnd}
                  disabled={allDayAvailable}
                  onChange={(e) => setAvailableEnd(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Footer Buttons: Reset & Submit (Screenshot 4 Layout) */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap', paddingBottom: 12 }}>
            <button
              type="button"
              className="nav-btn"
              style={{ padding: '10px 22px', background: '#f1f5f9', borderColor: '#cbd5e1' }}
              onClick={resetForm}
            >
              <RotateCcw size={14} /> Reset
            </button>

            <button
              type="button"
              className="nav-btn"
              style={{ padding: '10px 18px' }}
              onClick={() => handleSaveFoodSubmit(null, true)}
            >
              Save to Pending List
            </button>

            <button
              type="submit"
              style={{
                border: 'none',
                borderRadius: 10,
                padding: '10px 28px',
                fontSize: 14,
                fontWeight: 800,
                background: '#0891b2',
                color: '#ffffff',
                cursor: 'pointer',
              }}
            >
              {editingId ? 'Update' : 'Submit'}
            </button>
          </div>
        </form>
      )}

      {/* ======================================================
          3. PENDING ITEM LIST (New Requests)
         ====================================================== */}
      {activeSubPage === 'new_request' && (
        <div className="panel-card">
          <h3 style={{ marginBottom: 8 }}>Pending Item List ({pendingRequests.length})</h3>
          <p className="section-subtitle" style={{ marginBottom: 14 }}>
            Review items saved for approval before they appear on customer menus.
          </p>
          {pendingRequests.length === 0 ? (
            <div className="otp-demo-box">No pending item requests right now.</div>
          ) : (
            pendingRequests.map((item) => (
              <div key={item.id} className="banner-list-item" style={{ alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      style={{ width: 52, height: 52, borderRadius: 10, objectFit: 'cover' }}
                    />
                  ) : (
                    <span style={{ fontSize: 28 }}>{item.emoji || '🍽️'}</span>
                  )}
                  <div>
                    <b>{item.name}</b> — €{Number(item.price || 0).toFixed(2)}
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      {item.restaurant} • {item.category} • {item.itemType || 'Non veg'}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ padding: '6px 12px', fontSize: 12 }}
                    onClick={() => {
                      onUpdateFoodItem?.(item.id, { approvalStatus: 'approved', isAvailable: true });
                      flashMsg(`Approved "${item.name}"!`);
                    }}
                  >
                    <CheckCircle2 size={14} /> Approve Live
                  </button>
                  <button
                    type="button"
                    className="nav-btn"
                    style={{ padding: '6px 12px', fontSize: 12 }}
                    onClick={() => startEditItem(item)}
                  >
                    <Edit2 size={14} /> Edit
                  </button>
                  <button
                    type="button"
                    className="danger-btn"
                    style={{ padding: '6px 12px', fontSize: 12 }}
                    onClick={() => setConfirmDeleteItem(item)}
                  >
                    <XCircle size={14} /> Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ======================================================
          4. PRODUCT GALLERY
         ====================================================== */}
      {activeSubPage === 'gallery' && (
        <div className="panel-card">
          <h3 style={{ marginBottom: 12 }}>Product Gallery ({foodItems.filter((f) => f.image).length} Photos)</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))', gap: 14 }}>
            {foodItems
              .filter((f) => f.image)
              .map((item) => (
                <div key={item.id} className="detail-subcard" style={{ padding: 10, display: 'grid', gap: 8 }}>
                  <img
                    src={item.image}
                    alt={item.name}
                    style={{ width: '100%', height: 130, borderRadius: 10, objectFit: 'cover' }}
                  />
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 13.5 }}>{item.name}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>
                      {item.restaurant} • €{Number(item.price || 0).toFixed(2)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="nav-btn"
                      style={{ fontSize: 11, padding: '4px 8px', flex: 1 }}
                      onClick={() => startEditItem(item)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="nav-btn active"
                      style={{ fontSize: 11, padding: '4px 8px', flex: 1 }}
                      onClick={() => {
                        resetForm();
                        setThumbnail500(item.image);
                        onChangeSubPage?.('add_new');
                        flashMsg(`Using photo from "${item.name}".`);
                      }}
                    >
                      Use Photo
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* ======================================================
          5. BULK IMPORT
         ====================================================== */}
      {activeSubPage === 'import' && (
        <div className="panel-card" style={{ maxWidth: 820 }}>
          <h3 style={{ marginBottom: 8 }}>
            <Upload size={17} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Bulk Import Items (CSV or JSON)
          </h3>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
            <button
              type="button"
              className="nav-btn"
              onClick={() => {
                const sample = [
                  'name,restaurant,category,subCategory,itemType,description,price,offerType,offerValue,isSignature,isRecommended,tags,availableStart,availableEnd',
                  'Fried Wings 2 Pc,Spice Hub Kitchen,Biryani,Starters,Non veg,Crispy seasoned chicken wings,8.50,percentage,10,true,true,Crispy|Bestseller,11:00,23:00',
                ].join('\n');
                downloadFile(sample, 'zu-items-import-template.csv', 'text/csv;charset=utf-8;');
              }}
            >
              <Download size={14} /> Download Sample CSV
            </button>

            <label className="nav-btn">
              Upload CSV / JSON File
              <input
                type="file"
                accept=".csv,.json,.txt"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') setImportText(reader.result);
                  };
                  reader.readAsText(file);
                }}
              />
            </label>
          </div>

          <div className="form-group">
            <label className="form-label">Default Shop</label>
            <select
              className="form-input"
              value={importDefaultShopId}
              onChange={(e) => setImportDefaultShopId(e.target.value)}
            >
              {shops.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">CSV or JSON Data</label>
            <textarea
              rows={8}
              className="form-input"
              placeholder="Paste CSV or JSON rows here..."
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
            />
          </div>

          <button type="button" className="btn-primary" onClick={handleImportSubmit}>
            <Upload size={15} /> Import Items
          </button>
        </div>
      )}

      {/* ======================================================
          6. BULK EXPORT
         ====================================================== */}
      {activeSubPage === 'export' && (
        <div className="panel-card" style={{ maxWidth: 820 }}>
          <h3 style={{ marginBottom: 8 }}>
            <Download size={17} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Bulk Export Items ({foodItems.length})
          </h3>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
            <button
              type="button"
              className="btn-primary"
              onClick={() =>
                downloadFile(
                  buildExportCsv(),
                  `zu-items-export-${new Date().toISOString().slice(0, 10)}.csv`,
                  'text/csv;charset=utf-8;'
                )
              }
            >
              <Download size={15} /> Export Items (.CSV)
            </button>

            <button
              type="button"
              className="nav-btn active"
              onClick={() =>
                downloadFile(
                  JSON.stringify(foodItems, null, 2),
                  `zu-items-export-${new Date().toISOString().slice(0, 10)}.json`,
                  'application/json'
                )
              }
            >
              <Download size={15} /> Export Full Data (.JSON)
            </button>
          </div>
          <div className="otp-demo-box">
            <b>Catalog Summary:</b> {approvedList.length} Live • {pendingRequests.length} Pending •{' '}
            {foodItems.filter((f) => f.isRecommended).length} Recommended •{' '}
            {foodItems.filter((f) => f.isSignature).length} Signature
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteItem && (
        <div className="modal-backdrop" onClick={() => setConfirmDeleteItem(null)} style={{ zIndex: 120 }}>
          <div className="auth-card" style={{ maxWidth: 410 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginBottom: 8 }}>Delete Item?</h3>
            <p className="section-subtitle" style={{ marginBottom: 16 }}>
              Remove <b>{confirmDeleteItem.name}</b> from <b>{confirmDeleteItem.restaurant}</b>?
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button type="button" className="btn-secondary" onClick={() => setConfirmDeleteItem(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="danger-btn"
                onClick={() => {
                  onDeleteFoodItem?.(confirmDeleteItem.id);
                  setConfirmDeleteItem(null);
                  flashMsg(`Deleted "${confirmDeleteItem.name}".`);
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
