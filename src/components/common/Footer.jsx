import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-400 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xl font-bold text-orange-400">EC</span>
              <span className="text-xl font-bold text-white">Shop</span>
            </div>
            <p className="text-sm">Your local Filipino marketplace — connecting buyers and sellers in your community.</p>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-3">Explore</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/" className="hover:text-orange-400 transition-colors">All Products</Link></li>
              <li><Link to="/register" className="hover:text-orange-400 transition-colors">Start Selling</Link></li>
              <li><Link to="/login" className="hover:text-orange-400 transition-colors">Buyer Login</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-3">Support</h4>
            <ul className="space-y-2 text-sm">
              <li><span>Help Center</span></li>
              <li><span>Contact Us</span></li>
              <li><span>Privacy Policy</span></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-gray-800 mt-8 pt-6 text-center text-sm">
          <p>© {new Date().getFullYear()} EC Shop. Made with ❤️ in the Philippines.</p>
        </div>
      </div>
    </footer>
  );
}
