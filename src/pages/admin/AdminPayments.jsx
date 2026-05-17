import { useEffect, useState } from 'react';
import { Save, RefreshCw, MessageCircle, CreditCard, CheckCircle, XCircle, Phone, Link, AlertCircle, DollarSign, TrendingUp, Clock, BarChart3 } from 'lucide-react';
import AdminLayout from './AdminLayout';

const API = '/api';

export default function AdminPayments() {
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('settings');
  const [transactions, setTransactions] = useState([]);
  const [stats, setStats] = useState(null);
  const [loadingTxn, setLoadingTxn] = useState(false);
  const token = localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const loadTransactions = () => {
    setLoadingTxn(true);
    Promise.all([
      fetch(`${API}/payments/transactions`, { headers }).then(r => r.json()),
      fetch(`${API}/payments/stats`, { headers }).then(r => r.json()),
    ]).then(([txnRes, statsRes]) => {
      if (txnRes.success) setTransactions(txnRes.transactions || []);
      if (statsRes.success) setStats(statsRes.data);
    }).catch(() => {}).finally(() => setLoadingTxn(false));
  };

  useEffect(() => {
    fetch(`${API}/admin/settings`, { headers })
      .then(r => r.json())
      .then(d => { if (d.success) setSettings(d.data); });
  }, []);

  useEffect(() => {
    if (tab === 'transactions') loadTransactions();
  }, [tab]);

  const handleSave = async () => {
    setSaving(true);
    setError('');
    const res = await fetch(`${API}/admin/settings`, { method: 'PUT', headers, body: JSON.stringify(settings) });
    const data = await res.json();
    if (data.success) {
      setSettings(data.data);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } else {
      setError(data.message);
    }
    setSaving(false);
  };

  const set = (key, val) => setSettings(s => ({ ...s, [key]: val }));

  const whatsappEnabled = settings?.payment_whatsapp_enabled === 'true';
  const visaEnabled = settings?.payment_visa_enabled === 'true';

  // Generate WhatsApp preview link
  const waLink = `https://wa.me/${settings?.whatsapp_number?.replace(/\D/g, '')}?text=Hello%2C%20I%20want%20to%20order`;

  if (!settings) return (
    <AdminLayout>
      <div className="flex items-center justify-center py-32">
        <RefreshCw className="w-6 h-6 text-yellow-400 animate-spin" />
      </div>
    </AdminLayout>
  );

  const STATUS_BADGE = {
    paid: 'bg-green-500/10 text-green-400 border-green-500/20',
    pending: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
    failed: 'bg-red-500/10 text-red-400 border-red-500/20',
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Payments</h1>
          <p className="text-gray-400 text-sm mt-1">Manage payment gateways and view transactions</p>
        </div>
        {tab === 'settings' && (
          <button onClick={handleSave} disabled={saving}
            className="flex items-center gap-2 bg-yellow-400 text-gray-900 font-semibold px-5 py-2.5 rounded-xl hover:bg-yellow-300 transition-colors disabled:opacity-50">
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saved ? '✓ Saved!' : 'Save Changes'}
          </button>
        )}
        {tab === 'transactions' && (
          <button onClick={loadTransactions} disabled={loadingTxn}
            className="flex items-center gap-2 bg-gray-800 text-white font-semibold px-4 py-2 rounded-xl hover:bg-gray-700 transition-colors disabled:opacity-50">
            <RefreshCw className={`w-4 h-4 ${loadingTxn ? 'animate-spin' : ''}`} /> Refresh
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-900 rounded-xl p-1 w-fit">
        {[{ id: 'settings', label: 'Gateway Settings', icon: CreditCard },
          { id: 'transactions', label: 'Transactions', icon: BarChart3 }].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === t.id ? 'bg-yellow-400 text-gray-900' : 'text-gray-400 hover:text-white'
            }`}>
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {error}
        </div>
      )}

      {/* ═══ SETTINGS TAB ═══ */}
      {tab === 'settings' && <>
      {/* Active methods summary */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className={`rounded-xl border p-4 flex items-center gap-3 ${whatsappEnabled ? 'border-green-500/30 bg-green-500/5' : 'border-gray-800 bg-gray-900 opacity-50'}`}>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${whatsappEnabled ? 'bg-green-500/20' : 'bg-gray-800'}`}>
            <MessageCircle className={`w-5 h-5 ${whatsappEnabled ? 'text-green-400' : 'text-gray-500'}`} />
          </div>
          <div>
            <p className="font-semibold text-sm">WhatsApp</p>
            <p className={`text-xs ${whatsappEnabled ? 'text-green-400' : 'text-gray-500'}`}>{whatsappEnabled ? 'Active' : 'Disabled'}</p>
          </div>
          {whatsappEnabled ? <CheckCircle className="w-4 h-4 text-green-400 ml-auto" /> : <XCircle className="w-4 h-4 text-gray-600 ml-auto" />}
        </div>
        <div className={`rounded-xl border p-4 flex items-center gap-3 ${visaEnabled ? 'border-blue-500/30 bg-blue-500/5' : 'border-gray-800 bg-gray-900 opacity-50'}`}>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${visaEnabled ? 'bg-blue-500/20' : 'bg-gray-800'}`}>
            <CreditCard className={`w-5 h-5 ${visaEnabled ? 'text-blue-400' : 'text-gray-500'}`} />
          </div>
          <div>
            <p className="font-semibold text-sm">Visa / Card</p>
            <p className={`text-xs ${visaEnabled ? 'text-blue-400' : 'text-gray-500'}`}>{visaEnabled ? 'Active' : 'Disabled'}</p>
          </div>
          {visaEnabled ? <CheckCircle className="w-4 h-4 text-blue-400 ml-auto" /> : <XCircle className="w-4 h-4 text-gray-600 ml-auto" />}
        </div>
      </div>

      {/* WhatsApp Section */}
      <div className={`bg-gray-900 border rounded-2xl overflow-hidden mb-4 transition-all ${whatsappEnabled ? 'border-green-500/30' : 'border-gray-800'}`}>
        <div className="flex items-center justify-between p-5 border-b border-gray-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center">
              <MessageCircle className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <p className="font-semibold">WhatsApp Orders</p>
              <p className="text-xs text-gray-400">Customer clicks a button to send order via WhatsApp</p>
            </div>
          </div>
          {/* Toggle Switch */}
          <button onClick={() => set('payment_whatsapp_enabled', String(!whatsappEnabled))}
            className={`relative w-12 h-6 rounded-full transition-colors ${whatsappEnabled ? 'bg-green-500' : 'bg-gray-700'}`}>
            <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${whatsappEnabled ? 'translate-x-6' : ''}`} />
          </button>
        </div>

        {whatsappEnabled && (
          <div className="p-5 space-y-4">
            <div>
              <label className="text-xs text-gray-400 mb-1.5 flex items-center gap-1.5 block">
                <Phone className="w-3.5 h-3.5" /> WhatsApp Number (with country code)
              </label>
              <input className="admin-input w-full max-w-sm" value={settings.whatsapp_number}
                onChange={e => set('whatsapp_number', e.target.value)}
                placeholder="+966500000000" />
              <p className="text-xs text-gray-500 mt-1">e.g. +966512345678 for Saudi Arabia</p>
            </div>

            {/* Preview */}
            <div className="bg-gray-800 rounded-xl p-4">
              <p className="text-xs text-gray-400 mb-2 flex items-center gap-1.5">
                <Link className="w-3.5 h-3.5" /> Preview Link
              </p>
              <a href={waLink} target="_blank" rel="noopener noreferrer"
                className="text-green-400 text-sm break-all hover:underline">{waLink}</a>
            </div>

            {/* Preview button as customer sees it */}
            <div className="bg-gray-800 rounded-xl p-4">
              <p className="text-xs text-gray-400 mb-3">Customer button preview:</p>
              <a href={waLink} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-green-500 text-white px-5 py-2.5 rounded-xl font-semibold text-sm hover:bg-green-400 transition-colors">
                <MessageCircle className="w-4 h-4" />
                Order via WhatsApp
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Visa / Card Section */}
      <div className={`bg-gray-900 border rounded-2xl overflow-hidden transition-all ${visaEnabled ? 'border-blue-500/30' : 'border-gray-800'}`}>
        <div className="flex items-center justify-between p-5 border-b border-gray-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
              <CreditCard className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <p className="font-semibold">Visa / Credit Card</p>
              <p className="text-xs text-gray-400">Online payment gateway integration</p>
            </div>
          </div>
          <button onClick={() => set('payment_visa_enabled', String(!visaEnabled))}
            className={`relative w-12 h-6 rounded-full transition-colors ${visaEnabled ? 'bg-blue-500' : 'bg-gray-700'}`}>
            <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${visaEnabled ? 'translate-x-6' : ''}`} />
          </button>
        </div>

        {visaEnabled && (
          <div className="p-5 space-y-4">
            <div className="bg-yellow-400/5 border border-yellow-400/20 rounded-xl p-4 flex items-start gap-3">
              <AlertCircle className="w-4 h-4 text-yellow-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-yellow-400 text-sm font-medium">Payment Gateway Required</p>
                <p className="text-gray-400 text-xs mt-1">To accept card payments you need to integrate a payment gateway like Stripe, Moyasar (Saudi), or Paystack (Nigeria). Add your API keys below.</p>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-400 mb-1.5 block">Gateway Provider</label>
                <select className="admin-input w-full"
                  value={settings.payment_gateway || 'stripe'}
                  onChange={e => set('payment_gateway', e.target.value)}>
                  <option value="stripe">Stripe</option>
                  <option value="moyasar">Moyasar (Saudi Arabia)</option>
                  <option value="paystack">Paystack (Nigeria)</option>
                  <option value="telr">Telr (UAE)</option>
                  <option value="paymob">Paymob (Egypt / MENA)</option>
                  <option value="paypal">PayPal (Global)</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-400 mb-1.5 block">Public Key</label>
                <input className="admin-input w-full" placeholder="pk_live_..."
                  value={settings.payment_public_key || ''}
                  onChange={e => set('payment_public_key', e.target.value)} />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs text-gray-400 mb-1.5 block">Secret Key / API Key</label>
                <input type="password" className="admin-input w-full" placeholder="sk_live_..."
                  value={settings.payment_secret_key || ''}
                  onChange={e => set('payment_secret_key', e.target.value)} />
              </div>
            </div>

            {/* Paymob extra fields */}
            {settings.payment_gateway === 'paymob' && (
              <div className="grid md:grid-cols-2 gap-3 mt-3">
                <div>
                  <label className="text-xs text-gray-400 mb-1.5 block">Integration ID</label>
                  <input className="admin-input w-full" placeholder="123456"
                    value={settings.payment_paymob_integration_id || ''}
                    onChange={e => set('payment_paymob_integration_id', e.target.value)} />
                  <p className="text-xs text-gray-500 mt-1">Found in Paymob Dashboard → Integration ID</p>
                </div>
                <div>
                  <label className="text-xs text-gray-400 mb-1.5 block">iFrame ID</label>
                  <input className="admin-input w-full" placeholder="789012"
                    value={settings.payment_paymob_iframe_id || ''}
                    onChange={e => set('payment_paymob_iframe_id', e.target.value)} />
                  <p className="text-xs text-gray-500 mt-1">Found in Paymob Dashboard → iFrames</p>
                </div>
              </div>
            )}

            {/* PayPal sandbox toggle */}
            {settings.payment_gateway === 'paypal' && (
              <div className="mt-3 flex items-center gap-3 bg-gray-800 rounded-xl p-3">
                <button onClick={() => set('payment_paypal_sandbox', String(settings.payment_paypal_sandbox !== 'true'))}
                  className={`relative w-10 h-5 rounded-full transition-colors ${settings.payment_paypal_sandbox === 'true' ? 'bg-yellow-500' : 'bg-gray-600'}`}>
                  <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${settings.payment_paypal_sandbox === 'true' ? 'translate-x-5' : ''}`} />
                </button>
                <div>
                  <p className="text-sm font-medium">Sandbox Mode</p>
                  <p className="text-xs text-gray-500">{settings.payment_paypal_sandbox === 'true' ? 'Using sandbox (testing)' : 'Using live (production)'}</p>
                </div>
              </div>
            )}

            {/* Card logos */}
            <div>
              <p className="text-xs text-gray-400 mb-2">Accepted Cards</p>
              <div className="flex gap-2">
                {['Visa', 'Mastercard', 'Mada', 'Amex'].map(card => (
                  <span key={card} className="px-3 py-1 bg-gray-800 rounded-lg text-xs text-gray-300 border border-gray-700">{card}</span>
                ))}
              </div>
            </div>
          </div>
        )}

        {!visaEnabled && (
          <div className="px-5 py-3 text-xs text-gray-600">Enable to configure card payment settings</div>
        )}
      </div>

      {/* Webhook URL info */}
      {visaEnabled && (
        <div className="mt-4 bg-gray-900 border border-gray-800 rounded-2xl p-5">
          <p className="text-sm font-semibold mb-2">Webhook URL</p>
          <p className="text-xs text-gray-400 mb-2">Set this URL in your payment gateway dashboard to receive payment confirmations:</p>
          <code className="text-xs text-primary-yellow bg-gray-800 px-3 py-2 rounded-lg block break-all">
            {`${window.location.origin.replace(':3000', ':5000')}/api/payments/webhook/${settings.payment_gateway || 'stripe'}`}
          </code>
        </div>
      )}
      </>}

      {/* ═══ TRANSACTIONS TAB ═══ */}
      {tab === 'transactions' && <>
        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <div className="flex items-center gap-2 text-gray-400 text-xs mb-2"><DollarSign className="w-4 h-4" /> Total Revenue</div>
              <p className="text-xl font-bold text-green-400">${stats.totalRevenue?.toFixed(2) || '0.00'}</p>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <div className="flex items-center gap-2 text-gray-400 text-xs mb-2"><TrendingUp className="w-4 h-4" /> Total Transactions</div>
              <p className="text-xl font-bold text-white">{stats.totalTransactions || 0}</p>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <div className="flex items-center gap-2 text-gray-400 text-xs mb-2"><CheckCircle className="w-4 h-4" /> Paid</div>
              <p className="text-xl font-bold text-green-400">{stats.paidTransactions || 0}</p>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <div className="flex items-center gap-2 text-gray-400 text-xs mb-2"><Clock className="w-4 h-4" /> Pending</div>
              <p className="text-xl font-bold text-yellow-400">{stats.pendingTransactions || 0}</p>
            </div>
          </div>
        )}

        {/* Gateway breakdown */}
        {stats?.byGateway?.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            {stats.byGateway.map(gw => (
              <div key={gw.gateway} className="bg-gray-900 border border-gray-800 rounded-xl p-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
                  {gw.gateway === 'whatsapp' ? <MessageCircle className="w-4 h-4 text-green-400" /> : <CreditCard className="w-4 h-4 text-blue-400" />}
                </div>
                <div>
                  <p className="text-xs font-semibold capitalize">{gw.gateway}</p>
                  <p className="text-xs text-gray-500">{gw.count} txn · ${gw.revenue?.toFixed(0) || 0}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Transactions Table */}
        {loadingTxn ? (
          <div className="flex items-center justify-center py-16">
            <RefreshCw className="w-6 h-6 text-yellow-400 animate-spin" />
          </div>
        ) : transactions.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <CreditCard className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No transactions yet</p>
            <p className="text-xs mt-1">Transactions will appear here when customers make payments</p>
          </div>
        ) : (
          <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-800 text-gray-400 text-xs">
                    <th className="text-left px-4 py-3 font-medium">ID</th>
                    <th className="text-left px-4 py-3 font-medium">Customer</th>
                    <th className="text-left px-4 py-3 font-medium">Gateway</th>
                    <th className="text-left px-4 py-3 font-medium">Amount</th>
                    <th className="text-left px-4 py-3 font-medium">Status</th>
                    <th className="text-left px-4 py-3 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map(txn => (
                    <tr key={txn.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs text-gray-400">{txn.id?.slice(0, 8)}...</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-sm">{txn.user_name || 'Unknown'}</p>
                        <p className="text-xs text-gray-500">{txn.user_email || ''}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-gray-800 text-xs capitalize">
                          {txn.gateway === 'whatsapp' ? <MessageCircle className="w-3 h-3 text-green-400" /> : <CreditCard className="w-3 h-3 text-blue-400" />}
                          {txn.gateway}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold">{txn.currency} {txn.amount?.toFixed(2)}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium border ${STATUS_BADGE[txn.status] || STATUS_BADGE.pending}`}>
                          {txn.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400">{new Date(txn.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </>}
    </AdminLayout>
  );
}
