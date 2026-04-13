import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../hooks/useCart';
import { formatCurrency } from '../utils/formatCurrency';
import LoadingSpinner from '../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

export default function ProductDetail() {
  const { id } = useParams();
  const { currentUser, isBuyer } = useAuth();
  const { addToCart, cartItems } = useCart();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [store, setStore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [addingToCart, setAddingToCart] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const snap = await getDoc(doc(db, 'products', id));
        if (!snap.exists()) {
          setLoading(false);
          return;
        }
        const data = { productId: snap.id, ...snap.data() };
        setProduct(data);

        const storeSnap = await getDoc(doc(db, 'stores', data.sellerId));
        if (storeSnap.exists()) setStore(storeSnap.data());
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  async function handleAddToCart() {
    if (!currentUser) return navigate('/login');
    if (!isBuyer) return toast.error('Only buyers can add to cart');
    setAddingToCart(true);
    try {
      await addToCart(product);
      toast.success('Added to cart!');
    } catch (err) {
      toast.error(err.message || 'Failed to add to cart');
    } finally {
      setAddingToCart(false);
    }
  }

  if (loading) return <LoadingSpinner />;
  if (!product) {
    return (
      <div className="text-center py-20">
        <p className="text-2xl font-bold text-gray-700">Product not found</p>
        <Link to="/" className="mt-4 inline-block text-orange-500 hover:underline">← Back to shop</Link>
      </div>
    );
  }

  const inCart = cartItems.find((i) => i.productId === product.productId);
  const outOfStock = !product.isAvailable || product.stockQuantity === 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-orange-500 mb-6 transition-colors">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to Shop
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
        {/* Image gallery */}
        <div>
          <div className="aspect-square rounded-2xl overflow-hidden bg-gray-100 mb-3">
            {product.images?.[activeImage] ? (
              <img src={product.images[activeImage]} alt={product.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-300">
                <svg className="w-24 h-24" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
            )}
          </div>
          {product.images?.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImage(i)}
                  className={`flex-shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 transition-all ${activeImage === i ? 'border-orange-500' : 'border-transparent hover:border-gray-300'}`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product info */}
        <div className="flex flex-col">
          <p className="text-sm text-orange-500 font-medium mb-1">{product.category}</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">{product.name}</h1>
          <p className="text-3xl font-bold text-orange-500 mb-4">{formatCurrency(product.price)}</p>

          <div className="flex items-center gap-2 mb-4">
            {outOfStock ? (
              <span className="px-3 py-1 bg-red-100 text-red-600 rounded-full text-sm font-semibold">Out of Stock</span>
            ) : product.stockQuantity <= 5 ? (
              <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-sm font-semibold">
                Only {product.stockQuantity} left!
              </span>
            ) : (
              <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
                In Stock ({product.stockQuantity})
              </span>
            )}
          </div>

          {product.description && (
            <div className="mb-6">
              <h3 className="font-semibold text-gray-700 mb-2">Description</h3>
              <p className="text-gray-600 leading-relaxed whitespace-pre-line">{product.description}</p>
            </div>
          )}

          {/* Seller info */}
          {store && (
            <div className="bg-gray-50 rounded-xl p-4 mb-6">
              <p className="text-xs text-gray-400 mb-2">Sold by</p>
              <div className="flex items-center gap-3">
                {store.storeLogo ? (
                  <img src={store.storeLogo} alt={store.storeName} className="w-10 h-10 rounded-full object-cover" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-500 font-bold">
                    {store.storeName?.[0]}
                  </div>
                )}
                <div>
                  <Link to={`/store/${product.sellerId}`} className="font-semibold text-gray-900 hover:text-orange-500 transition-colors">
                    {store.storeName}
                  </Link>
                  {store.address && <p className="text-xs text-gray-400">{store.address}</p>}
                </div>
              </div>
            </div>
          )}

          {/* Add to cart */}
          {!outOfStock && (
            currentUser && !isBuyer ? null : (
              <div className="flex gap-3">
                <button
                  onClick={handleAddToCart}
                  disabled={addingToCart || outOfStock}
                  className="flex-1 py-4 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-xl transition-colors disabled:opacity-60 disabled:cursor-not-allowed text-lg"
                >
                  {addingToCart ? 'Adding…' : inCart ? '+ Add More' : 'Add to Cart'}
                </button>
                {inCart && (
                  <Link
                    to="/cart"
                    className="px-6 py-4 border-2 border-orange-500 text-orange-500 font-bold rounded-xl hover:bg-orange-50 transition-colors"
                  >
                    View Cart ({inCart.quantity})
                  </Link>
                )}
              </div>
            )
          )}
          {!currentUser && !outOfStock && (
            <p className="text-sm text-gray-500 mt-3 text-center">
              <Link to="/login" className="text-orange-500 font-semibold hover:underline">Sign in</Link> to add to cart
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
