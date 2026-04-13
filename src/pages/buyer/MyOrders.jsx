import { useState, useEffect } from 'react';
import { collection, query, where, orderBy, onSnapshot, doc, updateDoc, serverTimestamp, arrayUnion } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency } from '../../utils/formatCurrency';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const STATUS_COLORS = {
  pending: 'bg-yellow-100 text-yellow-700',
  confirmed: 'bg-blue-100 text-blue-700',
  preparing: 'bg-purple-100 text-purple-700',
  shipped: 'bg-indigo-100 text-indigo-700',
  delivered: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
};

const STATUS_STEPS = ['pending', 'confirmed', 'preparing', 'shipped', 'delivered'];

export default function MyOrders() {
  const { currentUser } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    const q = query(
      collection(db, 'orders'),
      where('buyerId', '==', currentUser.uid),
      orderBy('createdAt', 'desc')
    );
    const unsub = onSnapshot(q, (snap) => {
      setOrders(snap.docs.map((d) => ({ orderId: d.id, ...d.data() })));
      setLoading(false);
    });
    return unsub;
  }, [currentUser.uid]);

  async function cancelOrder(order) {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    try {
      await updateDoc(doc(db, 'orders', order.orderId), {
        status: 'cancelled',
        cancelledBy: 'buyer',
        cancellationReason: 'Cancelled by buyer',
        statusHistory: arrayUnion({ status: 'cancelled', timestamp: new Date(), note: 'Cancelled by buyer' }),
        updatedAt: serverTimestamp(),
      });
      toast.success('Order cancelled');
    } catch {
      toast.error('Failed to cancel order');
    }
  }

  function formatDate(ts) {
    if (!ts) return '—';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  if (loading) return <LoadingSpinner />;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Orders</h1>

      {orders.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-300">
          <div className="text-5xl mb-4">📦</div>
          <h3 className="text-lg font-semibold text-gray-700">No orders yet</h3>
          <p className="text-gray-400 mt-1 mb-6">Place your first order from our shop!</p>
          <a href="/" className="px-5 py-2.5 bg-orange-500 text-white font-semibold rounded-xl hover:bg-orange-600 transition-colors">
            Start Shopping
          </a>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.orderId} className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
              {/* Header */}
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
                  <p className="text-sm font-medium text-gray-700 mt-1">
                    {order.items?.map((i) => i.name).join(', ').slice(0, 60)}
                    {order.items?.map((i) => i.name).join(', ').length > 60 ? '…' : ''}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">{formatDate(order.createdAt)}</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-gray-900">{formatCurrency(order.totalAmount)}</p>
                </div>
                <svg
                  className={`w-5 h-5 text-gray-400 flex-shrink-0 transition-transform ${expandedId === order.orderId ? 'rotate-180' : ''}`}
                  fill="none" viewBox="0 0 24 24" stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>

              {/* Expanded */}
              {expandedId === order.orderId && (
                <div className="border-t border-gray-100 px-5 py-5 space-y-5">
                  {/* Progress tracker */}
                  {order.status !== 'cancelled' && (
                    <div>
                      <h4 className="text-sm font-semibold text-gray-600 mb-3">Order Progress</h4>
                      <div className="flex items-center">
                        {STATUS_STEPS.map((step, idx) => {
                          const currentIdx = STATUS_STEPS.indexOf(order.status);
                          const isDone = idx <= currentIdx;
                          const isLast = idx === STATUS_STEPS.length - 1;
                          return (
                            <div key={step} className="flex items-center flex-1 last:flex-none">
                              <div className="flex flex-col items-center">
                                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-bold ${isDone ? 'bg-orange-500 border-orange-500 text-white' : 'bg-white border-gray-300 text-gray-300'}`}>
                                  {isDone ? '✓' : idx + 1}
                                </div>
                                <span className={`text-xs mt-1 capitalize hidden sm:block ${isDone ? 'text-orange-600 font-medium' : 'text-gray-400'}`}>{step}</span>
                              </div>
                              {!isLast && <div className={`flex-1 h-0.5 mx-1 ${idx < currentIdx ? 'bg-orange-500' : 'bg-gray-200'}`} />}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Items */}
                  <div>
                    <h4 className="text-sm font-semibold text-gray-600 mb-2">Items</h4>
                    <div className="space-y-2">
                      {order.items?.map((item, i) => (
                        <div key={i} className="flex items-center gap-3">
                          <img src={item.imageURL || ''} alt={item.name} className="w-10 h-10 rounded-lg object-cover bg-gray-100" />
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-800">{item.name}</p>
                            <p className="text-xs text-gray-500">{formatCurrency(item.price)} × {item.quantity}</p>
                          </div>
                          <p className="font-semibold text-gray-900">{formatCurrency(item.subtotal)}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div className="bg-gray-50 rounded-xl p-3">
                      <p className="text-xs text-gray-400 mb-1">Delivery Address</p>
                      <p className="text-gray-700">{order.deliveryAddress}</p>
                    </div>
                    <div className="bg-gray-50 rounded-xl p-3">
                      <p className="text-xs text-gray-400 mb-1">Payment Method</p>
                      <p className="text-gray-700 capitalize">{order.paymentMethod?.replace(/_/g, ' ')}</p>
                    </div>
                  </div>

                  {/* Status history */}
                  {order.statusHistory?.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-gray-600 mb-2">History</h4>
                      <div className="space-y-1">
                        {[...order.statusHistory].reverse().map((h, i) => (
                          <div key={i} className="flex items-center gap-2 text-xs text-gray-500">
                            <span className="w-1.5 h-1.5 rounded-full bg-orange-400 flex-shrink-0" />
                            <span className="capitalize font-medium text-gray-700">{h.status}</span>
                            {h.note && <span>— {h.note}</span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {order.status === 'pending' && (
                    <button
                      onClick={() => cancelOrder(order)}
                      className="px-4 py-2 text-sm font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                    >
                      Cancel Order
                    </button>
                  )}

                  {order.status === 'cancelled' && order.cancellationReason && (
                    <p className="text-sm text-red-600 bg-red-50 rounded-xl p-3">
                      <span className="font-semibold">Cancelled:</span> {order.cancellationReason}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
