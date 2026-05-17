import { useEffect, useState } from 'react';
import { Save, RefreshCw, Eye, EyeOff } from 'lucide-react';
import AdminLayout from './AdminLayout';
import ImageUploader from '../../components/admin/ImageUploader';

const ALL_COUNTRIES = [
  { code: 'SA', name: 'Saudi Arabia',  flag: 'https://flagcdn.com/w40/sa.png', currency: 'SAR' },
  { code: 'AE', name: 'UAE',           flag: 'https://flagcdn.com/w40/ae.png', currency: 'AED' },
  { code: 'EG', name: 'Egypt',         flag: 'https://flagcdn.com/w40/eg.png', currency: 'EGP' },
  { code: 'KW', name: 'Kuwait',        flag: 'https://flagcdn.com/w40/kw.png', currency: 'KWD' },
  { code: 'QA', name: 'Qatar',         flag: 'https://flagcdn.com/w40/qa.png', currency: 'QAR' },
  { code: 'BH', name: 'Bahrain',       flag: 'https://flagcdn.com/w40/bh.png', currency: 'BHD' },
  { code: 'OM', name: 'Oman',          flag: 'https://flagcdn.com/w40/om.png', currency: 'OMR' },
  { code: 'JO', name: 'Jordan',        flag: 'https://flagcdn.com/w40/jo.png', currency: 'JOD' },
  { code: 'MA', name: 'Morocco',       flag: 'https://flagcdn.com/w40/ma.png', currency: 'MAD' },
  { code: 'NG', name: 'Nigeria',       flag: 'https://flagcdn.com/w40/ng.png', currency: 'NGN' },
  { code: 'GH', name: 'Ghana',         flag: 'https://flagcdn.com/w40/gh.png', currency: 'GHS' },
  { code: 'KE', name: 'Kenya',         flag: 'https://flagcdn.com/w40/ke.png', currency: 'KES' },
  { code: 'US', name: 'USA',           flag: 'https://flagcdn.com/w40/us.png', currency: 'USD' },
  { code: 'GB', name: 'United Kingdom',flag: 'https://flagcdn.com/w40/gb.png', currency: 'GBP' },
  { code: 'CA', name: 'Canada',        flag: 'https://flagcdn.com/w40/ca.png', currency: 'CAD' },
  { code: 'DE', name: 'Germany',       flag: 'https://flagcdn.com/w40/de.png', currency: 'EUR' },
];

const API = '/api';

