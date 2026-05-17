import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X, Check, GripVertical } from 'lucide-react';
import AdminLayout from './AdminLayout';
import ImageUploader from '../../components/admin/ImageUploader';

const API = '/api';
const COUNTRIES = [
  { code: 'SA', name: 'Saudi Arabia', currency: 'SAR' },
  { code: 'NG', name: 'Nigeria', currency: 'NGN' },
  { code: 'AE', name: 'UAE', currency: 'AED' },
];

const makeEmpty = (cats) => ({
  name: '', description: '', price: '', original_price: '',
  category: cats[0]?.slug || 'car', image: '', sku: '', featured: false,
  in_stock: true, stock_quantity: 100,
  specs: [{ label: '', value: '' }],
  features: [''],
  country_prices: COUNTRIES.map(c => ({ country: c.code, price: '' })),
  extra_images: [''],
});

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [activeTab, setActiveTab] = useState('basic');
  const [confirmDelete, setConfirmDelete] = useState(null);

  const token = localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const load = () => {
    Promise.all([
      fetch(`${API}/admin/products`, { headers }).then(r => r.json()),
      fetch(`${API}/admin/categories`, { headers }).then(r => r.json()),
    ]).then(([pData, cData]) => {
      if (pData.success) setProducts(pData.data);
      if (cData.success) setCategories(cData.data.filter(c => c.is_active));
    }).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openAdd = () => {
    setForm(makeEmpty(categories));
    setActiveTab('basic');
    setModal('add');
  };

  const openEdit = (p) => {
    const imgs = p.extra_images || [];
    setForm({
      ...p,
      specs: p.specs?.length ? p.specs : [{ label: '', value: '' }],
      features: p.features?.length ? p.features : [''],
      country_prices: COUNTRIES.map(c => ({
        country: c.code,
        price: p.country_prices?.find(cp => cp.country === c.code)?.price || ''
      })),
      extra_images: imgs.length ? imgs : [''],
    });
    setActiveTab('basic');
    setModal('edit');
  };

  const handleDelete = async (id) => {
    await fetch(`${API}/admin/products/${id}`, { method: 'DELETE', headers });
    setConfirmDelete(null);
    load();
  };

  const toggleStock = async (p) => {
    await fetch(`${API}/admin/products/${p.id}/stock`, {
      method: 'PATCH', headers,
      body: JSON.stringify({ in_stock: !p.in_stock }),
    });
    load();
  };

  const handleSave = async () => {
    setSaving(true);
    const payload = {
      ...form,
      price: Number(form.price),
      original_price: form.original_price ? Number(form.original_price) : null,
      stock_quantity: Number(form.stock_quantity),
      specs: form.specs.filter(s => s.label && s.value),
      features: form.features.filter(f => f.trim()),
      country_prices: form.country_prices.filter(cp => cp.price !== '').map(cp => ({ ...cp, price: Number(cp.price) })),
    };
    const url = modal === 'edit' ? `${API}/admin/products/${form.id}` : `${API}/admin/products`;
    const method = modal === 'edit' ? 'PUT' : 'POST';
    const res = await fetch(url, { method, headers, body: JSON.stringify(payload) });
    const data = await res.json();
    if (data.success) {
      const pid = data.data.id;
      const urls = form.extra_images.filter(u => u.trim());
      if (urls.length) await fetch(`${API}/admin/products/${pid}/images`, { method: 'POST', headers, body: JSON.stringify({ urls }) });
      setSaveError('');
      setModal(null);
      load();
    } else setSaveError(data.message || 'Failed to save product');
    setSaving(false);
  };

  const updateSpec = (i, field, val) => setForm(f => ({ ...f, specs: f.specs.map((s, idx) => idx === i ? { ...s, [field]: val } : s) }));
  const updateFeature = (i, val) => setForm(f => ({ ...f, features: f.features.map((fe, idx) => idx === i ? val : fe) }));
  const updateCountryPrice = (code, val) => setForm(f => ({ ...f, country_prices: f.country_prices.map(cp => cp.country === code ? { ...cp, price: val } : cp) }));
  const updateImage = (i, val) => setForm(f => ({ ...f, extra_images: f.extra_images.map((im, idx) => idx === i ? val : im) }));

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Products</h1>
        <button onClick={openAdd} className="flex items-center gap-2 bg-yellow-400 text-gray-900 font-semibold px-4 py-2 rounded-lg hover:bg-yellow-300 transition-colors">
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      {loading ? <p className="text-gray-400 text-center py-20">Loading...</p> : (
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-800 text-gray-400 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Product</th>
                <th className="px-4 py-3 text-left">Category</th>
                <th className="px-4 py-3 text-left">Price</th>
                <th className="px-4 py-3 text-left">Stock</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {products.map(p => (
                <tr key={p.id} className="hover:bg-gray-800/50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img src={p.image} alt={p.name} className="w-10 h-10 rounded-lg object-cover bg-gray-700" />
                      <div>
                        <p className="font-medium">{p.name}</p>
                        <p className="text-gray-500 text-xs">{p.sku}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-400 capitalize">{p.category}</td>
                  <td className="px-4 py-3 font-semibold text-yellow-400">{p.price} SAR</td>
                  <td className="px-4 py-3 text-gray-400">{p.stock_quantity}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleStock(p)}
                      title="Click to toggle stock status"
                      className={`text-xs px-2 py-0.5 rounded-full transition-colors hover:opacity-80 cursor-pointer ${
                        p.in_stock ? 'bg-green-500/20 text-green-400 hover:bg-green-500/40' : 'bg-red-500/20 text-red-400 hover:bg-red-500/40'
                      }`}>
                      {p.in_stock ? '✓ In Stock' : '✗ Out of Stock'}
                    </button>
                    {p.featured ? <span className="ml-1 text-xs px-2 py-0.5 rounded-full bg-yellow-400/10 text-yellow-400">Featured</span> : null}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg bg-gray-800 hover:bg-yellow-400/10 hover:text-yellow-400 text-gray-400 transition-colors">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button onClick={() => setConfirmDelete(p)} className="p-1.5 rounded-lg bg-gray-800 hover:bg-red-400/10 hover:text-red-400 text-gray-400 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Delete Confirmation */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center px-4">
          <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 max-w-sm w-full">
            <h3 className="text-lg font-bold mb-2">Delete Product?</h3>
            <p className="text-gray-400 text-sm mb-6">
              Are you sure you want to delete <span className="text-white font-medium">"{confirmDelete.name}"</span>? This action cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setConfirmDelete(null)} className="px-4 py-2 rounded-lg bg-gray-800 text-gray-300 hover:bg-gray-700 transition-colors text-sm">
                Cancel
              </button>
              <button onClick={() => handleDelete(confirmDelete.id)} className="px-4 py-2 rounded-lg bg-red-500 text-white hover:bg-red-600 transition-colors text-sm font-semibold flex items-center gap-2">
                <Trash2 className="w-4 h-4" /> Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-start justify-center overflow-y-auto py-6 px-4">
          <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-2xl">
            <div className="flex items-center justify-between p-5 border-b border-gray-800">
              <h2 className="font-bold text-lg">{modal === 'add' ? 'Add Product' : 'Edit Product'}</h2>
              <button onClick={() => setModal(null)} className="p-1.5 hover:bg-gray-800 rounded-lg text-gray-400"><X className="w-5 h-5" /></button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-gray-800">
              {[['basic','Basic Info'],['images','Images'],['pricing','Pricing'],['details','Specs & Features']].map(([key, label]) => (
                <button key={key} onClick={() => setActiveTab(key)}
                  className={`px-5 py-3 text-sm font-medium transition-colors ${activeTab === key ? 'text-yellow-400 border-b-2 border-yellow-400' : 'text-gray-400 hover:text-gray-300'}`}>
                  {label}
                </button>
              ))}
            </div>

            <div className="p-5 max-h-[65vh] overflow-y-auto">

              {/* ── TAB: Basic Info ── */}
              {activeTab === 'basic' && (
                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-gray-400 mb-1 block">Product Name *</label>
                    <input className="admin-input w-full" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Product name" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-gray-400 mb-1 block">Category *</label>
                      <select className="admin-input w-full" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                        {categories.map(c => <option key={c.slug} value={c.slug}>{c.icon} {c.name_en}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1 block">SKU *</label>
                      <input className="admin-input w-full" value={form.sku} onChange={e => setForm(f => ({ ...f, sku: e.target.value }))} placeholder="SQ-XXX-001" />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1 block">Stock Quantity</label>
                      <input type="number" className="admin-input w-full" value={form.stock_quantity} onChange={e => setForm(f => ({ ...f, stock_quantity: e.target.value }))} />
                    </div>
                    <div className="flex items-center gap-4 pt-5">
                      <label className="flex items-center gap-2 cursor-pointer text-sm">
                        <input type="checkbox" checked={!!form.in_stock} onChange={e => setForm(f => ({ ...f, in_stock: e.target.checked }))} className="w-4 h-4 accent-yellow-400" />
                        In Stock
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-sm">
                        <input type="checkbox" checked={!!form.featured} onChange={e => setForm(f => ({ ...f, featured: e.target.checked }))} className="w-4 h-4 accent-yellow-400" />
                        Featured
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 mb-1 block">Description</label>
                    <textarea className="admin-input w-full h-24 resize-none" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Product description..." />
                  </div>
                </div>
              )}

              {/* ── TAB: Images ── */}
              {activeTab === 'images' && (
                <div className="space-y-6">
                  {/* Main image */}
                  <ImageUploader
                    label="Main Image (Cover) *"
                    value={form.image}
                    onChange={url => setForm(f => ({ ...f, image: url }))}
                  />
                  <p className="text-xs text-gray-600 -mt-4">Shown as product thumbnail in listings</p>

                  {/* Additional images */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <label className="text-xs text-gray-400 block font-medium">Additional Images</label>
                        <p className="text-xs text-gray-600">Gallery images shown on product page</p>
                      </div>
                      <button onClick={() => setForm(f => ({ ...f, extra_images: [...(f.extra_images || []), ''] }))}
                        className="text-xs text-yellow-400 bg-yellow-400/10 px-3 py-1.5 rounded-lg hover:bg-yellow-400/20 transition-colors">+ Add Image</button>
                    </div>

                    <div className="space-y-4">
                      {(form.extra_images || ['']).map((img, i) => (
                        <div key={i} className="relative">
                          <div className="absolute -left-1 top-0 text-gray-600 text-xs font-mono">{i + 1}</div>
                          <div className="pl-4">
                            <ImageUploader
                              value={img}
                              onChange={url => updateImage(i, url)}
                              placeholder={`Additional image ${i + 1}`}
                            />
                          </div>
                          <button onClick={() => setForm(f => ({ ...f, extra_images: f.extra_images.filter((_, idx) => idx !== i) }))}
                            className="absolute top-0 right-0 p-1 text-red-400 hover:bg-red-400/10 rounded-lg">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-gray-600 mt-3">Total: {1 + (form.extra_images || []).filter(u => u.trim()).length} images (1 main + {(form.extra_images || []).filter(u => u.trim()).length} additional)</p>
                  </div>
                </div>
              )}

              {/* ── TAB: Pricing ── */}
              {activeTab === 'pricing' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-gray-400 mb-1 block">Base Price (USD) *</label>
                      <input type="number" className="admin-input w-full" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} placeholder="0.00" />
                      <p className="text-xs text-gray-600 mt-1">Used when no country price set</p>
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1 block">Original Price (Strike-through)</label>
                      <input type="number" className="admin-input w-full" value={form.original_price} onChange={e => setForm(f => ({ ...f, original_price: e.target.value }))} placeholder="Old price" />
                    </div>
                  </div>
                  <div className="border-t border-gray-800 pt-4">
                    <label className="text-xs text-gray-400 mb-3 block font-medium">Price per Country (overrides base price)</label>
                    <div className="space-y-3">
                      {COUNTRIES.map(c => (
                        <div key={c.code} className="flex items-center gap-4 p-3 bg-gray-800 rounded-xl">
                          <span className="text-lg">{c.code === 'SA' ? '🇸🇦' : c.code === 'NG' ? '🇳🇬' : '🇦🇪'}</span>
                          <div className="flex-1">
                            <p className="text-sm font-medium">{c.name}</p>
                            <p className="text-xs text-gray-500">{c.currency}</p>
                          </div>
                          <input type="number" className="admin-input w-32 text-right" placeholder="0.00"
                            value={(form.country_prices || []).find(cp => cp.country === c.code)?.price || ''}
                            onChange={e => updateCountryPrice(c.code, e.target.value)} />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ── TAB: Specs & Features ── */}
              {activeTab === 'details' && (
                <div className="space-y-5">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs text-gray-400">Specifications</label>
                      <button onClick={() => setForm(f => ({ ...f, specs: [...(f.specs || []), { label: '', value: '' }] }))}
                        className="text-xs text-yellow-400 bg-yellow-400/10 px-3 py-1.5 rounded-lg hover:bg-yellow-400/20">+ Add</button>
                    </div>
                    <div className="space-y-2">
                      {(form.specs || []).map((s, i) => (
                        <div key={i} className="flex gap-2">
                          <input className="admin-input flex-1" placeholder="e.g. Voltage" value={s.label} onChange={e => updateSpec(i, 'label', e.target.value)} />
                          <input className="admin-input flex-1" placeholder="e.g. 12V" value={s.value} onChange={e => updateSpec(i, 'value', e.target.value)} />
                          <button onClick={() => setForm(f => ({ ...f, specs: f.specs.filter((_, idx) => idx !== i) }))} className="p-2 text-red-400 hover:bg-red-400/10 rounded-lg">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs text-gray-400">Key Features</label>
                      <button onClick={() => setForm(f => ({ ...f, features: [...(f.features || []), ''] }))}
                        className="text-xs text-yellow-400 bg-yellow-400/10 px-3 py-1.5 rounded-lg hover:bg-yellow-400/20">+ Add</button>
                    </div>
                    <div className="space-y-2">
                      {(form.features || []).map((fe, i) => (
                        <div key={i} className="flex gap-2 items-center">
                          <span className="text-yellow-400 text-sm">✓</span>
                          <input className="admin-input flex-1" placeholder="e.g. Maintenance-free" value={fe} onChange={e => updateFeature(i, e.target.value)} />
                          <button onClick={() => setForm(f => ({ ...f, features: f.features.filter((_, idx) => idx !== i) }))} className="p-2 text-red-400 hover:bg-red-400/10 rounded-lg">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {saveError && <p className="mx-5 mb-2 text-red-400 text-sm bg-red-500/10 px-3 py-2 rounded-lg">{saveError}</p>}
            <div className="flex gap-3 p-5 border-t border-gray-800">
              <button onClick={() => { setModal(null); setSaveError(''); }} className="flex-1 py-2.5 rounded-xl border border-gray-700 text-gray-400 hover:bg-gray-800 transition-colors">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="flex-1 py-2.5 rounded-xl bg-yellow-400 text-gray-900 font-semibold hover:bg-yellow-300 transition-colors disabled:opacity-50">
                {saving ? 'Saving...' : <><Check className="w-4 h-4 inline mr-1" />Save Product</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
