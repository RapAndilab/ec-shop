import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, getDoc, collection, query, where, orderBy, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import ProductCard from '../components/buyer/ProductCard';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function StorePage() {
  const { sellerId } = useParams();
  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const storeSnap = await getDoc(doc(db, 'stores', sellerId));
      if (storeSnap.exists()) setStore(storeSnap.data());

      const q = query(
        collection(db, 'products'),
        where('sellerId', '==', sellerId),
        where('isAvailable', '==', true),
        orderBy('createdAt', 'desc')
      );
      const snap = await getDocs(q);
      setProducts(snap.docs.map((d) => ({ productId: d.id, ...d.data() })));
      setLoading(false);
    }
    load();
  }, [sellerId]);

  if (loading) return <LoadingSpinner />;
  if (!store) {
    return (
      <div className="text-center py-20">
        <p className="text-2xl font-bold text-gray-700">Store not found</p>
        <Link to="/" className="mt-4 inline-block text-orange-500 hover:underline">← Back to shop</Link>
      </div>
    );
  }

  const PAYMENT_LABELS = { gcash: 'GCash', cash_on_pickup: 'Cash on Pickup', bank_transfer: 'Bank Transfer' };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Store header */}
      <div className="bg-gradient-to-r from-orange-50 to-amber-50 rounded-2xl p-6 sm:p-8 mb-8 border border-orange-100">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="w-20 h-20 rounded-2xl overflow-hidden bg-white shadow-sm flex-shrink-0 border border-gray-200">
            {store.storeLogo ? (
              <img src={store.storeLogo} alt={store.storeName} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-orange-400">
                {store.storeName?.[0]}
              </div>
            )}
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900">{store.storeName}</h1>
            {store.storeDescription && (
              <p className="text-gray-600 mt-1 text-sm">{store.storeDescription}</p>
            )}
            <div className="flex flex-wrap gap-4 mt-3 text-sm text-gray-500">
              {store.address && (
                <span className="flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {store.address}
                </span>
              )}
              {store.contactPhone && (
                <span className="flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  {store.contactPhone}
                </span>
              )}
            </div>
            {store.acceptedPayments?.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {store.acceptedPayments.map((p) => (
                  <span key={p} className="px-2 py-0.5 bg-white border border-gray-200 rounded-full text-xs text-gray-600">
                    {PAYMENT_LABELS[p] || p}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Products */}
      <h2 className="text-xl font-bold text-gray-900 mb-4">
        Products <span className="text-gray-400 font-normal">({products.length})</span>
      </h2>
      {products.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-300">
          <p className="text-gray-400">No products listed yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {products.map((p) => <ProductCard key={p.productId} product={p} />)}
        </div>
      )}
    </div>
  );
}