export default function AdminSettings() {
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const token = localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetch(`${API}/admin/settings`, { headers })
      .then(r => r.json())
      .then(d => { if (d.success) setSettings(d.data); });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    const res = await fetch(`${API}/admin/settings`, { method: 'PUT', headers, body: JSON.stringify(settings) });
    const data = await res.json();
    if (data.success) { setSettings(data.data); setSaved(true); setTimeout(() => setSaved(false), 2000); }
    setSaving(false);
  };

  const set = (key, val) => setSettings(s => ({ ...s, [key]: val }));

  const getEnabledCodes = () => {
    try { return JSON.parse(settings.enabled_countries || 'null') || ALL_COUNTRIES.map(c => c.code); }
    catch { return ALL_COUNTRIES.map(c => c.code); }
  };

  const toggleCountry = (code) => {
    const current = getEnabledCodes();
    const next = current.includes(code)
      ? current.filter(c => c !== code)
      : [...current, code];
    if (next.length === 0) return;
    set('enabled_countries', JSON.stringify(next));
  };

  if (!settings) return <AdminLayout><p className="text-gray-400 text-center py-20">Loading...</p></AdminLayout>;

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Site Settings</h1>
        <button onClick={handleSave} disabled={saving}
          className="flex items-center gap-2 bg-yellow-400 text-gray-900 font-semibold px-4 py-2 rounded-lg hover:bg-yellow-300 transition-colors disabled:opacity-50">
          {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saved ? 'Saved!' : 'Save Changes'}
        </button>
      </div>

      <div className="space-y-6">
        {/* Branding */}
        <section className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h2 className="font-semibold text-yellow-400 mb-4">🏷️ Branding</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Site Name</label>
              <input className="admin-input w-full" value={settings.site_name} onChange={e => set('site_name', e.target.value)} />
            </div>
            <div>
              <ImageUploader
                label="Logo"
                value={settings.site_logo}
                onChange={url => set('site_logo', url)}
                placeholder="https://... or upload file"
              />
            </div>
          </div>
        </section>

        {/* Colors */}
        <section className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h2 className="font-semibold text-yellow-400 mb-4">🎨 Colors</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Primary Color</label>
              <div className="flex gap-3 items-center">
                <input type="color" value={settings.primary_color} onChange={e => set('primary_color', e.target.value)}
                  className="w-12 h-10 rounded-lg border border-gray-700 bg-gray-800 cursor-pointer p-1" />
                <input className="admin-input flex-1" value={settings.primary_color} onChange={e => set('primary_color', e.target.value)} placeholder="#FFD700" />
              </div>
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Secondary Color</label>
              <div className="flex gap-3 items-center">
                <input type="color" value={settings.secondary_color} onChange={e => set('secondary_color', e.target.value)}
                  className="w-12 h-10 rounded-lg border border-gray-700 bg-gray-800 cursor-pointer p-1" />
                <input className="admin-input flex-1" value={settings.secondary_color} onChange={e => set('secondary_color', e.target.value)} placeholder="#1A1A1A" />
              </div>
            </div>
          </div>
          {/* Preview */}
          <div className="mt-4 p-4 rounded-lg border border-gray-700" style={{ backgroundColor: settings.secondary_color }}>
            <span className="px-4 py-2 rounded-lg font-bold text-sm" style={{ backgroundColor: settings.primary_color, color: settings.secondary_color }}>
              Preview Button
            </span>
            <span className="ml-3 text-sm" style={{ color: settings.primary_color }}>{settings.site_name}</span>
          </div>
        </section>

        {/* Hero Section */}
        <section className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h2 className="font-semibold text-yellow-400 mb-4">🖼️ Hero Section</h2>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Hero Title</label>
              <input className="admin-input w-full" value={settings.hero_title} onChange={e => set('hero_title', e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Hero Subtitle</label>
              <textarea className="admin-input w-full h-16 resize-none" value={settings.hero_subtitle} onChange={e => set('hero_subtitle', e.target.value)} />
            </div>
            <ImageUploader
              label="Hero Image"
              value={settings.hero_image}
              onChange={url => set('hero_image', url)}
              placeholder="https://... or upload from device"
            />
            {settings.hero_image && (
              <div className="mt-2 rounded-xl overflow-hidden border border-gray-700 aspect-video max-w-sm">
                <img src={settings.hero_image} alt="hero preview" className="w-full h-full object-cover" />
              </div>
            )}
          </div>
        </section>

        {/* Countries */}
        <section className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h2 className="font-semibold text-yellow-400 mb-1">🌍 Active Countries</h2>
          <p className="text-xs text-gray-500 mb-4">Choose which countries appear in the country selector for customers.</p>
          <div className="grid sm:grid-cols-2 gap-2">
            {ALL_COUNTRIES.map(c => {
              const enabled = getEnabledCodes().includes(c.code);
              return (
                <button
                  key={c.code}
                  onClick={() => toggleCountry(c.code)}
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition-colors ${
                    enabled
                      ? 'border-yellow-400/40 bg-yellow-400/5 text-white'
                      : 'border-gray-700 bg-gray-800/40 text-gray-500'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <img src={c.flag} alt={c.name} className="w-7 h-5 rounded object-cover flex-shrink-0" />
                    <span className="text-sm font-medium">{c.name}</span>
                    <span className="text-xs text-gray-500">{c.currency}</span>
                  </div>
                  {enabled
                    ? <Eye className="w-4 h-4 text-yellow-400 flex-shrink-0" />
                    : <EyeOff className="w-4 h-4 text-gray-600 flex-shrink-0" />}
                </button>
              );
            })}
          </div>
        </section>

        {/* Shipping */}
        <section className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h2 className="font-semibold text-yellow-400 mb-1">🚚 Shipping</h2>
          <p className="text-xs text-gray-500 mb-4">Control shipping fees shown to customers at checkout.</p>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Shipping Cost (USD)</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                <input
                  type="number" min="0" step="0.5"
                  className="admin-input w-full pl-7"
                  value={settings.shipping_cost ?? '15'}
                  onChange={e => set('shipping_cost', e.target.value)}
                  placeholder="15"
                />
              </div>
              <p className="text-xs text-gray-600 mt-1">Set to 0 for always-free shipping</p>
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Free Shipping Threshold (USD)</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                <input
                  type="number" min="0" step="5"
                  className="admin-input w-full pl-7"
                  value={settings.free_shipping_threshold ?? '200'}
                  onChange={e => set('free_shipping_threshold', e.target.value)}
                  placeholder="200"
                />
              </div>
              <p className="text-xs text-gray-600 mt-1">Orders above this amount get free shipping</p>
            </div>
          </div>
          <div className="mt-4 p-3 bg-gray-800 rounded-xl text-sm text-gray-400">
            Preview: Orders under <span className="text-white font-medium">${settings.free_shipping_threshold ?? 200}</span> pay{' '}
            <span className="text-yellow-400 font-medium">${settings.shipping_cost ?? 15}</span> shipping.
            Orders over <span className="text-white font-medium">${settings.free_shipping_threshold ?? 200}</span> get{' '}
            <span className="text-green-400 font-medium">FREE</span> shipping.
          </div>
        </section>

        {/* Payment */}
        <section className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h2 className="font-semibold text-yellow-400 mb-4">💳 Payment Methods</h2>
          <div className="space-y-4">
            <label className="flex items-center justify-between p-4 bg-gray-800 rounded-xl cursor-pointer hover:bg-gray-750">
              <div className="flex items-center gap-3">
                <span className="text-2xl">💬</span>
                <div>
                  <p className="font-medium">WhatsApp Orders</p>
                  <p className="text-xs text-gray-400">Customer sends order via WhatsApp</p>
                </div>
              </div>
              <input type="checkbox" checked={settings.payment_whatsapp_enabled === 'true'}
                onChange={e => set('payment_whatsapp_enabled', String(e.target.checked))}
                className="w-5 h-5 accent-yellow-400" />
            </label>
            {settings.payment_whatsapp_enabled === 'true' && (
              <div className="pl-4">
                <label className="text-xs text-gray-400 mb-1 block">WhatsApp Number</label>
                <input className="admin-input w-full max-w-xs" value={settings.whatsapp_number}
                  onChange={e => set('whatsapp_number', e.target.value)} placeholder="+966500000000" />
              </div>
            )}
            <label className="flex items-center justify-between p-4 bg-gray-800 rounded-xl cursor-pointer hover:bg-gray-750">
              <div className="flex items-center gap-3">
                <span className="text-2xl">💳</span>
                <div>
                  <p className="font-medium">Visa / Credit Card</p>
                  <p className="text-xs text-gray-400">Online card payment (requires payment gateway)</p>
                </div>
              </div>
              <input type="checkbox" checked={settings.payment_visa_enabled === 'true'}
                onChange={e => set('payment_visa_enabled', String(e.target.checked))}
                className="w-5 h-5 accent-yellow-400" />
            </label>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}
