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
} from 'lucide-react';
import { cropImageTo500x500 } from '../../shared/services/imageCrop';
import AddonGroupsEditor, { sanitizeAddonGroups } from './AddonGroupsEditor';

export const FOOD_SUB_PAGES = [
  { id: 'list', label: 'List' },
  { id: 'new_request', label: 'New Request' },
  { id: 'add_new', label: 'Add New' },
  { id: 'import', label: 'Import' },
  { id: 'export', label: 'Export' },
];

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
  const [search, setSearch] = useState('');
  const [filterShopId, setFilterShopId] = useState('all');
  const [filterCatId, setFilterCatId] = useState('all');
  const [filterFlag, setFilterFlag] = useState('all'); // 'all' | 'signature' | 'available' | 'out_of_stock'
  const [confirmDeleteItem, setConfirmDeleteItem] = useState(null);
  const [feedback, setFeedback] = useState('');

  // Add / Edit Product Form State
  const [editingId, setEditingId] = useState(null);
  const [foodName, setFoodName] = useState('');
  const [shopId, setShopId] = useState(shops[0]?.id || '');
  const [description, setDescription] = useState('');
  const [catId, setCatId] = useState(foodCategories[0]?.id || '');
  const [subCategory, setSubCategory] = useState('');
  const [basePrice, setBasePrice] = useState('');
  const [offerType, setOfferType] = useState('none'); // 'none' | 'percentage' | 'amount'
  const [offerValue, setOfferValue] = useState('');
  const [isSignature, setIsSignature] = useState(false);
  const [isTwoEuro, setIsTwoEuro] = useState(false);
  const [isAvailable, setIsAvailable] = useState(true);
  const [emoji, setEmoji] = useState('🍽️');
  const [image500, setImage500] = useState('');
  const [cropping, setCropping] = useState(false);
  const [allDayAvailable, setAllDayAvailable] = useState(true);
  const [availableStart, setAvailableStart] = useState('09:00');
  const [availableEnd, setAvailableEnd] = useState('23:00');
  const [enablePortions, setEnablePortions] = useState(false);
  const [quarterPrice, setQuarterPrice] = useState('');
  const [halfPrice, setHalfPrice] = useState('');
  const [fullPrice, setFullPrice] = useState('');
  const [dietaryNote, setDietaryNote] = useState('');
  const [isPopular, setIsPopular] = useState(false);
  const [addonGroups, setAddonGroups] = useState([]);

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

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return approvedList.filter((item) => {
      if (filterShopId !== 'all' && item.shopId !== filterShopId) return false;
      if (filterCatId !== 'all' && item.foodCategoryId !== filterCatId) return false;
      if (filterFlag === 'signature' && !item.isSignature) return false;
      if (filterFlag === 'available' && item.isAvailable === false) return false;
      if (filterFlag === 'out_of_stock' && item.isAvailable !== false) return false;
      if (!q) return true;
      return (
        (item.name || '').toLowerCase().includes(q) ||
        (item.restaurant || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q) ||
        (item.subCategory || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q)
      );
    });
  }, [approvedList, search, filterShopId, filterCatId, filterFlag]);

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
    setEditingId(null);
    setFoodName('');
    setShopId(shops[0]?.id || '');
    setDescription('');
    setCatId(foodCategories[0]?.id || '');
    setSubCategory('');
    setBasePrice('');
    setOfferType('none');
    setOfferValue('');
    setIsSignature(false);
    setIsTwoEuro(false);
    setIsAvailable(true);
    setEmoji('🍽️');
    setImage500('');
    setAllDayAvailable(true);
    setAvailableStart('09:00');
    setAvailableEnd('23:00');
    setEnablePortions(false);
    setQuarterPrice('');
    setHalfPrice('');
    setFullPrice('');
    setDietaryNote('');
    setIsPopular(false);
    setAddonGroups([]);
  };

  const startEditItem = (item) => {
    setEditingId(item.id);
    setFoodName(item.name || '');
    setShopId(item.shopId || shops[0]?.id || '');
    setDescription(item.description || '');
    setCatId(item.foodCategoryId || foodCategories[0]?.id || '');
    setSubCategory(item.subCategory || '');
    const orig = Number(item.originalPrice || item.price || 0);
    setBasePrice(orig > 0 ? String(orig) : '');
    setOfferType(item.offerType || 'none');
    setOfferValue(item.offerValue ? String(item.offerValue) : '');
    setIsSignature(Boolean(item.isSignature));
    setIsTwoEuro(Boolean(item.isTwoEuro));
    setIsAvailable(item.isAvailable !== false);
    setEmoji(item.emoji || '🍽️');
    setImage500(item.image || '');
    const hasTime = Boolean(item.availableStart && item.availableEnd);
    setAllDayAvailable(!hasTime);
    setAvailableStart(item.availableStart || '09:00');
    setAvailableEnd(item.availableEnd || '23:00');
    const q = item.variants?.find((v) => v.label.toLowerCase() === 'quarter');
    const h = item.variants?.find((v) => v.label.toLowerCase() === 'half');
    const f = item.variants?.find((v) => v.label.toLowerCase() === 'full');
    if (q || h || f) {
      setEnablePortions(true);
      setQuarterPrice(q ? String(q.price) : '');
      setHalfPrice(h ? String(h.price) : '');
      setFullPrice(f ? String(f.price) : '');
    } else {
      setEnablePortions(false);
      setQuarterPrice('');
      setHalfPrice('');
      setFullPrice('');
    }
    setDietaryNote(item.dietaryNote || '');
    setIsPopular(Boolean(item.isPopular));
    setAddonGroups(Array.isArray(item.addonGroups) ? item.addonGroups : []);
    onChangeSubPage?.('add_new');
  };

  const handleSaveFoodSubmit = (e, submitAsPending = false) => {
    if (e) e.preventDefault();
    if (!foodName.trim()) {
      alert('Please enter a Food Name.');
      return;
    }
    const targetShop = shops.find((s) => s.id === shopId) || shops[0];
    if (!targetShop) {
      alert('Please select a Shop.');
      return;
    }
    if (computedPricing.final <= 0) {
      alert('Please enter a valid Base Price greater than 0.');
      return;
    }

    const catObj = foodCategories.find((c) => c.id === catId) || foodCategories[0];
    const variants = [];
    if (enablePortions) {
      if (Number(quarterPrice) > 0) variants.push({ label: 'Quarter', price: Number(quarterPrice) });
      if (Number(halfPrice) > 0) variants.push({ label: 'Half', price: Number(halfPrice) });
      if (Number(fullPrice) > 0) variants.push({ label: 'Full', price: Number(fullPrice) });
    }

    const payload = {
      name: foodName.trim(),
      shopId: targetShop.id,
      restaurant: targetShop.name,
      description: description.trim(),
      foodCategoryId: catObj?.id || catId,
      category: catObj?.name || 'Special',
      subCategory: subCategory.trim(),
      price: computedPricing.final,
      originalPrice:
        offerType !== 'none' && Number(offerValue || 0) > 0 ? computedPricing.base : undefined,
      offerType: offerType !== 'none' && Number(offerValue || 0) > 0 ? offerType : 'none',
      offerValue: offerType !== 'none' && Number(offerValue || 0) > 0 ? Number(offerValue) : 0,
      isSignature,
      emoji: emoji || '🍽️',
      isTwoEuro: isTwoEuro || computedPricing.final === 2,
      isAvailable,
      image: image500 || undefined,
      availableStart: allDayAvailable ? '' : availableStart,
      availableEnd: allDayAvailable ? '' : availableEnd,
      variants: variants.length > 0 ? variants : undefined,
      dietaryNote: dietaryNote.trim(),
      isPopular,
      addonGroups: sanitizeAddonGroups(addonGroups),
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
          ? `"${payload.name}" added to New Request queue for review.`
          : `"${payload.name}" published live to ${targetShop.name}!`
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
      'shopId',
      'restaurant',
      'category',
      'foodCategoryId',
      'subCategory',
      'description',
      'price',
      'originalPrice',
      'offerType',
      'offerValue',
      'isSignature',
      'availableStart',
      'availableEnd',
      'isAvailable',
    ];
    const escapeCell = (val) => {
      const s = String(val ?? '');
      if (s.includes(',') || s.includes('"') || s.includes('\n')) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };
    const rows = foodItems.map((item) =>
      [
        item.id,
        item.name,
        item.shopId,
        item.restaurant,
        item.category,
        item.foodCategoryId,
        item.subCategory || '',
        item.description || '',
        Number(item.price || 0).toFixed(2),
        item.originalPrice ? Number(item.originalPrice).toFixed(2) : '',
        item.offerType || 'none',
        item.offerValue || 0,
        Boolean(item.isSignature),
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
        alert('No valid food rows found. Paste CSV (with header row) or JSON array.');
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
          description: String(row.description || '').trim(),
          price,
          originalPrice: row.originalPrice ? Number(row.originalPrice) : undefined,
          offerType: row.offerType || 'none',
          offerValue: Number(row.offerValue || 0),
          isSignature: String(row.isSignature).toLowerCase() === 'true',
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

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
          marginBottom: 14,
        }}
      >
        <div>
          <h1 className="sb-page-heading" style={{ marginBottom: 4 }}>
            <UtensilsCrossed size={22} style={{ verticalAlign: 'middle', marginRight: 8 }} />
            Food Management
          </h1>
          <p className="section-subtitle">
            Manage all food products, new item requests, full-detail creation, signature items, offers & bulk import/export.
          </p>
        </div>
        {canAddFood && activeSubPage !== 'add_new' && (
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              resetForm();
              onChangeSubPage?.('add_new');
            }}
          >
            <PlusCircle size={16} /> Add New Food
          </button>
        )}
      </div>

      {/* Top Sub-page Pills (mirrors Sidebar sub-menu) */}
      <div className="subtab-bar" style={{ marginBottom: 16 }}>
        {FOOD_SUB_PAGES.map((sp) => {
          const count =
            sp.id === 'list'
              ? approvedList.length
              : sp.id === 'new_request'
              ? pendingRequests.length
              : null;
          return (
            <button
              key={sp.id}
              type="button"
              className={`nav-btn ${activeSubPage === sp.id ? 'active' : ''}`}
              onClick={() => {
                if (sp.id !== 'add_new') setEditingId(null);
                onChangeSubPage?.(sp.id);
              }}
            >
              {sp.label}
              {count !== null ? ` (${count})` : ''}
            </button>
          );
        })}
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
          }}
        >
          ✓ {feedback}
        </div>
      )}

      {/* ======================================================
          1. FOOD LIST
         ====================================================== */}
      {activeSubPage === 'list' && (
        <div className="panel-card">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 10,
              marginBottom: 14,
            }}
          >
            <div style={{ position: 'relative' }}>
              <Search
                size={15}
                style={{ position: 'absolute', left: 10, top: 11, color: '#64748b' }}
              />
              <input
                type="text"
                className="form-input"
                style={{ paddingLeft: 32 }}
                placeholder="Search food name, shop, description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="form-input"
              value={filterShopId}
              onChange={(e) => setFilterShopId(e.target.value)}
            >
              <option value="all">All Shops ({shops.length})</option>
              {shops.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              className="form-input"
              value={filterCatId}
              onChange={(e) => setFilterCatId(e.target.value)}
            >
              <option value="all">All Categories ({foodCategories.length})</option>
              {foodCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.name}
                </option>
              ))}
            </select>

            <select
              className="form-input"
              value={filterFlag}
              onChange={(e) => setFilterFlag(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="signature">Signature Products Only ★</option>
              <option value="available">Available In Stock</option>
              <option value="out_of_stock">Out of Stock</option>
            </select>
          </div>

          {filteredList.length === 0 ? (
            <p className="section-subtitle">No food items match the current filters.</p>
          ) : (
            filteredList.map((item) => (
              <div
                key={item.id}
                className="banner-list-item"
                style={{ alignItems: 'flex-start', gap: 12 }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flex: 1 }}>
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: 12,
                        objectFit: 'cover',
                        flexShrink: 0,
                      }}
                    />
                  ) : (
                    <span style={{ fontSize: 32, lineHeight: '52px' }}>{item.emoji || '🍽️'}</span>
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <b style={{ fontSize: 15 }}>{item.name}</b>
                      <span style={{ color: '#0284c7', fontWeight: 800 }}>
                        €{Number(item.price || 0).toFixed(2)}
                      </span>
                      {item.originalPrice && Number(item.originalPrice) > Number(item.price) && (
                        <span
                          style={{
                            textDecoration: 'line-through',
                            color: '#94a3b8',
                            fontSize: 12,
                          }}
                        >
                          €{Number(item.originalPrice).toFixed(2)}
                        </span>
                      )}
                      {item.offerType === 'percentage' && Number(item.offerValue) > 0 && (
                        <span className="status-badge open">{item.offerValue}% OFF</span>
                      )}
                      {item.offerType === 'amount' && Number(item.offerValue) > 0 && (
                        <span className="status-badge open">-€{Number(item.offerValue).toFixed(2)}</span>
                      )}
                      {item.isSignature && (
                        <span
                          className="status-badge"
                          style={{ background: '#fef3c7', color: '#b45309' }}
                        >
                          ★ Signature Product
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                      <b>{item.restaurant}</b> • {item.category}
                      {item.subCategory ? ` › ${item.subCategory}` : ''}
                      {item.availableStart && item.availableEnd
                        ? ` • 🕒 ${item.availableStart}–${item.availableEnd}`
                        : ' • All Day'}
                    </div>
                    {item.description && (
                      <div style={{ fontSize: 12, color: '#475569', marginTop: 3 }}>
                        {item.description}
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  {onToggleFoodAvailable && (
                    <button
                      type="button"
                      className={item.isAvailable === false ? 'danger-btn' : 'nav-btn active'}
                      style={{ padding: '5px 10px', fontSize: 12 }}
                      onClick={() => onToggleFoodAvailable(item.id)}
                    >
                      {item.isAvailable === false ? 'Out of Stock' : 'Available'}
                    </button>
                  )}

                  {canAddFood && onUpdateFoodItem && (
                    <button
                      type="button"
                      className={`nav-btn ${item.isSignature ? 'active' : ''}`}
                      style={{ padding: '5px 10px', fontSize: 12 }}
                      onClick={() =>
                        onUpdateFoodItem(item.id, { isSignature: !item.isSignature })
                      }
                      title="Toggle Signature Product"
                    >
                      ★ {item.isSignature ? 'Signature' : 'Mark Sig'}
                    </button>
                  )}

                  {canAddFood && (
                    <button
                      type="button"
                      className="nav-btn"
                      style={{ padding: '5px 10px', fontSize: 12 }}
                      onClick={() => startEditItem(item)}
                    >
                      <Edit2 size={13} /> Edit
                    </button>
                  )}

                  {canAddFood && (
                    <label className="nav-btn" style={{ padding: '5px 10px', fontSize: 12 }}>
                      500×500 Photo
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const cropped = await cropImageTo500x500(file);
                          onUpdateFoodImage?.(item.id, cropped);
                        }}
                      />
                    </label>
                  )}

                  {onDeleteFoodItem && canAddFood && (
                    <button
                      type="button"
                      className="danger-btn"
                      style={{ padding: '5px 10px', fontSize: 12 }}
                      onClick={() => setConfirmDeleteItem(item)}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ======================================================
          2. NEW REQUEST (PENDING PRODUCT APPROVALS)
         ====================================================== */}
      {activeSubPage === 'new_request' && (
        <div className="panel-card">
          <h3 style={{ marginBottom: 8 }}>
            New Food Product Requests ({pendingRequests.length})
          </h3>
          <p className="section-subtitle" style={{ marginBottom: 14 }}>
            Items submitted by restaurants or saved as pending requests appear here before going live on customer menus.
          </p>

          {pendingRequests.length === 0 ? (
            <div className="otp-demo-box">
              No pending new food requests right now. When adding a food item, you can choose{' '}
              <b>Submit as New Request</b> to queue items here for review.
            </div>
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
                    <b>{item.name}</b> — €{Number(item.price || 0).toFixed(2)}{' '}
                    {item.isSignature && (
                      <span
                        className="status-badge"
                        style={{ background: '#fef3c7', color: '#b45309' }}
                      >
                        ★ Signature
                      </span>
                    )}
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      Shop: <b>{item.restaurant}</b> • Category: {item.category}
                      {item.subCategory ? ` › ${item.subCategory}` : ''}
                    </div>
                    {item.description && (
                      <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
                        {item.description}
                      </div>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ padding: '6px 12px', fontSize: 12 }}
                    onClick={() => {
                      onUpdateFoodItem?.(item.id, {
                        approvalStatus: 'approved',
                        isAvailable: true,
                      });
                      flashMsg(`Approved "${item.name}" — now LIVE in ${item.restaurant}!`);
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
                    <XCircle size={14} /> Reject & Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ======================================================
          3. ADD NEW / EDIT FOOD PRODUCT FORM
         ====================================================== */}
      {activeSubPage === 'add_new' && (
        <div className="panel-card" style={{ maxWidth: 880 }}>
          <h3 style={{ marginBottom: 4 }}>
            {editingId ? `Edit Food Item` : 'Add New Food Product'}
          </h3>
          <p className="section-subtitle" style={{ marginBottom: 16 }}>
            Configure food details, shop assignment, percentage/amount offer, Signature status, category, pricing, and available time slot.
          </p>

          <form onSubmit={(e) => handleSaveFoodSubmit(e, false)} style={{ display: 'grid', gap: 14 }}>
            {/* Food Name + Select Shop */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Food Name *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Royal Peri-Peri Chicken Mandhi"
                  value={foodName}
                  onChange={(e) => setFoodName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Select Shop / Restaurant *</label>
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
            </div>

            {/* Food Description */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Food Description</label>
              <textarea
                rows={2}
                className="form-input"
                placeholder="Describe ingredients, portion size, spice level, or chef notes..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {/* Category Selection — shows ALL existing categories cleanly as chips + select */}
            <div
              className="otp-demo-box"
              style={{ marginBottom: 0, background: '#f8fafc', borderColor: '#cbd5e1' }}
            >
              <label className="form-label" style={{ marginBottom: 8 }}>
                Select Food Category * (All Existing Categories Shown Below: {foodCategories.length})
              </label>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                {foodCategories.map((c) => {
                  const active = catId === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      className={`nav-btn ${active ? 'active' : ''}`}
                      style={{
                        padding: '6px 12px',
                        fontSize: 12,
                        borderRadius: 999,
                      }}
                      onClick={() => {
                        setCatId(c.id);
                        setSubCategory('');
                      }}
                    >
                      {c.icon} {c.name}
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                <div>
                  <label className="form-label">Category Dropdown</label>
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

                <div>
                  <label className="form-label">Subcategory (Optional)</label>
                  <input
                    type="text"
                    className="form-input"
                    list="food-subcat-datalist"
                    placeholder="Select or type subcategory..."
                    value={subCategory}
                    onChange={(e) => setSubCategory(e.target.value)}
                  />
                  <datalist id="food-subcat-datalist">
                    {availableSubCats.map((sc) => (
                      <option key={sc} value={sc} />
                    ))}
                  </datalist>
                  {availableSubCats.length > 0 && (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                      {availableSubCats.map((sc) => (
                        <button
                          key={sc}
                          type="button"
                          className={`nav-btn ${subCategory === sc ? 'active' : ''}`}
                          style={{ padding: '2px 8px', fontSize: 11 }}
                          onClick={() => setSubCategory(subCategory === sc ? '' : sc)}
                        >
                          {sc}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Price & Offer Setup (Percentage or Amount wise) */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Base Price (€) *</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  className="form-input"
                  placeholder="e.g. 12.00"
                  value={isTwoEuro ? '2.00' : basePrice}
                  onChange={(e) => setBasePrice(e.target.value)}
                  disabled={isTwoEuro}
                  required={!isTwoEuro}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Offer Type</label>
                <select
                  className="form-input"
                  value={offerType}
                  onChange={(e) => setOfferType(e.target.value)}
                >
                  <option value="none">No Offer</option>
                  <option value="percentage">Percentage Wise (% OFF)</option>
                  <option value="amount">Amount Wise (€ OFF)</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">
                  {offerType === 'percentage'
                    ? 'Offer Percentage (%)'
                    : offerType === 'amount'
                    ? 'Discount Amount (€)'
                    : 'Offer Value'}
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max={offerType === 'percentage' ? '95' : undefined}
                  className="form-input"
                  placeholder={offerType === 'percentage' ? 'e.g. 20' : offerType === 'amount' ? 'e.g. 2.50' : '0'}
                  value={offerValue}
                  onChange={(e) => setOfferValue(e.target.value)}
                  disabled={offerType === 'none'}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Fallback Emoji</label>
                <input
                  type="text"
                  className="form-input"
                  value={emoji}
                  onChange={(e) => setEmoji(e.target.value)}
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
                  fontSize: 13,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <Tag size={15} color="#0284c7" />
                <span>
                  Customer Selling Price: <b>€{computedPricing.final.toFixed(2)}</b>
                  {computedPricing.discountAmt > 0 && (
                    <>
                      {' '}
                      (Original <s>€{computedPricing.base.toFixed(2)}</s> • Save €
                      {computedPricing.discountAmt.toFixed(2)})
                    </>
                  )}
                </span>
              </div>
            )}

            {/* Signature Product & Checkboxes */}
            <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'center' }}>
              <label
                className="perm-check"
                style={{
                  background: isSignature ? '#fef3c7' : '#f8fafc',
                  border: `1px solid ${isSignature ? '#f59e0b' : '#e2e8f0'}`,
                  padding: '8px 12px',
                  borderRadius: 10,
                  fontWeight: 800,
                  color: isSignature ? '#92400e' : '#334155',
                }}
              >
                <input
                  type="checkbox"
                  checked={isSignature}
                  onChange={(e) => setIsSignature(e.target.checked)}
                />
                <Star size={15} color={isSignature ? '#d97706' : '#64748b'} />
                Signature Product (Show at TOP when opening shop)
              </label>

              <label className="perm-check">
                <input
                  type="checkbox"
                  checked={isTwoEuro}
                  onChange={(e) => setIsTwoEuro(e.target.checked)}
                />
                Include in €2 Deal
              </label>

              <label className="perm-check">
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                />
                Available In Stock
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
                  checked={enablePortions}
                  onChange={(e) => setEnablePortions(e.target.checked)}
                />
                Portion Variants (Quarter / Half / Full)
              </label>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Dietary / Combo Highlight Note (Optional)</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Halal • * SUPER DEAL! * Fries + Soft Drink ONLY €4"
                value={dietaryNote}
                onChange={(e) => setDietaryNote(e.target.value)}
              />
            </div>

            <AddonGroupsEditor addonGroups={addonGroups} onChange={setAddonGroups} />

            {enablePortions && (
              <div className="otp-demo-box" style={{ marginBottom: 0 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                  <input
                    type="number"
                    step="0.1"
                    className="form-input"
                    placeholder="Quarter (€)"
                    value={quarterPrice}
                    onChange={(e) => setQuarterPrice(e.target.value)}
                  />
                  <input
                    type="number"
                    step="0.1"
                    className="form-input"
                    placeholder="Half (€)"
                    value={halfPrice}
                    onChange={(e) => setHalfPrice(e.target.value)}
                  />
                  <input
                    type="number"
                    step="0.1"
                    className="form-input"
                    placeholder="Full (€)"
                    value={fullPrice}
                    onChange={(e) => setFullPrice(e.target.value)}
                  />
                </div>
              </div>
            )}

            {/* Product Available Time */}
            <div className="otp-demo-box" style={{ marginBottom: 0 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                  marginBottom: allDayAvailable ? 0 : 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 13 }}>
                  <Clock size={15} color="#0284c7" /> Product Available Time
                </div>
                <label className="perm-check">
                  <input
                    type="checkbox"
                    checked={allDayAvailable}
                    onChange={(e) => setAllDayAvailable(e.target.checked)}
                  />
                  Available All Day
                </label>
              </div>
              {!allDayAvailable && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="form-label">Available From</label>
                    <input
                      type="time"
                      className="form-input"
                      value={availableStart}
                      onChange={(e) => setAvailableStart(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="form-label">Available To</label>
                    <input
                      type="time"
                      className="form-input"
                      value={availableEnd}
                      onChange={(e) => setAvailableEnd(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Image Upload */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Product Image (500×500 Auto-Crop Upload or URL)</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10, alignItems: 'center' }}>
                <input
                  type="url"
                  className="form-input"
                  placeholder="Optional image URL (https://...)"
                  value={image500}
                  onChange={(e) => setImage500(e.target.value)}
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setCropping(true);
                    try {
                      const cropped = await cropImageTo500x500(file);
                      setImage500(cropped);
                    } finally {
                      setCropping(false);
                    }
                  }}
                />
              </div>
              {cropping && <div style={{ fontSize: 12, color: '#0284c7', marginTop: 4 }}>Cropping to 500×500...</div>}
              {image500 && (
                <img
                  src={image500}
                  alt="Preview"
                  style={{ width: 84, height: 84, borderRadius: 12, objectFit: 'cover', marginTop: 8 }}
                />
              )}
            </div>

            {/* Submit Actions */}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 6 }}>
              <button type="submit" className="btn-primary">
                <PlusCircle size={16} />{' '}
                {editingId ? 'Update Food Product' : 'Submit & Publish Food Product'}
              </button>
              <button
                type="button"
                className="nav-btn"
                onClick={() => handleSaveFoodSubmit(null, true)}
              >
                Save to New Request Queue
              </button>
              {editingId && (
                <button
                  type="button"
                  className="nav-btn"
                  onClick={() => {
                    resetForm();
                    onChangeSubPage?.('list');
                  }}
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* ======================================================
          4. IMPORT FOOD ITEMS (CSV / JSON)
         ====================================================== */}
      {activeSubPage === 'import' && (
        <div className="panel-card" style={{ maxWidth: 820 }}>
          <h3 style={{ marginBottom: 8 }}>
            <Upload size={17} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Bulk Import Food Items (CSV or JSON)
          </h3>
          <p className="section-subtitle" style={{ marginBottom: 14 }}>
            Upload a `.csv` or `.json` file or paste rows below to import products in bulk.
          </p>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14, alignItems: 'center' }}>
            <button
              type="button"
              className="nav-btn"
              onClick={() => {
                const sample = [
                  'name,restaurant,category,subCategory,description,price,offerType,offerValue,isSignature,availableStart,availableEnd',
                  'Special Hyderabadi Dum Biryani,Spice Hub Kitchen,Biryani,Chicken Biryani,Aromatic basmati rice slow cooked in handi,12.50,percentage,15,true,11:30,23:00',
                  'Classic Ghee Roast Dosa,Malabar Express,South Indian,,Crispy golden dosa served with coconut chutney,7.50,none,0,false,07:30,11:30',
                ].join('\n');
                downloadFile(sample, 'zu-food-import-template.csv', 'text/csv;charset=utf-8;');
              }}
            >
              <Download size={14} /> Download Sample CSV Template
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
            <label className="form-label">Fallback Shop (when row omits shopId / restaurant)</label>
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
              placeholder="Paste CSV (with header row) or JSON array here..."
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
            />
          </div>

          <button type="button" className="btn-primary" onClick={handleImportSubmit}>
            <Upload size={15} /> Import Food Items
          </button>
        </div>
      )}

      {/* ======================================================
          5. EXPORT FOOD ITEMS
         ====================================================== */}
      {activeSubPage === 'export' && (
        <div className="panel-card" style={{ maxWidth: 820 }}>
          <h3 style={{ marginBottom: 8 }}>
            <Download size={17} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Export Food Catalog ({foodItems.length} items)
          </h3>
          <p className="section-subtitle" style={{ marginBottom: 14 }}>
            Download the complete food catalog including prices, offers, signature flags, categories, and availability windows.
          </p>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
            <button
              type="button"
              className="btn-primary"
              onClick={() =>
                downloadFile(
                  buildExportCsv(),
                  `zu-food-catalog-${new Date().toISOString().slice(0, 10)}.csv`,
                  'text/csv;charset=utf-8;'
                )
              }
            >
              <Download size={15} /> Export Food List (.CSV)
            </button>

            <button
              type="button"
              className="nav-btn active"
              onClick={() =>
                downloadFile(
                  JSON.stringify(foodItems, null, 2),
                  `zu-food-catalog-${new Date().toISOString().slice(0, 10)}.json`,
                  'application/json'
                )
              }
            >
              <Download size={15} /> Export Full Data (.JSON)
            </button>
          </div>

          <div className="otp-demo-box">
            <b>Catalog Summary:</b> {approvedList.length} Live Approved •{' '}
            {pendingRequests.length} Pending New Requests •{' '}
            {foodItems.filter((f) => f.isSignature).length} Signature Products •{' '}
            {foodItems.filter((f) => f.offerType && f.offerType !== 'none').length} Active Offers
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteItem && (
        <div className="modal-backdrop" onClick={() => setConfirmDeleteItem(null)}>
          <div className="modal-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginBottom: 8 }}>Delete Food Product?</h3>
            <p className="section-subtitle" style={{ marginBottom: 16 }}>
              Are you sure you want to delete <b>{confirmDeleteItem.name}</b> from{' '}
              <b>{confirmDeleteItem.restaurant}</b>? This cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button type="button" className="nav-btn" onClick={() => setConfirmDeleteItem(null)}>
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
