import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X, Check, GripVertical, Package, RefreshCw, Eye, EyeOff } from 'lucide-react';
import AdminLayout from './AdminLayout';

const API = '/api';

const ICON_OPTIONS = ['🚗','📱','💻','🏠','⚡','🔋','🛵','🚛','📷','🎮','🔌','💡','🌞','🏋️','🔧'];

const emptyForm = { name_en: '', name_ar: '', icon: '📦', slug: '', sort_order: 0 };

export default function AdminCategories() {
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'add' | 'edit'
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showIconPicker, setShowIconPicker] = useState(false);

  const token = localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const load = () => {
    fetch(`${API}/admin/categories`, { headers })
      .then(r => r.json())
      .then(d => { if (d.success) setCats(d.data); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openAdd = () => {
    setForm({ ...emptyForm, sort_order: cats.length + 1 });
    setError('');
    setModal('add');
  };

  const openEdit = (cat) => {
    setForm({ ...cat });
    setError('');
    setModal('edit');
  };

  const handleSave = async () => {
    if (!form.name_en || !form.name_ar || !form.slug) {
      setError('Name (EN + AR) and slug are required');
      return;
    }
    setSaving(true);
    setError('');
    const url = modal === 'edit' ? `${API}/admin/categories/${form.id}` : `${API}/admin/categories`;
    const method = modal === 'edit' ? 'PUT' : 'POST';
    const res = await fetch(url, { method, headers, body: JSON.stringify(form) });
    const data = await res.json();
    if (data.success) { setModal(null); load(); }
    else setError(data.message);
    setSaving(false);
  };

  const handleToggle = async (cat) => {
    await fetch(`${API}/admin/categories/${cat.id}`, {
      method: 'PUT', headers,
      body: JSON.stringify({ ...cat, is_active: !cat.is_active })
    });
    load();
  };

  const handleDelete = async (cat) => {
    if (!confirm(`Delete "${cat.name_en}"?`)) return;
    const res = await fetch(`${API}/admin/categories/${cat.id}`, { method: 'DELETE', headers });
    const data = await res.json();
    if (!data.success) alert(data.message);
    else load();
  };

  // Auto-generate slug from English name
  const handleNameEn = (val) => {
    const slug = val.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    setForm(f => ({ ...f, name_en: val, ...(modal === 'add' ? { slug } : {}) }));
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Categories</h1>
          <p className="text-gray-400 text-sm mt-1">Manage product categories, names (EN + AR) and icons</p>
        </div>
        <button onClick={openAdd}
          className="flex items-center gap-2 bg-yellow-400 text-gray-900 font-semibold px-4 py-2.5 rounded-xl hover:bg-yellow-300 transition-colors">
          <Plus className="w-4 h-4" /> Add Category
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-32">
          <RefreshCw className="w-6 h-6 text-yellow-400 animate-spin" />
        </div>
      ) : (
        <div className="space-y-3">
          {cats.map((cat, idx) => (
            <div key={cat.id}
              className={`bg-gray-900 border rounded-2xl overflow-hidden transition-all ${cat.is_active ? 'border-gray-800' : 'border-gray-800 opacity-60'}`}>
              <div className="flex items-center gap-4 p-4">
                {/* Drag handle (visual only) */}
                <GripVertical className="w-4 h-4 text-gray-600 cursor-grab flex-shrink-0" />

                {/* Icon */}
                <div className="w-12 h-12 rounded-xl bg-gray-800 flex items-center justify-center text-2xl flex-shrink-0">
                  {cat.icon}
                </div>

                {/* Names */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-white">{cat.name_en}</span>
                    <span className="text-gray-500 text-sm">•</span>
                    <span className="text-gray-300 text-sm font-arabic">{cat.name_ar}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <code className="text-xs text-yellow-400/70 bg-yellow-400/5 px-2 py-0.5 rounded">/{cat.slug}</code>
                    <span className="text-xs text-gray-500">{cat.product_count} products</span>
                  </div>
                </div>

                {/* Sort order badge */}
                <div className="text-xs text-gray-500 bg-gray-800 px-2 py-1 rounded-lg">
                  #{cat.sort_order}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  {/* Active toggle */}
                  <button onClick={() => handleToggle(cat)}
                    title={cat.is_active ? 'Disable' : 'Enable'}
                    className={`p-2 rounded-xl bg-gray-800 transition-colors ${cat.is_active ? 'text-green-400 hover:bg-green-400/10' : 'text-gray-600 hover:bg-gray-700'}`}>
                    {cat.is_active
                      ? <Eye className="w-4 h-4" />
                      : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button onClick={() => openEdit(cat)}
                    className="p-2 rounded-xl bg-gray-800 hover:bg-yellow-400/10 hover:text-yellow-400 text-gray-400 transition-colors">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(cat)}
                    className="p-2 rounded-xl bg-gray-800 hover:bg-red-400/10 hover:text-red-400 text-gray-400 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}

          {cats.length === 0 && (
            <div className="text-center py-20 bg-gray-900 border border-gray-800 rounded-2xl">
              <Package className="w-12 h-12 text-gray-700 mx-auto mb-3" />
              <p className="text-gray-500">No categories yet. Add your first one!</p>
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center px-4">
          <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-gray-800">
              <h2 className="font-bold text-lg">{modal === 'add' ? '➕ Add Category' : '✏️ Edit Category'}</h2>
              <button onClick={() => setModal(null)} className="p-1.5 hover:bg-gray-800 rounded-lg text-gray-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {error && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm">{error}</div>
              )}

              {/* Icon picker */}
              <div>
                <label className="text-xs text-gray-400 mb-2 block">Icon</label>
                <div className="flex items-center gap-3">
                  <button onClick={() => setShowIconPicker(!showIconPicker)}
                    className="w-14 h-14 bg-gray-800 border border-gray-700 rounded-xl text-3xl flex items-center justify-center hover:border-yellow-400 transition-colors">
                    {form.icon}
                  </button>
                  <div>
                    <p className="text-sm text-gray-300">Click to change icon</p>
                    <input className="admin-input mt-1 w-24 text-center text-lg" value={form.icon}
                      onChange={e => setForm(f => ({ ...f, icon: e.target.value }))}
                      placeholder="🔋" />
                  </div>
                </div>
                {showIconPicker && (
                  <div className="mt-2 p-3 bg-gray-800 rounded-xl border border-gray-700 flex flex-wrap gap-2">
                    {ICON_OPTIONS.map(ic => (
                      <button key={ic} onClick={() => { setForm(f => ({ ...f, icon: ic })); setShowIconPicker(false); }}
                        className={`w-10 h-10 rounded-lg text-xl flex items-center justify-center hover:bg-gray-700 transition-colors ${form.icon === ic ? 'bg-yellow-400/20 ring-1 ring-yellow-400' : ''}`}>
                        {ic}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Name EN */}
              <div>
                <label className="text-xs text-gray-400 mb-1.5 block">Name (English) *</label>
                <input className="admin-input w-full" placeholder="e.g. Car Batteries"
                  value={form.name_en} onChange={e => handleNameEn(e.target.value)} />
              </div>

              {/* Name AR */}
              <div>
                <label className="text-xs text-gray-400 mb-1.5 block">الاسم (عربي) *</label>
                <input className="admin-input w-full text-right font-arabic" placeholder="مثال: بطاريات السيارات"
                  dir="rtl" value={form.name_ar} onChange={e => setForm(f => ({ ...f, name_ar: e.target.value }))} />
              </div>

              {/* Slug */}
              <div>
                <label className="text-xs text-gray-400 mb-1.5 block">Slug (URL key)</label>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500 text-sm">/</span>
                  <input className="admin-input flex-1" placeholder="car-batteries"
                    value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') }))} />
                </div>
                <p className="text-xs text-gray-600 mt-1">Auto-generated from English name. Lowercase, no spaces.</p>
              </div>

              {/* Sort order */}
              <div>
                <label className="text-xs text-gray-400 mb-1.5 block">Sort Order</label>
                <input type="number" className="admin-input w-24" value={form.sort_order}
                  onChange={e => setForm(f => ({ ...f, sort_order: Number(e.target.value) }))} />
                <p className="text-xs text-gray-600 mt-1">Lower = appears first</p>
              </div>

              {/* Active toggle (edit only) */}
              {modal === 'edit' && (
                <label className="flex items-center gap-3 cursor-pointer p-3 bg-gray-800 rounded-xl">
                  <input type="checkbox" checked={!!form.is_active}
                    onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))}
                    className="w-4 h-4 accent-yellow-400" />
                  <span className="text-sm">Active (visible on site)</span>
                </label>
              )}
            </div>

            <div className="flex gap-3 p-5 border-t border-gray-800">
              <button onClick={() => setModal(null)}
                className="flex-1 py-2.5 rounded-xl border border-gray-700 text-gray-400 hover:bg-gray-800 transition-colors">
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving}
                className="flex-1 py-2.5 rounded-xl bg-yellow-400 text-gray-900 font-semibold hover:bg-yellow-300 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {saving ? 'Saving...' : 'Save Category'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
