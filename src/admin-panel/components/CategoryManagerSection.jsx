import { useState } from 'react';
import { Clock, Layers, PlusCircle, Trash2, Edit2 } from 'lucide-react';
import { isTimeWindowActive } from '../../shared/services/timeSort';
import { cropImageTo500x500 } from '../../shared/services/imageCrop';

export default function CategoryManagerSection({
  foodCategories,
  onAddFoodCategory,
  onUpdateFoodCategory,
  onDeleteFoodCategory,
  categories,
  onAddCategory,
  onToggleCategory,
  onUpdateCategory,
  subPerms = ['create_category', 'add_subcategory', 'service_categories'],
}) {
  const canCreateCat = subPerms.includes('create_category');
  const canAddSubCat = subPerms.includes('add_subcategory');
  const canAppServices = subPerms.includes('service_categories');

  const defaultTab = canCreateCat
    ? 'food_cats'
    : canAddSubCat
    ? 'add_subcat'
    : 'app_services';

  const [subTab, setSubTab] = useState(defaultTab);
  const [editingId, setEditingId] = useState(null);

  // Food category form state
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('🍽️');
  const [image, setImage] = useState('');
  const [subCatsText, setSubCatsText] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');

  // Quick Subcategory form state
  const [targetCatId, setTargetCatId] = useState(foodCategories[0]?.id || '');
  const [newSubCatName, setNewSubCatName] = useState('');

  // App Service Category form state
  const [appCatName, setAppCatName] = useState('');
  const [appCatIcon, setAppCatIcon] = useState('✨');
  const [appCatDesc, setAppCatDesc] = useState('');
  const [appCatBadge, setAppCatBadge] = useState('UPTO 50% OFFER');
  const [appCatImage, setAppCatImage] = useState('');
  const [appCatVisible, setAppCatVisible] = useState(true);
  const [editingBadgeCatId, setEditingBadgeCatId] = useState(null);
  const [badgeDraft, setBadgeDraft] = useState('');
  const [descDraft, setDescDraft] = useState('');

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const cropped = await cropImageTo500x500(file);
      setImage(cropped);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') setImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setIcon('🍽️');
    setImage('');
    setSubCatsText('');
    setStartTime('');
    setEndTime('');
  };

  const startEdit = (cat) => {
    setEditingId(cat.id);
    setName(cat.name);
    setIcon(cat.icon || '🍽️');
    setImage(cat.image || '');
    setSubCatsText((cat.subCategories || []).join(', '));
    setStartTime(cat.startTime || '');
    setEndTime(cat.endTime || '');
    setSubTab('food_cats');
  };

  const handleFoodCatSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    const subCategories = subCatsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      name: name.trim(),
      icon: icon.trim() || '🍽️',
      image: image.trim(),
      subCategories,
      startTime: startTime.trim(),
      endTime: endTime.trim(),
    };

    if (editingId) {
      onUpdateFoodCategory(editingId, payload);
    } else {
      const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
      onAddFoodCategory({
        id: `fcat-${slug}-${Date.now().toString().slice(-4)}`,
        ...payload,
      });
    }
    resetForm();
  };

  const handleAddSubCategorySubmit = (e) => {
    e.preventDefault();
    const selectedId = targetCatId || foodCategories[0]?.id;
    const target = foodCategories.find((c) => c.id === selectedId);
    if (!target || !newSubCatName.trim()) return;

    const additions = newSubCatName
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const merged = Array.from(new Set([...(target.subCategories || []), ...additions]));
    onUpdateFoodCategory(target.id, { subCategories: merged });
    setNewSubCatName('');
  };

  const handleRemoveSubCategory = (cat, subName) => {
    const filtered = (cat.subCategories || []).filter((s) => s !== subName);
    onUpdateFoodCategory(cat.id, { subCategories: filtered });
  };

  const selectedCategoryForSub =
    foodCategories.find((c) => c.id === targetCatId) || foodCategories[0] || null;

  return (
    <div>
      <h1 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Layers size={24} color="#0284c7" /> Category & Subcategory Manager
      </h1>
      <p className="section-subtitle" style={{ marginBottom: 14 }}>
        Create Food Categories with auto-sorting time schedules (morning items move to the end after breakfast), add Subcategories, and manage App Service Categories.
      </p>

      <div className="subtab-bar">
        {canCreateCat && (
          <button
            type="button"
            className={`nav-btn ${subTab === 'food_cats' ? 'active' : ''}`}
            onClick={() => setSubTab('food_cats')}
          >
            Food Categories & Time ({foodCategories.length})
          </button>
        )}
        {canAddSubCat && (
          <button
            type="button"
            className={`nav-btn ${subTab === 'add_subcat' ? 'active' : ''}`}
            onClick={() => setSubTab('add_subcat')}
          >
            Add Subcategories
          </button>
        )}
        {canAppServices && (
          <button
            type="button"
            className={`nav-btn ${subTab === 'app_services' ? 'active' : ''}`}
            onClick={() => setSubTab('app_services')}
          >
            App Service Categories ({categories.length})
          </button>
        )}
      </div>

      {subTab === 'food_cats' && canCreateCat && (
        <div className="admin-grid" style={{ marginTop: 0 }}>
          <div className="panel-card">
            <h3 style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <PlusCircle size={18} color="#0284c7" />
              {editingId ? 'Edit Category & Active Time' : 'Create Food Category'}
            </h3>
            <form onSubmit={handleFoodCatSubmit} style={{ display: 'grid', gap: 10 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Category Name *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Biryani, Mandhi, Breakfast Special"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: 10 }}>
                <div>
                  <label className="form-label">Icon Emoji</label>
                  <input
                    type="text"
                    className="form-input"
                    value={icon}
                    onChange={(e) => setIcon(e.target.value)}
                  />
                </div>
                <div>
                  <label className="form-label">Category Photo URL / Upload</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="https://... or upload below"
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                  />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    style={{ fontSize: 12, marginTop: 5 }}
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Subcategories (comma separated)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Dum Biryani, Hyderabadi Biryani, Egg Biryani"
                  value={subCatsText}
                  onChange={(e) => setSubCatsText(e.target.value)}
                />
              </div>

              <div className="otp-demo-box" style={{ marginBottom: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Clock size={14} color="#0284c7" />
                  Customer Auto-Sort Time Window (Silent Sorting)
                </div>
                <p style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>
                  Categories matching the current time automatically show first on the left in the Customer app. When the time window ends, they automatically move to the far right (last).
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="form-label">Start Time (24h)</label>
                    <input
                      type="time"
                      className="form-input"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="form-label">End Time (24h)</label>
                    <input
                      type="time"
                      className="form-input"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                <button type="submit" className="btn-primary">
                  {editingId ? 'Save Category Changes' : 'Create Category'}
                </button>
                {editingId && (
                  <button type="button" className="nav-btn" onClick={resetForm}>
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="panel-card">
            <h3 style={{ marginBottom: 12 }}>All Food Categories ({foodCategories.length})</h3>
            {foodCategories.map((cat) => {
              const hasTime = Boolean(cat.startTime && cat.endTime);
              const live = hasTime && isTimeWindowActive(cat.startTime, cat.endTime);
              return (
                <div key={cat.id} className="banner-list-item" style={{ alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    {cat.image ? (
                      <img
                        src={cat.image}
                        alt={cat.name}
                        style={{ width: 46, height: 46, borderRadius: '50%', objectFit: 'cover' }}
                      />
                    ) : (
                      <span style={{ fontSize: 28 }}>{cat.icon || '🍽️'}</span>
                    )}
                    <div>
                      <div style={{ fontWeight: 800 }}>
                        {cat.name}{' '}
                        {hasTime && (
                          <span className={`status-badge ${live ? 'open' : 'soon'}`}>
                            {live ? `Priority Now (${cat.startTime}-${cat.endTime})` : `Scheduled ${cat.startTime}-${cat.endTime}`}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: '#64748b', marginTop: 3 }}>
                        Subcategories:{' '}
                        {(cat.subCategories || []).length > 0
                          ? cat.subCategories.join(', ')
                          : 'None'}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="nav-btn"
                      onClick={() => startEdit(cat)}
                      title="Edit Category & Time"
                    >
                      <Edit2 size={13} /> Edit
                    </button>
                    <button
                      type="button"
                      className="danger-btn"
                      onClick={() => onDeleteFoodCategory(cat.id)}
                      title="Delete Category"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'add_subcat' && canAddSubCat && (
        <div className="admin-grid" style={{ marginTop: 0 }}>
          <div className="panel-card">
            <h3 style={{ marginBottom: 12 }}>Add New Subcategory</h3>
            <form onSubmit={handleAddSubCategorySubmit} style={{ display: 'grid', gap: 12 }}>
              <div>
                <label className="form-label">Select Parent Category *</label>
                <select
                  className="form-input"
                  value={selectedCategoryForSub?.id || ''}
                  onChange={(e) => setTargetCatId(e.target.value)}
                >
                  {foodCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.icon} {cat.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">New Subcategory Name(s) *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Chicken Tikka Mandhi, Mutton Mandhi (comma-separated allowed)"
                  value={newSubCatName}
                  onChange={(e) => setNewSubCatName(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn-primary">
                Add Subcategory to {selectedCategoryForSub?.name || 'Category'}
              </button>
            </form>
          </div>

          <div className="panel-card">
            <h3 style={{ marginBottom: 12 }}>
              Subcategories in {selectedCategoryForSub?.name || 'Selected Category'}
            </h3>
            {!selectedCategoryForSub || (selectedCategoryForSub.subCategories || []).length === 0 ? (
              <p className="section-subtitle">No subcategories added yet for this category.</p>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {selectedCategoryForSub.subCategories.map((sub) => (
                  <div
                    key={sub}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '6px 12px',
                      borderRadius: 999,
                      background: 'var(--sky-50)',
                      border: '1px solid var(--sky-200)',
                      fontSize: 13,
                      fontWeight: 700,
                      color: '#0369a1',
                    }}
                  >
                    <span>{sub}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSubCategory(selectedCategoryForSub, sub)}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: '#dc2626',
                        cursor: 'pointer',
                        fontWeight: 800,
                        padding: 0,
                      }}
                      title="Remove subcategory"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'app_services' && canAppServices && (
        <div className="admin-grid" style={{ marginTop: 0 }}>
          <div className="panel-card">
            <h3 style={{ marginBottom: 12 }}>Add App Service Category</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!appCatName.trim()) return;
                const slug = appCatName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
                onAddCategory({
                  id: `${slug}-${Date.now()}`,
                  name: appCatName.trim(),
                  description: appCatDesc.trim() || 'Coming soon on zu online',
                  icon: appCatIcon.trim() || '✨',
                  image: appCatImage.trim(),
                  route: `/${slug}`,
                  isActive: false,
                  isVisible: appCatVisible,
                  badge: appCatBadge.trim() || 'COMING SOON',
                });
                setAppCatName('');
                setAppCatDesc('');
                setAppCatBadge('UPTO 50% OFFER');
                setAppCatImage('');
              }}
            >
              <div className="form-group">
                <label className="form-label">Service Category Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={appCatName}
                  onChange={(e) => setAppCatName(e.target.value)}
                  required
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Icon</label>
                  <input
                    type="text"
                    className="form-input"
                    value={appCatIcon}
                    onChange={(e) => setAppCatIcon(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Offer Badge Text</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. UPTO 60% OFFER"
                    value={appCatBadge}
                    onChange={(e) => setAppCatBadge(e.target.value)}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Subtitle / Description</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. FROM RESTAURANTS"
                  value={appCatDesc}
                  onChange={(e) => setAppCatDesc(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Sample Card Image (500×500 Auto-Crop)</label>
                <input
                  type="file"
                  accept="image/*"
                  style={{ fontSize: 12 }}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const cropped = await cropImageTo500x500(file);
                    setAppCatImage(cropped);
                  }}
                />
              </div>
              <label className="perm-check" style={{ marginBottom: 14 }}>
                <input
                  type="checkbox"
                  checked={appCatVisible}
                  onChange={(e) => setAppCatVisible(e.target.checked)}
                />
                Show on Customer Home Page
              </label>
              <button type="submit" className="btn-primary">
                Add Service Category
              </button>
            </form>
          </div>

          <div className="panel-card">
            <h3 style={{ marginBottom: 12 }}>
              Home Service Categories ({categories.filter((c) => c.isVisible !== false).length} Shown / {categories.length} Total)
            </h3>
            {categories.map((cat) => {
              const isEditingThis = editingBadgeCatId === cat.id;
              return (
                <div key={cat.id} className="banner-list-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {cat.image ? (
                        <img
                          src={cat.image}
                          alt={cat.name}
                          style={{ width: 46, height: 46, borderRadius: 10, objectFit: 'cover', background: '#fff', border: '1px solid #e2e8f0' }}
                        />
                      ) : (
                        <span style={{ fontSize: 28 }}>{cat.icon}</span>
                      )}
                      <div>
                        <b>{cat.name}</b>{' '}
                        <span className="perm-badge" style={{ marginTop: 0 }}>{cat.badge || 'OFFER'}</span>
                        <div style={{ fontSize: 12, color: '#64748b' }}>{cat.description}</div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {onUpdateCategory && (
                        <>
                          <button
                            type="button"
                            className={`nav-btn ${cat.isVisible !== false ? 'active' : ''}`}
                            style={{ padding: '5px 10px', fontSize: 12 }}
                            onClick={() =>
                              onUpdateCategory(cat.id, { isVisible: cat.isVisible === false ? true : false })
                            }
                          >
                            {cat.isVisible !== false ? 'Shown on Home' : 'Hidden'}
                          </button>
                          <label className="nav-btn" style={{ padding: '5px 10px', fontSize: 12 }}>
                            Photo
                            <input
                              type="file"
                              accept="image/*"
                              style={{ display: 'none' }}
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const cropped = await cropImageTo500x500(file);
                                onUpdateCategory(cat.id, { image: cropped });
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            className="nav-btn"
                            style={{ padding: '5px 10px', fontSize: 12 }}
                            onClick={() => {
                              if (isEditingThis) {
                                setEditingBadgeCatId(null);
                              } else {
                                setEditingBadgeCatId(cat.id);
                                setBadgeDraft(cat.badge || '');
                                setDescDraft(cat.description || '');
                              }
                            }}
                          >
                            Edit Offer
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className="nav-btn"
                        style={{ padding: '5px 10px', fontSize: 12 }}
                        onClick={() => onToggleCategory(cat.id)}
                      >
                        {cat.isActive ? 'Open Now' : 'Coming Soon'}
                      </button>
                    </div>
                  </div>

                  {isEditingThis && onUpdateCategory && (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', padding: 10, background: 'var(--sky-50)', borderRadius: 10 }}>
                      <input
                        type="text"
                        className="form-input"
                        style={{ flex: 1, minWidth: 150, padding: '6px 10px', fontSize: 12 }}
                        placeholder="Offer Badge (e.g. UPTO 60% OFFER)"
                        value={badgeDraft}
                        onChange={(e) => setBadgeDraft(e.target.value)}
                      />
                      <input
                        type="text"
                        className="form-input"
                        style={{ flex: 1, minWidth: 160, padding: '6px 10px', fontSize: 12 }}
                        placeholder="Subtitle"
                        value={descDraft}
                        onChange={(e) => setDescDraft(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ padding: '6px 14px', fontSize: 12 }}
                        onClick={() => {
                          onUpdateCategory(cat.id, {
                            badge: badgeDraft.trim() || cat.badge,
                            description: descDraft.trim() || cat.description,
                          });
                          setEditingBadgeCatId(null);
                        }}
                      >
                        Save
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
