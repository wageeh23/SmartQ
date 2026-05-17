import { useEffect, useState } from 'react';
import AdminLayout from './AdminLayout';

const API = '/api';
const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
const STATUS_COLORS = {
  pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  processing: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  shipped: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  delivered: 'bg-green-500/20 text-green-400 border-green-500/30',
  cancelled: 'bg-red-500/20 text-red-400 border-red-500/30',
};

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [expanded, setExpanded] = useState(null);
  const token = localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const load = () => {
    const url = filter ? `${API}/admin/orders?status=${filter}` : `${API}/admin/orders`;
    fetch(url, { headers }).then(r => r.json()).then(d => { if (d.success) setOrders(d.data); }).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [filter]);

  const updateStatus = async (id, orderStatus) => {
    await fetch(`${API}/admin/orders/${id}/status`, { method: 'PUT', headers, body: JSON.stringify({ orderStatus }) });
    load();
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Orders</h1>
        <div className="flex gap-2">
          <button onClick={() => setFilter('')} className={`px-3 py-1.5 rounded-lg text-sm ${!filter ? 'bg-yellow-400 text-gray-900 font-semibold' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>All</button>
          {ORDER_STATUSES.map(s => (
            <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 rounded-lg text-sm capitalize ${filter === s ? 'bg-yellow-400 text-gray-900 font-semibold' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}>{s}</button>
          ))}
        </div>
      </div>

      {loading ? <p className="text-gray-400 text-center py-20">Loading...</p> : orders.length === 0 ? (
        <div className="text-center py-20 text-gray-500">No orders found</div>
      ) : (
        <div className="space-y-3">
          {orders.map(order => (
            <div key={order.id} className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
              <div className="flex items-center gap-4 p-4 cursor-pointer hover:bg-gray-800/50" onClick={() => setExpanded(expanded === order.id ? null : order.id)}>
                <div className="flex-1 grid grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-gray-400 text-xs">Customer</p>
                    <p className="font-medium">{order.user_name || 'Guest'}</p>
                    <p className="text-gray-500 text-xs">{order.user_email}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs">Date</p>
                    <p className="font-medium">{order.created_at?.slice(0, 10)}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs">Total</p>
                    <p className="font-bold text-yellow-400">${order.final_amount?.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs mb-1">Status</p>
                    <select value={order.order_status} onClick={e => e.stopPropagation()}
                      onChange={e => updateStatus(order.id, e.target.value)}
                      className={`text-xs px-2 py-1 rounded-lg border cursor-pointer bg-transparent font-medium ${STATUS_COLORS[order.order_status]}`}>
                      {ORDER_STATUSES.map(s => <option key={s} value={s} className="bg-gray-900 text-white">{s}</option>)}
                    </select>
                  </div>
                </div>
                <span className="text-gray-600 text-xs">{expanded === order.id ? '▲' : '▼'}</span>
              </div>

              {expanded === order.id && (
                <div className="border-t border-gray-800 p-4 bg-gray-800/30">
                  <div className="grid md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-400 text-xs mb-2">Order Items</p>
                      <div className="space-y-2">
                        {order.items?.map((item, i) => (
                          <div key={i} className="flex items-center gap-3 p-2 bg-gray-900 rounded-lg">
                            <img src={item.image} alt={item.name} className="w-10 h-10 rounded-lg object-cover" />
                            <div className="flex-1">
                              <p className="font-medium text-xs">{item.name}</p>
                              <p className="text-gray-400 text-xs">x{item.quantity} × ${item.price}</p>
                            </div>
                            <p className="font-semibold text-yellow-400">${(item.price * item.quantity).toFixed(2)}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-gray-400 text-xs mb-2">Shipping Address</p>
                      <div className="p-3 bg-gray-900 rounded-lg text-sm text-gray-300">
                        <p>{order.shipping_street}</p>
                        <p>{order.shipping_city}, {order.shipping_state}</p>
                        <p>{order.shipping_country} {order.shipping_zip}</p>
                      </div>
                      <div className="mt-3 p-3 bg-gray-900 rounded-lg text-sm">
                        <div className="flex justify-between text-gray-400"><span>Subtotal</span><span>${order.total_amount?.toFixed(2)}</span></div>
                        <div className="flex justify-between text-gray-400"><span>Shipping</span><span>${order.shipping_cost?.toFixed(2)}</span></div>
                        <div className="flex justify-between font-bold text-yellow-400 border-t border-gray-700 mt-2 pt-2"><span>Total</span><span>${order.final_amount?.toFixed(2)}</span></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
