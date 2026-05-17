import { useEffect, useState } from 'react';
import { Search, Shield, User, Mail, Phone, Calendar, Plus, Pencil, Trash2, X, Key, RefreshCw } from 'lucide-react';
import AdminLayout from './AdminLayout';
import ImageUploader from '../../components/admin/ImageUploader';

const API = '/api';
const ROLE_STYLE = {
  admin: 'bg-yellow-400/15 text-yellow-400 border border-yellow-400/30',
  customer: 'bg-blue-400/10 text-blue-400 border border-blue-400/20',
};
const empty = { name: '', email: '', password: '', phone: '', country: 'SA', role: 'customer', avatar: '' };

export default function AdminUsers() {
  const [users, setUsers]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [filter, setFilter]       = useState('all');
  const [modal, setModal]         = useState(null);
  const [form, setForm]           = useState(empty);
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState('');
  const [confirmDel, setConfirmDel] = useState(null);

  const token   = localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const load = () => {
    fetch(`${API}/admin/users`, { headers })
      .then(r => r.json())
      .then(d => { if (d.success) setUsers(d.data); })
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const filtered = users.filter(u => {
    const q = search.toLowerCase();
    const matchSearch = !search || u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q) || u.phone?.includes(search);
    return matchSearch && (filter === 'all' || u.role === filter);
  });

  const openAdd  = () => { setForm(empty); setError(''); setModal('add'); };
  const openEdit = (u) => {
    setForm({ name: u.name, email: u.email, password: '', phone: u.phone || '', country: u.country || 'SA', role: u.role, avatar: u.avatar || '', id: u.id });
    setError(''); setModal('edit');
  };

  const handleSave = async () => {
    setError('');
    if (!form.name || !form.email) return setError('Name and email are required');
    if (modal === 'add' && !form.password) return setError('Password is required for new users');
    setSaving(true);
    const url    = modal === 'add' ? `${API}/admin/users` : `${API}/admin/users/${form.id}`;
    const method = modal === 'add' ? 'POST' : 'PUT';
    const payload = { ...form };
    if (modal === 'edit' && !payload.password) delete payload.password;
    const res  = await fetch(url, { method, headers, body: JSON.stringify(payload) });
    const data = await res.json();
    if (data.success) { setModal(null); load(); }
    else setError(data.message || 'Failed to save');
    setSaving(false);
  };

  const handleDelete = async (id) => {
    await fetch(`${API}/admin/users/${id}`, { method: 'DELETE', headers });
    setConfirmDel(null); load();
  };

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <AdminLayout>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Users</h1>
          <p className="text-gray-400 text-sm mt-1">Manage all registered users and admins</p>
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 bg-yellow-400 text-gray-900 font-semibold px-4 py-2 rounded-lg hover:bg-yellow-300 transition-colors">
          <Plus className="w-4 h-4" /> Add User
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        {[
          { label: 'Total Users', value: users.length, color: 'text-white' },
          { label: 'Customers', value: users.filter(u => u.role === 'customer').length, color: 'text-blue-400' },
          { label: 'Admins', value: users.filter(u => u.role === 'admin').length, color: 'text-yellow-400' },
        ].map(s => (
          <div key={s.label} className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center">
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-gray-500 text-xs mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-4">
        <div className="relative flex-1 min-w-48">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input className="admin-input w-full pl-9" placeholder="Search name, email or phone..."
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-2">
          {['all', 'customer', 'admin'].map(r => (
            <button key={r} onClick={() => setFilter(r)}
              className={`px-3 py-2 rounded-lg text-sm capitalize transition-colors ${filter === r ? 'bg-yellow-400 text-gray-900 font-semibold' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="text-center py-20 text-gray-400">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 bg-gray-900 border border-gray-800 rounded-2xl">
          <User className="w-12 h-12 text-gray-700 mx-auto mb-3" />
          <p className="text-gray-500">No users found</p>
        </div>
      ) : (
        <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-800/60 text-gray-400 text-xs uppercase">
                <th className="px-5 py-3 text-left">User</th>
                <th className="px-5 py-3 text-left">Contact</th>
                <th className="px-5 py-3 text-left">Role</th>
                <th className="px-5 py-3 text-left">Joined</th>
                <th className="px-5 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {filtered.map(u => (
                <tr key={u.id} className="hover:bg-gray-800/30 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      {u.avatar
                        ? <img src={u.avatar} alt={u.name} className="w-9 h-9 rounded-full object-cover flex-shrink-0 border border-gray-700" />
                        : <div className="w-9 h-9 rounded-full bg-gradient-to-br from-yellow-400 to-yellow-600 flex items-center justify-center text-gray-900 font-bold text-sm flex-shrink-0">
                            {u.name?.[0]?.toUpperCase() || '?'}
                          </div>
                      }
                      <div>
                        <p className="font-medium text-white">{u.name}</p>
                        <p className="text-gray-500 text-xs">{u.country || '—'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 space-y-0.5">
                    <div className="flex items-center gap-1.5 text-gray-300 text-xs"><Mail className="w-3.5 h-3.5 text-gray-500" />{u.email}</div>
                    {u.phone && <div className="flex items-center gap-1.5 text-gray-400 text-xs"><Phone className="w-3.5 h-3.5 text-gray-500" />{u.phone}</div>}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-medium ${ROLE_STYLE[u.role]}`}>
                      {u.role === 'admin' ? <Shield className="w-3 h-3" /> : <User className="w-3 h-3" />}
                      {u.role}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-1.5 text-gray-400 text-xs"><Calendar className="w-3.5 h-3.5" />{u.created_at?.slice(0, 10)}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex gap-2">
                      <button onClick={() => openEdit(u)} className="p-1.5 rounded-lg bg-gray-800 hover:bg-yellow-400/10 hover:text-yellow-400 text-gray-400 transition-colors">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button onClick={() => setConfirmDel(u)} className="p-1.5 rounded-lg bg-gray-800 hover:bg-red-400/10 hover:text-red-400 text-gray-400 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-5 py-3 border-t border-gray-800 text-xs text-gray-500">
            Showing {filtered.length} of {users.length} users
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {confirmDel && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center px-4">
          <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 max-w-sm w-full">
            <h3 className="text-lg font-bold mb-2">Delete User?</h3>
            <p className="text-gray-400 text-sm mb-6">Delete <span className="text-white font-medium">"{confirmDel.name}"</span>? This cannot be undone.</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setConfirmDel(null)} className="px-4 py-2 rounded-lg bg-gray-800 text-gray-300 hover:bg-gray-700 text-sm transition-colors">Cancel</button>
              <button onClick={() => handleDelete(confirmDel.id)} className="px-4 py-2 rounded-lg bg-red-500 text-white hover:bg-red-600 text-sm font-semibold flex items-center gap-2 transition-colors">
                <Trash2 className="w-4 h-4" /> Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-start justify-center overflow-y-auto py-8 px-4">
          <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-lg">
            <div className="flex items-center justify-between p-5 border-b border-gray-800">
              <h2 className="font-bold text-lg">{modal === 'add' ? 'Add New User' : 'Edit User'}</h2>
              <button onClick={() => setModal(null)} className="p-1.5 hover:bg-gray-800 rounded-lg text-gray-400"><X className="w-5 h-5" /></button>
            </div>

            <div className="p-5 space-y-4">
              {/* Avatar */}
              <ImageUploader label="Profile Picture" value={form.avatar} onChange={url => set('avatar', url)} placeholder="https://... or upload file" />

              {/* Name + Email */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">Full Name *</label>
                  <input className="admin-input w-full" value={form.name} onChange={e => set('name', e.target.value)} placeholder="John Doe" />
                </div>
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">Email *</label>
                  <input className="admin-input w-full" type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="john@example.com" />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="text-xs text-gray-400 mb-1 flex items-center gap-1.5">
                  <Key className="w-3 h-3" />
                  {modal === 'edit' ? 'New Password (leave blank to keep current)' : 'Password *'}
                </label>
                <input className="admin-input w-full" type="password" value={form.password}
                  onChange={e => set('password', e.target.value)}
                  placeholder={modal === 'edit' ? 'Leave blank to keep unchanged' : 'Min 6 characters'} />
              </div>

              {/* Phone + Country */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">Phone</label>
                  <input className="admin-input w-full" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+966..." />
                </div>
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">Country</label>
                  <input className="admin-input w-full" value={form.country} onChange={e => set('country', e.target.value)} placeholder="SA" />
                </div>
              </div>

              {/* Role */}
              <div>
                <label className="text-xs text-gray-400 mb-2 block">Role</label>
                <div className="flex gap-3">
                  {['customer', 'admin'].map(r => (
                    <button key={r} onClick={() => set('role', r)}
                      className={`flex-1 py-2 rounded-lg text-sm capitalize font-medium transition-colors border ${form.role === r ? 'bg-yellow-400 text-gray-900 border-yellow-400' : 'bg-gray-800 text-gray-400 border-gray-700 hover:border-gray-600'}`}>
                      {r === 'admin' ? '🛡️ Admin' : '👤 Customer'}
                    </button>
                  ))}
                </div>
              </div>

              {error && <p className="text-red-400 text-sm bg-red-500/10 px-3 py-2 rounded-lg">{error}</p>}
            </div>

            <div className="flex gap-3 p-5 border-t border-gray-800">
              <button onClick={() => setModal(null)} className="flex-1 py-2 rounded-lg bg-gray-800 text-gray-300 hover:bg-gray-700 text-sm transition-colors">Cancel</button>
              <button onClick={handleSave} disabled={saving}
                className="flex-1 py-2 rounded-lg bg-yellow-400 text-gray-900 font-semibold hover:bg-yellow-300 text-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                {saving && <RefreshCw className="w-4 h-4 animate-spin" />}
                {saving ? 'Saving...' : modal === 'add' ? 'Create User' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
