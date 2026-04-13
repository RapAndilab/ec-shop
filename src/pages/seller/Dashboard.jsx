import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency } from '../../utils/formatCurrency';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function SellerDashboard() {
  const { currentUser, userProfile } = useAuth();
  const [stats, setStats] = useState(null);
  const [lowStock, setLowStock] = useState([]);
  const [recentOrders, setRecentOrders] = useState([]);
  const [hasStore, setHasStore] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      // Check store exists
      const storeSnap = await getDoc(doc(db, 'stores', currentUser.uid));
      if (!storeSnap.exists()) {
        setHasStore(false);
        setLoading(false);
        return;
      }

      // Load products
      const pSnap = await getDocs(query(collection(db, 'products'), where('sellerId', '==', currentUser.uid)));
      const products = pSnap.docs.map((d) => ({ ...d.data(), productId: d.id }));

      // Load orders
      const oSnap = await getDocs(query(collection(db, 'orders'), where('sellerId', '==', currentUser.uid)));
      const orders = oSnap.docs.map((d) => ({ ...d.data(), orderId: d.id }));

      const totalRevenue = orders
        .filter((o) => o.status === 'delivered')
        .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

      setStats({
        totalProducts: products.length,
        pendingOrders: orders.filter((o) => o.status === 'pending').length,
        activeOrders: orders.filter((o) => ['confirmed', 'preparing', 'shipped'].includes(o.status)).length,
        completedOrders: orders.filter((o) => o.status === 'delivered').length,
        totalRevenue,
      });

      setLowStock(products.filter((p) => p.stockQuantity <= 5 && p.stockQuantity > 0));
      setRecentOrders(
        orders
          .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
          .slice(0, 5)
      );
      setLoading(false);
    }
    load();
  }, [currentUser.uid]);

  if (loading) return <LoadingSpinner />;

  if (!hasStore) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="text-6xl mb-4">🏪</div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Set up your store first!</h2>
        <p className="text-gray-500 mb-8">Before you can sell, complete your store profile.</p>
        <Link
          to="/seller/store-setup"
          className="px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl transition-colors"
        >
          Set Up My Store
        </Link>
      </div>
    );
  }

  const statCards = [
    { label: 'Total Products', value: stats?.totalProducts ?? 0, icon: '📦', color: 'bg-blue-50 text-blue-700' },
    { label: 'Pending Orders', value: stats?.pendingOrders ?? 0, icon: '⏳', color: 'bg-yellow-50 text-yellow-700' },
    { label: 'Active Orders', value: stats?.activeOrders ?? 0, icon: '🚚', color: 'bg-purple-50 text-purple-700' },
    { label: 'Revenue (Delivered)', value: formatCurrency(stats?.totalRevenue ?? 0), icon: '💰', color: 'bg-green-50 text-green-700' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {userProfile?.displayName}! 👋
        </h1>
        <p className="text-gray-500 mt-1">Here's how your store is doing today.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map((s) => (
          <div key={s.label} className={`rounded-2xl p-5 ${s.color}`}>
            <div className="text-3xl mb-2">{s.icon}</div>
            <p className="text-2xl font-bold">{s.value}</p>
            <p className="text-sm font-medium opacity-80">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low stock alerts */}
        {lowStock.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-yellow-200 p-6">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-yellow-500 text-xl">⚠</span>
              <h2 className="text-lg font-bold text-gray-900">Low Stock Alerts</h2>
            </div>
            <div className="space-y-3">
              {lowStock.map((p) => (
                <div key={p.productId} className="flex items-center gap-3">
                  <img src={p.images?.[0] || ''} alt={p.name} className="w-10 h-10 rounded-lg object-cover bg-gray-100" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-800 truncate">{p.name}</p>
                  </div>
                  <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-lg text-sm font-semibold">
                    {p.stockQuantity} left
                  </span>
                </div>
              ))}
            </div>
            <Link to="/seller/products" className="mt-4 block text-sm text-orange-500 hover:underline font-medium">
              Manage products →
            </Link>
          </div>
        )}

        {/* Recent orders */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">Recent Orders</h2>
            <Link to="/seller/orders" className="text-sm text-orange-500 hover:underline font-medium">View all</Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="text-gray-400 text-sm py-4 text-center">No orders yet</p>
          ) : (
            <div className="space-y-3">
              {recentOrders.map((o) => (
                <div key={o.orderId} className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-800 truncate">{o.buyerName}</p>
                    <p className="text-xs text-gray-400 font-mono">#{o.orderId.slice(-8).toUpperCase()}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
                    { pending: 'bg-yellow-100 text-yellow-700', confirmed: 'bg-blue-100 text-blue-700', delivered: 'bg-green-100 text-green-700', cancelled: 'bg-red-100 text-red-700' }[o.status] || 'bg-gray-100 text-gray-600'
                  }`}>
                    {o.status}
                  </span>
                  <p className="font-semibold text-gray-900 text-sm">{formatCurrency(o.totalAmount)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick links */}
      <div className="mt-6 flex flex-wrap gap-3">
        <Link to="/seller/products" className="px-5 py-2.5 bg-white border border-gray-200 text-gray-700 font-medium rounded-xl hover:bg-gray-50 shadow-sm transition-colors">
          Manage Products
        </Link>
        <Link to="/seller/orders" className="px-5 py-2.5 bg-white border border-gray-200 text-gray-700 font-medium rounded-xl hover:bg-gray-50 shadow-sm transition-colors">
          View Orders
        </Link>
        <Link to="/seller/store-setup" className="px-5 py-2.5 bg-white border border-gray-200 text-gray-700 font-medium rounded-xl hover:bg-gray-50 shadow-sm transition-colors">
          Edit Store
        </Link>
      </div>
    </div>
  );
}
