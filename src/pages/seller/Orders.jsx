import { useState, useEffect } from 'react';
import { collection, query, where, orderBy, onSnapshot, doc, updateDoc, serverTimestamp, arrayUnion } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency } from '../../utils/formatCurrency';
import toast from 'react-hot-toast';

const STATUSES = ['all', 'pending', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled'];

const STATUS_COLORS = {
  pending: 'bg-yellow-100 text-yellow-700',
  confirmed: 'bg-blue-100 text-blue-700',
  preparing: 'bg-purple-100 text-purple-700',
  shipped: 'bg-indigo-100 text-indigo-700',
  delivered: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
};

const NEXT_STATUS = {
  pending: 'confirmed',
  confirmed: 'preparing',
  preparing: 'shipped',
  shipped: 'delivered',
};

const NEXT_STATUS_LABEL = {
  pending: 'Confirm Order',
  confirmed: 'Mark Preparing',
  preparing: 'Mark Shipped',
  shipped: 'Mark Delivered',
};

export default function SellerOrders() {
  const { currentUser } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [expandedId, setExpandedId] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    const q = query(
      collection(db, 'orders'),
      where('sellerId', '==', currentUser.uid),
      orderBy('createdAt', 'desc')
    );
    const unsub = onSnapshot(q, (snap) => {
      setOrders(snap.docs.map((d) => ({ orderId: d.id, ...d.data() })));
      setLoading(false);
    });
    return unsub;
  }, [currentUser.uid]);

  const filtered = filter === 'all' ? orders : orders.filter((o) => o.status === filter);

  async function advanceStatus(order) {
    const next = NEXT_STATUS[order.status];
    if (!next) return;
    try {
      await updateDoc(doc(db, 'orders', order.orderId), {
        status: next,
        statusHistory: arrayUnion({ status: next, timestamp: new Date() }),
        updatedAt: serverTimestamp(),
      });
      toast.success(`Order marked as ${next}`);
    } catch (err) {
      toast.error('Failed to update order');
    }
  }

  async function togglePayment(order) {
    const newStatus = order.paymentStatus === 'paid' ? 'unpaid' : 'paid';
    try {
      await updateDoc(doc(db, 'orders', order.orderId), {
        paymentStatus: newStatus,
        updatedAt: serverTimestamp(),
      });
      toast.success(`Payment marked as ${newStatus}`);
    } catch {
      toast.error('Failed to update payment status');
    }
  }

  async function cancelOrder(order) {
    if (!cancelReason.trim()) return toast.error('Please enter a cancellation reason');
    try {
      await updateDoc(doc(db, 'orders', order.orderId), {
        status: 'cancelled',
        cancellationReason: cancelReason,
        cancelledBy: 'seller',
        statusHistory: arrayUnion({ status: 'cancelled', timestamp: new Date(), note: cancelReason }),
        updatedAt: serverTimestamp(),
      });
      toast.success('Order cancelled');
      setCancellingId(null);
      setCancelReason('');
    } catch {
      toast.error('Failed to cancel order');
    }
  }

  function formatDate(ts) {
    if (!ts) return '—';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Order Management</h1>

      {/* Status filter */}
      <div className="flex flex-wrap gap-2 mb-6">
        {STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium capitalize transition-all ${
              filter === s ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {s} {s !== 'all' && orders.filter((o) => o.status === s).length > 0 && (
              <span className={`ml-1 text-xs ${filter === s ? 'text-orange-200' : 'text-gray-400'}`}>
                ({orders.filter((o) => o.status === s).length})
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-orange-500" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-300">
          <div className="text-5xl mb-4">📋</div>
          <h3 className="text-lg font-semibold text-gray-700">No orders here</h3>
          <p className="text-gray-400 mt-1">
            {filter === 'all' ? 'Orders will appear here when buyers place them.' : `No ${filter} orders yet.`}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => (
            <div key={order.orderId} className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
              {/* Order header */}
              <div
                className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-4 cursor-pointer hover:bg-gray-50 transition-colors"
                onClick={() => setExpandedId(expandedId === order.orderId ? null : order.orderId)}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs text-gray-400">#{order.orderId.slice(-8).toUpperCase()}</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_COLORS[order.status] || 'bg-gray-100 text-gray-600'}`}>
                      {order.status}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${order.paymentStatus === 'paid' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                      {order.paymentStatus === 'paid' ? '✓ Paid' : 'Unpaid'}
                    </span>
                  </div>
                  <p className="font-medium text-gray-900 mt-1">{order.buyerName}</p>
                  <p className="text-sm text-gray-500">
                    {order.items?.length} item{order.items?.length !== 1 ? 's' : ''} · {formatDate(order.createdAt)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-gray-900">{formatCurrency(order.totalAmount)}</p>
                  <p className="text-xs text-gray-400">{order.paymentMethod?.replace(/_/g, ' ')}</p>
                </div>
                <svg
                  className={`w-5 h-5 text-gray-400 flex-shrink-0 transition-transform ${expandedId === order.orderId ? 'rotate-180' : ''}`}
                  fill="none" viewBox="0 0 24 24" stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>

              {/* Expanded details */}
              {expandedId === order.orderId && (
                <div className="border-t border-gray-100 px-5 py-5 space-y-4">
                  {/* Items */}
                  <div>
                    <h4 className="text-sm font-semibold text-gray-600 mb-2">Items Ordered</h4>
                    <div className="space-y-2">
                      {order.items?.map((item, i) => (
                        <div key={i} className="flex items-center gap-3">
                          <img src={item.imageURL || 'https://via.placeholder.com/40'} alt={item.name} className="w-10 h-10 rounded-lg object-cover bg-gray-100" />
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-800">{item.name}</p>
                            <p className="text-xs text-gray-500">{formatCurrency(item.price)} × {item.quantity}</p>
                          </div>
                          <p className="font-medium text-gray-900">{formatCurrency(item.subtotal)}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Delivery */}
                  <div className="text-sm text-gray-600">
                    <span className="font-medium">Delivery address:</span> {order.deliveryAddress}
                  </div>
                  <div className="text-sm text-gray-600">
                    <span className="font-medium">Contact:</span> {order.buyerPhone}
                  </div>

                  {/* Status history */}
                  {order.statusHistory?.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-gray-600 mb-2">Status Timeline</h4>
                      <div className="space-y-1">
                        {[...order.statusHistory].reverse().map((h, i) => (
                          <div key={i} className="flex items-center gap-2 text-xs text-gray-500">
                            <span className="w-2 h-2 rounded-full bg-orange-400 flex-shrink-0" />
                            <span className="capitalize font-medium text-gray-700">{h.status}</span>
                            {h.note && <span>— {h.note}</span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
                    {NEXT_STATUS[order.status] && (
                      <button
                        onClick={() => advanceStatus(order)}
                        className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-lg transition-colors"
                      >
                        {NEXT_STATUS_LABEL[order.status]}
                      </button>
                    )}
                    <button
                      onClick={() => togglePayment(order)}
                      className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${
                        order.paymentStatus === 'paid'
                          ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          : 'bg-green-500 hover:bg-green-600 text-white'
                      }`}
                    >
                      {order.paymentStatus === 'paid' ? 'Mark Unpaid' : 'Mark as Paid'}
                    </button>
                    {['pending', 'confirmed'].includes(order.status) && (
                      cancellingId === order.orderId ? (
                        <div className="flex items-center gap-2 w-full mt-2">
                          <input
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                            placeholder="Cancellation reason…"
                            className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-300"
                          />
                          <button onClick={() => cancelOrder(order)} className="px-3 py-2 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold rounded-lg">Confirm</button>
                          <button onClick={() => { setCancellingId(null); setCancelReason(''); }} className="px-3 py-2 border border-gray-300 text-gray-600 text-sm rounded-lg">No</button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setCancellingId(order.orderId)}
                          className="px-4 py-2 text-sm font-semibold rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                        >
                          Cancel Order
                        </button>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
