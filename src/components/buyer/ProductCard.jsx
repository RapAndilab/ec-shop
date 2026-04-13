import { Link } from 'react-router-dom';
import { formatCurrency } from '../../utils/formatCurrency';

export default function ProductCard({ product }) {
  const { productId, name, price, images, storeName, stockQuantity, isAvailable, category } = product;
  const thumbnail = images?.[0] || null;
  const outOfStock = !isAvailable || stockQuantity === 0;

  return (
    <Link
      to={`/product/${productId}`}
      className="group bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
    >
      <div className="relative aspect-square bg-gray-100 overflow-hidden">
        {thumbnail ? (
          <img
            src={thumbnail}
            alt={name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-300">
            <svg className="w-16 h-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        )}
        {outOfStock && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <span className="bg-white text-gray-800 text-xs font-bold px-3 py-1 rounded-full">Out of Stock</span>
          </div>
        )}
        {stockQuantity <= 5 && stockQuantity > 0 && (
          <span className="absolute top-2 right-2 bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-0.5 rounded-full">
            {stockQuantity} left!
          </span>
        )}
      </div>
      <div className="p-4">
        <p className="text-xs text-gray-400 mb-1 truncate">{category}</p>
        <h3 className="font-semibold text-gray-900 line-clamp-2 text-sm leading-snug mb-2 group-hover:text-orange-600 transition-colors">
          {name}
        </h3>
        <p className="text-orange-500 font-bold text-lg">{formatCurrency(price)}</p>
        <p className="text-xs text-gray-400 mt-1 truncate">by {storeName}</p>
      </div>
    </Link>
  );
}
