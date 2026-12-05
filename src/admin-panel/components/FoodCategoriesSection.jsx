import { useState } from 'react';
import { Clock, PlusCircle, Trash2, Edit3 } from 'lucide-react';
import { cropImageTo500x500 } from '../../shared/services/imageCrop';
import { sortFoodCategoriesByTime } from '../../shared/services/timeSort';

export default function FoodCategoriesSection({
  foodCategories,
  onAddFoodCategory,
  onUpdateFoodCategory,
  onDeleteFoodCategory,
}) {
  const [editingId, setEditingId] = useState('');
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('🍛');
  const [image, setImage] = useState('');
  const [subCatsText, setSubCatsText] = useState('');
  const [isTimeBased, setIsTimeBased] = useState(false);
  const [startTime, setStartTime] = useState('06:00');
  const [endTime, setEndTime] = useState('11:30');

  const sortedPreview = sortFoodCategoriesByTime(foodCategories);

  const resetForm = () => {
    setEditingId('');
    setName('');
    setIcon('🍛');
    setImage('');
    setSubCatsText('');
    setIsTimeBased(false);
    setStartTime('06:00');
    setEndTime('11:30');
  };

  const handleSubmit = (e) => {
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
      isTimeBased,
      startTime: isTimeBased ? startTime : '',
      endTime: isTimeBased ? endTime : '',
    };

    if (editingId) {
      onUpdateFoodCategory(editingId, payload);
    } else {
      onAddFoodCategory({
        id: `fcat-${Date.now()}`,
        ...payload,
      });
    }
    resetForm();
  };

  return (
    <div className="admin-grid" style={{ marginTop: 0 }}>
      <div className="panel-card">
        <h3 style={{ marginBottom: 8 }}>
          {editingId ? 'Edit Food Category & Time' : 'Add Food Category & Subcategories'}
        </h3>
        <p className="section-subtitle" style={{ marginBottom: 14 }}>
          Categories with active time windows automatically jump to the <b>FIRST</b> slot, and move to the <b>LAST</b> slot once their time ends!
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px', gap: 10 }}>
            <div>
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
            <div>
              <label className="form-label">Icon</label>
              <input
                type="text"
                className="form-input"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="form-label">Subcategories (comma-separated)</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Chicken Dum Biryani, Mutton Biryani, Veg Biryani"
              value={subCatsText}
              onChange={(e) => setSubCatsText(e.target.value)}
            />
          </div>

          <div>
            <label className="form-label">Category Image (Auto 500×500 Upload or URL)</label>
            <input
              type="url"
              className="form-input"
              placeholder="https://..."
              value={image}
              onChange={(e) => setImage(e.target.value)}
              style={{ marginBottom: 6 }}
            />
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const cropped = await cropImageTo500x500(file);
                setImage(cropped);
              }}
              style={{ fontSize: 12 }}
            />
          </div>

          <label className="perm-check">
            <input
              type="checkbox"
              checked={isTimeBased}
              onChange={(e) => setIsTimeBased(e.target.checked)}
            />
            <Clock size={14} color="#0284c7" />
            Enable Time-Based Priority (e.g. Morning Breakfast Special)
          </label>

          {isTimeBased && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label className="form-label">Start Time *</label>
                <input
                  type="time"
                  className="form-input"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="form-label">End Time *</label>
                <input
                  type="time"
                  className="form-input"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="btn-primary" style={{ flex: 1 }}>
              <PlusCircle size={15} />
              {editingId ? 'Save Category' : 'Add Food Category'}
            </button>
            {editingId && (
              <button type="button" className="btn-secondary" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="panel-card">
        <h3 style={{ marginBottom: 6 }}>
          Live Time-Sorted Order ({sortedPreview.length})
        </h3>
        <p className="section-subtitle" style={{ marginBottom: 14 }}>
          Customer Food page displays categories in this exact order right now:
        </p>

        {sortedPreview.map((cat, idx) => (
          <div key={cat.id} className="banner-list-item" style={{ alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              {cat.image ? (
                <img
                  src={cat.image}
                  alt={cat.name}
                  style={{ width: 46, height: 46, borderRadius: '50%', objectFit: 'cover' }}
                />
              ) : (
                <span style={{ fontSize: 26 }}>{cat.icon}</span>
              )}
              <div>
                <div style={{ fontWeight: 800 }}>
                  #{idx + 1} {cat.name}
                </div>
                <div style={{ fontSize: 12, color: '#64748b' }}>
                  Subcategories: {(cat.subCategories || []).join(', ') || 'None'}
                </div>
                <div style={{ marginTop: 4 }}>
                  {cat._hasTime ? (
                    <span className={`status-badge ${cat._inWindow ? 'open' : 'soon'}`}>
                      {cat._inWindow
                        ? `Active Now (${cat.startTime}–${cat.endTime}) • Shown First`
                        : `Time Ended (${cat.startTime}–${cat.endTime}) • Moved to Last`}
                    </span>
                  ) : (
                    <span className="perm-badge" style={{ marginTop: 0 }}>
                      All Day Category
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="nav-btn"
                style={{ padding: '5px 9px', fontSize: 12 }}
                onClick={() => {
                  setEditingId(cat.id);
                  setName(cat.name);
                  setIcon(cat.icon || '🍽️');
                  setImage(cat.image || '');
                  setSubCatsText((cat.subCategories || []).join(', '));
                  setIsTimeBased(Boolean(cat.isTimeBased));
                  setStartTime(cat.startTime || '06:00');
                  setEndTime(cat.endTime || '11:30');
                }}
              >
                <Edit3 size={12} /> Edit
              </button>
              <button
                type="button"
                className="danger-btn"
                onClick={() => onDeleteFoodCategory(cat.id)}
              >
                <Trash2 size={12} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
