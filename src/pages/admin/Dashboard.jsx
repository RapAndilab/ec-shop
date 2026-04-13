import { useState, useEffect } from 'react';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Link } from 'react-router-dom';
import { formatCurrency } from '../../utils/formatCurrency';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [recentUsers, setRecentUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [usersSnap, productsSnap, ordersSnap] = await Promise.all([
        getDocs(collection(db, 'users')),
        getDocs(collection(db, 'products')),
        getDocs(collection(db, 'orders')),
      ]);

      const users = usersSnap.docs.map((d) => d.data());
      const orders = ordersSnap.docs.map((d) => ({ orderId: d.id, ...d.data() }));

      setStats({
        totalUsers: users.length,
        buyers: users.filter((u) => u.role === 'buyer').length,
        sellers: users.filter((u) => u.role === 'seller').length,
        totalProducts: productsSnap.size,
        totalOrders: orders.length,
        pendingOrders: orders.filter((o) => o.status === 'pending').length,
        deliveredOrders: orders.filter((o) => o.status === 'delivered').length,
        cancelledOrders: orders.filter((o) => o.status === 'cancelled').length,
      });

      setRecentOrders(
        orders
          .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
          .slice(0, 5)
      );

      const sortedUsers = users
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
        .slice(0, 5);
      setRecentUsers(sortedUsers);
      setLoading(false);
    }
    load();
  }, []);

  if (loading) return <LoadingSpinner />;

  const statCards = [
    { label: 'Total Users', value: stats.totalUsers, sub: `${stats.buyers} buyers · ${stats.sellers} sellers`, color: 'bg-blue-50 text-blue-700', icon: '👥' },
    { label: 'Total Products', value: stats.totalProducts, sub: 'Listed', color: 'bg-indigo-50 text-indigo-700', icon: '📦' },
    { label: 'Total Orders', value: stats.totalOrders, sub: `${stats.pendingOrders} pending`, color: 'bg-orange-50 text-orange-700', icon: '🛒' },
    { label: 'Delivered Orders', value: stats.deliveredOrders, sub: `${stats.cancelledOrders} cancelled`, color: 'bg-green-50 text-green-700', icon: '✅' },
  ];

  const STATUS_COLORS = {
    pending: 'bg-yellow-100 text-yellow-700',
    confirmed: 'bg-blue-100 text-blue-700',
    preparing: 'bg-purple-100 text-purple-700',
    shipped: 'bg-indigo-100 text-indigo-700',
    delivered: 'bg-green-100 text-green-700',
    cancelled: 'bg-red-100 text-red-700',
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Admin Dashboard</h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map((s) => (
          <div key={s.label} className={`rounded-2xl p-5 ${s.color}`}>
            <div className="text-3xl mb-2">{s.icon}</div>
            <p className="text-3xl font-bold">{s.value}</p>
            <p className="font-semibold text-sm">{s.label}</p>
            <p className="text-xs opacity-70 mt-0.5">{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent orders */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">Recent Orders</h2>
            <Link to="/admin/orders" className="text-sm text-orange-500 hover:underline font-medium">View all</Link>
          </div>
          <div className="space-y-3">
            {recentOrders.map((o) => (
              <div key={o.orderId} className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-800 truncate">{o.buyerName}</p>
                  <p className="text-xs text-gray-400 font-mono">#{o.orderId.slice(-8).toUpperCase()}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_COLORS[o.status] || ''}`}>{o.status}</span>
                <p className="font-semibold text-sm">{formatCurrency(o.totalAmount)}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Recent signups */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">New Members</h2>
            <Link to="/admin/users" className="text-sm text-orange-500 hover:underline font-medium">View all</Link>
          </div>
          <div className="space-y-3">
            {recentUsers.map((u) => (
              <div key={u.uid} className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-bold text-sm flex-shrink-0">
                  {u.displayName?.[0]?.toUpperCase() || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-800 truncate">{u.displayName}</p>
                  <p className="text-xs text-gray-400 truncate">{u.email}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${u.role === 'seller' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                  {u.role}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
