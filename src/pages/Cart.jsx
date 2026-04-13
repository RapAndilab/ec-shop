import { Link } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import { formatCurrency } from '../utils/formatCurrency';
import LoadingSpinner from '../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

export default function Cart() {
  const { cartItems, cartTotal, cartLoading, updateQuantity, removeFromCart } = useCart();

  if (cartLoading) return <LoadingSpinner />;

  if (cartItems.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="text-6xl mb-4">🛒</div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Your cart is empty</h2>
        <p className="text-gray-500 mb-8">Browse the shop and add some items!</p>
        <Link to="/" className="px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl transition-colors">
          Start Shopping
        </Link>
      </div>
    );
  }

  async function handleQuantityChange(item, delta) {
    const newQty = item.quantity + delta;
    try {
      await updateQuantity(item.productId, newQty, 999);
    } catch (err) {
      toast.error(err.message || 'Failed to update quantity');
    }
  }

  async function handleRemove(productId) {
    await removeFromCart(productId);
    toast.success('Item removed');
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Shopping Cart</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cart items */}
        <div className="lg:col-span-2 space-y-3">
          {cartItems.map((item) => (
            <div key={item.productId} className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4">
              <div className="flex gap-4">
                <Link to={`/product/${item.productId}`}>
                  <img
                    src={item.imageURL || 'https://via.placeholder.com/80'}
                    alt={item.name}
                    className="w-20 h-20 rounded-xl object-cover bg-gray-100 hover:opacity-80 transition-opacity"
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link to={`/product/${item.productId}`} className="font-semibold text-gray-900 hover:text-orange-500 transition-colors line-clamp-2">
                    {item.name}
                  </Link>
                  <p className="text-orange-500 font-semibold mt-1">{formatCurrency(item.price)}</p>

                  <div className="flex items-center justify-between mt-3">
                    {/* Quantity control */}
                    <div className="flex items-center border border-gray-300 rounded-xl overflow-hidden">
                      <button
                        onClick={() => handleQuantityChange(item, -1)}
                        className="px-3 py-1.5 text-gray-600 hover:bg-gray-100 transition-colors font-bold"
                      >
                        −
                      </button>
                      <span className="px-4 py-1.5 font-semibold text-gray-900 min-w-8 text-center">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => handleQuantityChange(item, 1)}
                        className="px-3 py-1.5 text-gray-600 hover:bg-gray-100 transition-colors font-bold"
                      >
                        +
                      </button>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-bold text-gray-900">{formatCurrency(item.price * item.quantity)}</span>
                      <button
                        onClick={() => handleRemove(item.productId)}
                        className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Remove"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Order summary */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sticky top-20">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Order Summary</h2>

            <div className="space-y-2 text-sm mb-4">
              {cartItems.map((item) => (
                <div key={item.productId} className="flex justify-between text-gray-600">
                  <span className="truncate mr-2">{item.name} ×{item.quantity}</span>
                  <span className="flex-shrink-0">{formatCurrency(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-gray-200 pt-3 mb-6">
              <div className="flex justify-between font-bold text-gray-900">
                <span>Total</span>
                <span className="text-orange-500 text-xl">{formatCurrency(cartTotal)}</span>
              </div>
              <p className="text-xs text-gray-400 mt-1">Shipping arranged with seller</p>
            </div>

            <Link
              to="/checkout"
              className="block w-full py-3 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-xl text-center transition-colors"
            >
              Proceed to Checkout
            </Link>

            <Link to="/" className="block mt-3 text-center text-sm text-orange-500 hover:underline font-medium">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
