import { useState, useEffect, useCallback } from 'react';
import { collection, query, where, orderBy, getDocs, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import ProductCard from '../components/buyer/ProductCard';
import { CATEGORIES } from '../utils/searchHelpers';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
];

function SkeletonCard() {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden animate-pulse">
      <div className="aspect-square bg-gray-200" />
      <div className="p-4 space-y-2">
        <div className="h-3 bg-gray-200 rounded w-1/3" />
        <div className="h-4 bg-gray-200 rounded w-3/4" />
        <div className="h-4 bg-gray-200 rounded w-1/2" />
        <div className="h-5 bg-gray-200 rounded w-1/3" />
      </div>
    </div>
  );
}

export default function Home() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('newest');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      let constraints = [where('isAvailable', '==', true)];

      if (search) {
        constraints.push(where('searchKeywords', 'array-contains', search.toLowerCase().trim()));
      }
      if (category) {
        constraints.push(where('category', '==', category));
      }
      if (!search) {
        constraints.push(orderBy('createdAt', 'desc'));
      }

      const q = query(collection(db, 'products'), ...constraints, limit(60));
      const snap = await getDocs(q);
      let docs = snap.docs.map((d) => ({ productId: d.id, ...d.data() }));

      // Client-side sort
      if (sort === 'price_asc') docs.sort((a, b) => a.price - b.price);
      else if (sort === 'price_desc') docs.sort((a, b) => b.price - a.price);

      setProducts(docs);
    } catch (err) {
      console.error('fetchProducts error:', err);
    } finally {
      setLoading(false);
    }
  }, [search, category, sort]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  function handleSearch(e) {
    e.preventDefault();
    setSearch(searchInput.trim());
  }

  function clearSearch() {
    setSearchInput('');
    setSearch('');
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Hero / search bar */}
      <div className="bg-gradient-to-r from-orange-500 to-orange-400 rounded-2xl p-6 sm:p-10 mb-8 text-white">
        <h1 className="text-2xl sm:text-4xl font-bold mb-2">Find Local Deals 🇵🇭</h1>
        <p className="text-orange-100 mb-6 text-sm sm:text-base">Discover products from Filipino sellers near you</p>
        <form onSubmit={handleSearch} className="flex gap-2 max-w-xl">
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search products…"
            className="flex-1 px-4 py-3 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-white/50"
          />
          <button type="submit" className="px-5 py-3 bg-white text-orange-500 font-semibold rounded-xl hover:bg-orange-50 transition-colors">
            Search
          </button>
          {search && (
            <button type="button" onClick={clearSearch} className="px-3 py-3 bg-orange-600 text-white rounded-xl hover:bg-orange-700 transition-colors">
              ✕
            </button>
          )}
        </form>
      </div>

      <div className="flex gap-6">
        {/* Sidebar — desktop */}
        <aside className="hidden md:block w-56 flex-shrink-0">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5 sticky top-20">
            <h3 className="font-bold text-gray-800 mb-3">Categories</h3>
            <button
              onClick={() => setCategory('')}
              className={`block w-full text-left px-3 py-2 rounded-lg text-sm mb-1 transition-colors ${!category ? 'bg-orange-50 text-orange-600 font-semibold' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              All Categories
            </button>
            {CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`block w-full text-left px-3 py-2 rounded-lg text-sm mb-1 transition-colors ${category === c ? 'bg-orange-50 text-orange-600 font-semibold' : 'text-gray-600 hover:bg-gray-50'}`}
              >
                {c}
              </button>
            ))}
          </div>
        </aside>

        {/* Main content */}
        <div className="flex-1 min-w-0">
          {/* Mobile filter + sort bar */}
          <div className="flex items-center gap-3 mb-5">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="md:hidden flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
              Filter {category && <span className="bg-orange-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">1</span>}
            </button>

            <div className="flex-1 hidden md:block">
              <p className="text-sm text-gray-500">
                {search ? `Results for "${search}"` : category ? `${category}` : 'All Products'}
                {!loading && <span className="ml-1">({products.length})</span>}
              </p>
            </div>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="ml-auto px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-400"
            >
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>

          {/* Mobile categories dropdown */}
          {sidebarOpen && (
            <div className="md:hidden bg-white rounded-2xl border border-gray-200 p-4 mb-4">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => { setCategory(''); setSidebarOpen(false); }}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium ${!category ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600'}`}
                >
                  All
                </button>
                {CATEGORIES.map((c) => (
                  <button
                    key={c}
                    onClick={() => { setCategory(c); setSidebarOpen(false); }}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium ${category === c ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600'}`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Product grid */}
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-20">
              <div className="text-5xl mb-4">🔍</div>
              <h3 className="text-lg font-semibold text-gray-700">No products found</h3>
              <p className="text-gray-400 mt-1">
                {search ? `No results for "${search}"` : 'No products in this category yet.'}
              </p>
              {(search || category) && (
                <button
                  onClick={() => { clearSearch(); setCategory(''); }}
                  className="mt-4 px-5 py-2 bg-orange-500 text-white rounded-xl font-medium hover:bg-orange-600 transition-colors"
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {products.map((p) => <ProductCard key={p.productId} product={p} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
