import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  collection, addDoc, doc, getDoc, updateDoc,
  runTransaction, serverTimestamp, arrayUnion
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../hooks/useCart';
import { formatCurrency } from '../utils/formatCurrency';
import toast from 'react-hot-toast';

const PAYMENT_LABELS = {
  gcash: 'GCash',
  cash_on_pickup: 'Cash on Pickup',
  bank_transfer: 'Bank Transfer',
};

export default function Checkout() {
  const { currentUser, userProfile } = useAuth();
  const { cartItems, cartTotal, clearCart } = useCart();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    deliveryAddress: '',
    buyerPhone: userProfile?.phone || '',
    paymentMethod: '',
  });
  const [placing, setPlacing] = useState(false);

  // Collect all accepted payment methods from all sellers in cart
  const sellerIds = [...new Set(cartItems.map((i) => i.sellerId))];

  function handleChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  // Group cart items by sellerId
  function groupBySeller(items) {
    return items.reduce((acc, item) => {
      if (!acc[item.sellerId]) acc[item.sellerId] = [];
      acc[item.sellerId].push(item);
      return acc;
    }, {});
  }

  async function getSellerPayments() {
    const methods = new Set();
    for (const sid of sellerIds) {
      const snap = await getDoc(doc(db, 'stores', sid));
      if (snap.exists()) {
        (snap.data().acceptedPayments || []).forEach((p) => methods.add(p));
      }
    }
    return Array.from(methods);
  }

  const [availablePayments, setAvailablePayments] = useState(null);
  useEffect(() => {
    getSellerPayments().then(setAvailablePayments);
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps

  async function handlePlaceOrder(e) {
    e.preventDefault();
    if (!form.deliveryAddress.trim()) return toast.error('Please enter a delivery address');
    if (!form.buyerPhone.trim()) return toast.error('Please enter your phone number');
    if (!form.paymentMethod) return toast.error('Please select a payment method');
    if (cartItems.length === 0) return toast.error('Your cart is empty');

    setPlacing(true);
    try {
      const grouped = groupBySeller(cartItems);
      const orderIds = [];

      for (const [sellerId, items] of Object.entries(grouped)) {
        // Validate stock using transactions
        for (const item of items) {
          const productRef = doc(db, 'products', item.productId);
          await runTransaction(db, async (transaction) => {
            const productSnap = await transaction.get(productRef);
            if (!productSnap.exists()) throw new Error(`Product "${item.name}" no longer exists`);
            const data = productSnap.data();
            if (data.stockQuantity < item.quantity) {
              throw new Error(`Not enough stock for "${item.name}". Only ${data.stockQuantity} available.`);
            }
            const newStock = data.stockQuantity - item.quantity;
            transaction.update(productRef, {
              stockQuantity: newStock,
              isAvailable: newStock > 0,
              updatedAt: serverTimestamp(),
            });
          });
        }

        const totalAmount = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
        const orderData = {
          buyerId: currentUser.uid,
          buyerName: userProfile.displayName,
          buyerPhone: form.buyerPhone,
          sellerId,
          items: items.map((i) => ({
            productId: i.productId,
            name: i.name,
            price: i.price,
            quantity: i.quantity,
            imageURL: i.imageURL,
            subtotal: parseFloat((i.price * i.quantity).toFixed(2)),
          })),
          totalAmount: parseFloat(totalAmount.toFixed(2)),
          deliveryAddress: form.deliveryAddress,
          paymentMethod: form.paymentMethod,
          paymentStatus: 'unpaid',
          status: 'pending',
          statusHistory: [{ status: 'pending', timestamp: new Date() }],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        const orderRef = await addDoc(collection(db, 'orders'), orderData);
        orderIds.push(orderRef.id);
      }

      await clearCart();
      toast.success('Order placed successfully!');
      navigate('/my-orders', { state: { newOrderIds: orderIds } });
    } catch (err) {
      console.error(err);
      toast.error(err.message || 'Failed to place order');
    } finally {
      setPlacing(false);
    }
  }

  if (cartItems.length === 0) {
    return (
      <div className="text-center py-20">
        <p className="text-xl font-semibold text-gray-700 mb-4">Your cart is empty</p>
        <Link to="/" className="text-orange-500 hover:underline">Back to shop</Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form */}
        <div className="lg:col-span-2">
          <form onSubmit={handlePlaceOrder} className="space-y-5">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-4">
              <h2 className="text-lg font-bold text-gray-900">Delivery Details</h2>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Delivery / Pickup Address</label>
                <textarea
                  name="deliveryAddress"
                  value={form.deliveryAddress}
                  onChange={handleChange}
                  required
                  rows={3}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none"
                  placeholder="123 Rizal St., Barangay, City, Province"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contact Phone Number</label>
                <input
                  name="buyerPhone"
                  type="tel"
                  value={form.buyerPhone}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-400"
                  placeholder="09XX-XXX-XXXX"
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Payment Method</h2>
              <p className="text-sm text-gray-500 mb-4">
                Payment is handled directly with the seller — no online payment required.
              </p>
              <div className="space-y-2">
                {(availablePayments || Object.keys(PAYMENT_LABELS)).map((method) => (
                  <label key={method} className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${form.paymentMethod === method ? 'border-orange-500 bg-orange-50' : 'border-gray-200 hover:border-gray-300'}`}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={method}
                      checked={form.paymentMethod === method}
                      onChange={handleChange}
                      className="accent-orange-500"
                    />
                    <span className={`font-medium ${form.paymentMethod === method ? 'text-orange-700' : 'text-gray-700'}`}>
                      {PAYMENT_LABELS[method] || method}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={placing}
              className="w-full py-4 bg-orange-500 hover:bg-orange-600 text-white font-bold text-lg rounded-xl transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {placing ? 'Placing Order…' : `Place Order — ${formatCurrency(cartTotal)}`}
            </button>
          </form>
        </div>

        {/* Summary */}
        <div>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sticky top-20">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Order Summary</h2>
            <div className="space-y-3 text-sm">
              {cartItems.map((item) => (
                <div key={item.productId} className="flex gap-3 items-center">
                  <img src={item.imageURL || ''} alt={item.name} className="w-10 h-10 rounded-lg object-cover bg-gray-100 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-800 truncate">{item.name}</p>
                    <p className="text-gray-500">×{item.quantity}</p>
                  </div>
                  <p className="font-semibold text-gray-900 flex-shrink-0">{formatCurrency(item.price * item.quantity)}</p>
                </div>
              ))}
            </div>
            <div className="border-t border-gray-200 mt-4 pt-4">
              <div className="flex justify-between font-bold text-gray-900">
                <span>Total</span>
                <span className="text-orange-500">{formatCurrency(cartTotal)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
