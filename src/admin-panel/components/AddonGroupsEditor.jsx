import { PlusCircle, Trash2, Sparkles } from 'lucide-react';

export function sanitizeAddonGroups(groups = []) {
  if (!Array.isArray(groups)) return [];
  return groups
    .map((g, gi) => ({
      id: g.id || `grp-${gi}-${Date.now()}`,
      title: String(g.title || '').trim() || 'Options',
      required: Boolean(g.required),
      multiSelect: Boolean(g.multiSelect),
      options: (g.options || [])
        .filter((o) => String(o.label || '').trim())
        .map((o, oi) => ({
          id: o.id || `opt-${gi}-${oi}-${Date.now()}`,
          label: String(o.label).trim(),
          price: Math.max(0, Number(o.price || 0)),
        })),
    }))
    .filter((g) => g.options.length > 0);
}

export default function AddonGroupsEditor({ addonGroups = [], onChange }) {
  const safeGroups = Array.isArray(addonGroups) ? addonGroups : [];

  const addPreset = (preset) => {
    const uid = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    onChange([
      ...safeGroups,
      {
        ...preset,
        id: `grp-${uid}`,
        options: preset.options.map((opt, idx) => ({
          ...opt,
          id: `opt-${uid}-${idx}`,
        })),
      },
    ]);
  };

  const updateGroup = (groupIdx, patch) => {
    onChange(safeGroups.map((g, i) => (i === groupIdx ? { ...g, ...patch } : g)));
  };

  const removeGroup = (groupIdx) => {
    onChange(safeGroups.filter((_, i) => i !== groupIdx));
  };

  const addOptionToGroup = (groupIdx) => {
    const uid = `${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const group = safeGroups[groupIdx];
    updateGroup(groupIdx, {
      options: [
        ...(group.options || []),
        { id: `opt-${uid}`, label: '', price: 0 },
      ],
    });
  };

  const updateOption = (groupIdx, optIdx, patch) => {
    const group = safeGroups[groupIdx];
    updateGroup(groupIdx, {
      options: (group.options || []).map((o, j) => (j === optIdx ? { ...o, ...patch } : o)),
    });
  };

  const removeOption = (groupIdx, optIdx) => {
    const group = safeGroups[groupIdx];
    updateGroup(groupIdx, {
      options: (group.options || []).filter((_, j) => j !== optIdx),
    });
  };

  return (
    <div className="otp-demo-box" style={{ marginBottom: 0 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 8,
          marginBottom: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: 13 }}>
          <Sparkles size={15} color="#0284c7" />
          Customer Suggestions, Add-ons & Required Options ({safeGroups.length})
        </div>
        <button
          type="button"
          className="nav-btn active"
          style={{ padding: '4px 10px', fontSize: 11 }}
          onClick={() =>
            addPreset({
              title: '',
              required: false,
              multiSelect: true,
              options: [{ label: '', price: 0 }],
            })
          }
        >
          <PlusCircle size={12} /> + Custom Suggestion Group
        </button>
      </div>

      {/* Quick 1-click presets */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: safeGroups.length ? 12 : 4 }}>
        <button
          type="button"
          className="nav-btn"
          style={{ padding: '4px 9px', fontSize: 11 }}
          onClick={() =>
            addPreset({
              title: 'Add Cutlery',
              required: true,
              multiSelect: false,
              options: [
                { label: 'No', price: 0 },
                { label: 'Add Cutlery', price: 0.5 },
              ],
            })
          }
        >
          + Cutlery Preset (Required)
        </button>
        <button
          type="button"
          className="nav-btn"
          style={{ padding: '4px 9px', fontSize: 11 }}
          onClick={() =>
            addPreset({
              title: 'Suggested Sides & Drinks',
              required: false,
              multiSelect: true,
              options: [
                { label: 'SUPER DEAL! French Fries + Soft Drink', price: 4.0 },
                { label: 'Garlic Mayo Dip', price: 0.8 },
                { label: 'Fresh Cold Soft Drink (330ml)', price: 2.0 },
              ],
            })
          }
        >
          + Sides & Drinks Deal
        </button>
        <button
          type="button"
          className="nav-btn"
          style={{ padding: '4px 9px', fontSize: 11 }}
          onClick={() =>
            addPreset({
              title: 'Spice Level',
              required: true,
              multiSelect: false,
              options: [
                { label: 'Mild', price: 0 },
                { label: 'Medium', price: 0 },
                { label: 'Spicy', price: 0 },
              ],
            })
          }
        >
          + Spice Level (Required)
        </button>
      </div>

      {safeGroups.length === 0 ? (
        <div style={{ fontSize: 11.5, color: '#64748b' }}>
          No add-on suggestions yet. Use a preset above or click "+ Custom Suggestion Group" to show choices like Cutlery, Sauces, or Combos when customers tap this product.
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          {safeGroups.map((group, gIdx) => (
            <div
              key={group.id || gIdx}
              style={{
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: 10,
                padding: 10,
                display: 'grid',
                gap: 8,
              }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr auto auto auto',
                  gap: 8,
                  alignItems: 'center',
                }}
              >
                <input
                  type="text"
                  className="form-input"
                  style={{ padding: '6px 9px', fontSize: 12 }}
                  placeholder="Group Title (e.g. Add Cutlery, Choose Sauce)"
                  value={group.title}
                  onChange={(e) => updateGroup(gIdx, { title: e.target.value })}
                />
                <label className="perm-check" style={{ fontSize: 11, fontWeight: 700, color: group.required ? '#dc2626' : '#475569' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(group.required)}
                    onChange={(e) => updateGroup(gIdx, { required: e.target.checked })}
                  />
                  Required
                </label>
                <label className="perm-check" style={{ fontSize: 11 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(group.multiSelect)}
                    onChange={(e) => updateGroup(gIdx, { multiSelect: e.target.checked })}
                  />
                  Multi-Select
                </label>
                <button
                  type="button"
                  className="danger-btn"
                  style={{ padding: '4px 8px', fontSize: 11 }}
                  onClick={() => removeGroup(gIdx)}
                  title="Remove Suggestion Group"
                >
                  <Trash2 size={12} />
                </button>
              </div>

              <div style={{ display: 'grid', gap: 6 }}>
                {(group.options || []).map((opt, oIdx) => (
                  <div
                    key={opt.id || oIdx}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 110px auto',
                      gap: 8,
                      alignItems: 'center',
                    }}
                  >
                    <input
                      type="text"
                      className="form-input"
                      style={{ padding: '5px 8px', fontSize: 12 }}
                      placeholder="Suggestion option (e.g. Add Cutlery / Garlic Dip)"
                      value={opt.label}
                      onChange={(e) => updateOption(gIdx, oIdx, { label: e.target.value })}
                    />
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      className="form-input"
                      style={{ padding: '5px 8px', fontSize: 12 }}
                      placeholder="+€ Price"
                      value={opt.price}
                      onChange={(e) =>
                        updateOption(gIdx, oIdx, { price: Number(e.target.value || 0) })
                      }
                    />
                    <button
                      type="button"
                      className="nav-btn"
                      style={{ padding: '4px 8px', fontSize: 11, color: '#dc2626' }}
                      onClick={() => removeOption(gIdx, oIdx)}
                      title="Remove option"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>

              <div>
                <button
                  type="button"
                  className="nav-btn"
                  style={{ padding: '3px 9px', fontSize: 11 }}
                  onClick={() => addOptionToGroup(gIdx)}
                >
                  + Add Suggestion Option
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
