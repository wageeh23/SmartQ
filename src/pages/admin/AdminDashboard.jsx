import { useEffect, useState } from 'react';
import { Package, ShoppingBag, Users, DollarSign, Clock, TrendingUp } from 'lucide-react';
import AdminLayout from './AdminLayout';

const API = '/api';

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <p className="text-gray-400 text-sm">{label}</p>
        <p className="text-2xl font-bold">{value}</p>
      </div>
    </div>
  );
}

const STATUS_COLORS = {
  pending: 'bg-yellow-500/20 text-yellow-400',
  processing: 'bg-blue-500/20 text-blue-400',
  shipped: 'bg-purple-500/20 text-purple-400',
  delivered: 'bg-green-500/20 text-green-400',
  cancelled: 'bg-red-500/20 text-red-400',
};

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(`${API}/admin/stats`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => { if (d.success) setStats(d.data); })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <AdminLayout><div className="text-gray-400 text-center py-20">Loading...</div></AdminLayout>;

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Package} label="Total Products" value={stats?.totalProducts} color="bg-yellow-400/10 text-yellow-400" />
        <StatCard icon={ShoppingBag} label="Total Orders" value={stats?.totalOrders} color="bg-blue-400/10 text-blue-400" />
        <StatCard icon={Users} label="Customers" value={stats?.totalUsers} color="bg-green-400/10 text-green-400" />
        <StatCard icon={DollarSign} label="Revenue" value={`$${(stats?.totalRevenue || 0).toFixed(0)}`} color="bg-purple-400/10 text-purple-400" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Clock className="w-5 h-5 text-yellow-400" />
            <h2 className="font-semibold">Recent Orders</h2>
            <span className="ml-auto bg-yellow-400/10 text-yellow-400 text-xs px-2 py-0.5 rounded-full">{stats?.pendingOrders} pending</span>
          </div>
          <div className="space-y-3">
            {stats?.recentOrders?.length === 0 && <p className="text-gray-500 text-sm text-center py-4">No orders yet</p>}
            {stats?.recentOrders?.map(order => (
              <div key={order.id} className="flex items-center justify-between p-3 bg-gray-800 rounded-lg">
                <div>
                  <p className="text-sm font-medium">{order.user_name || 'Guest'}</p>
                  <p className="text-xs text-gray-400">{order.created_at?.slice(0, 10)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold">${order.final_amount?.toFixed(2)}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[order.order_status]}`}>
                    {order.order_status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Products */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-yellow-400" />
            <h2 className="font-semibold">Top Products</h2>
          </div>
          <div className="space-y-3">
            {stats?.topProducts?.length === 0 && <p className="text-gray-500 text-sm text-center py-4">No products sold yet</p>}
            {stats?.topProducts?.map((p, i) => (
              <div key={i} className="flex items-center gap-3 p-3 bg-gray-800 rounded-lg">
                <span className="w-6 h-6 rounded-full bg-yellow-400/10 text-yellow-400 text-xs flex items-center justify-center font-bold">{i + 1}</span>
                <img src={p.image} alt={p.name} className="w-10 h-10 rounded-lg object-cover" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{p.name}</p>
                  <p className="text-xs text-gray-400">${p.price}</p>
                </div>
                <span className="text-xs text-gray-400">{p.total_sold} sold</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
