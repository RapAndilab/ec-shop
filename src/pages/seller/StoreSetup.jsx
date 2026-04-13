import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { uploadImage } from '../../utils/uploadImage';
import toast from 'react-hot-toast';

const PAYMENT_OPTIONS = [
  { value: 'gcash', label: 'GCash' },
  { value: 'cash_on_pickup', label: 'Cash on Pickup' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
];

export default function StoreSetup() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [form, setForm] = useState({
    storeName: '',
    storeDescription: '',
    contactPhone: '',
    contactEmail: '',
    address: '',
    acceptedPayments: ['cash_on_pickup'],
  });

  useEffect(() => {
    async function loadStore() {
      const snap = await getDoc(doc(db, 'stores', currentUser.uid));
      if (snap.exists()) {
        const data = snap.data();
        setForm({
          storeName: data.storeName || '',
          storeDescription: data.storeDescription || '',
          contactPhone: data.contactPhone || '',
          contactEmail: data.contactEmail || '',
          address: data.address || '',
          acceptedPayments: data.acceptedPayments || ['cash_on_pickup'],
        });
        setLogoPreview(data.storeLogo || '');
      }
    }
    loadStore();
  }, [currentUser.uid]);

  function handleChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  function togglePayment(val) {
    setForm((f) => ({
      ...f,
      acceptedPayments: f.acceptedPayments.includes(val)
        ? f.acceptedPayments.filter((p) => p !== val)
        : [...f.acceptedPayments, val],
    }));
  }

  function handleLogoChange(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      return toast.error('Logo must be smaller than 2MB');
    }
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  }

  async function uploadLogo() {
    if (!logoFile) return logoPreview;
    setUploadProgress(30);
    const url = await uploadImage(logoFile);
    setUploadProgress(100);
    return url;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.storeName.trim()) return toast.error('Store name is required');
    if (form.acceptedPayments.length === 0)
      return toast.error('Select at least one payment method');
    setLoading(true);
    try {
      const logoURL = await uploadLogo();
      const storeData = {
        sellerId: currentUser.uid,
        ...form,
        storeLogo: logoURL || '',
        isActive: true,
        updatedAt: serverTimestamp(),
      };
      const snap = await getDoc(doc(db, 'stores', currentUser.uid));
      if (!snap.exists()) {
        storeData.createdAt = serverTimestamp();
      }
      await setDoc(doc(db, 'stores', currentUser.uid), storeData, { merge: true });
      toast.success('Store saved successfully!');
      navigate('/seller');
    } catch (err) {
      console.error(err);
      toast.error('Failed to save store: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold text-gray-900 mb-2">Store Setup</h1>
      <p className="text-gray-500 mb-8">Set up your store profile so buyers can find and trust you.</p>

      <form onSubmit={handleSubmit} className="space-y-6 bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
        {/* Logo */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Store Logo</label>
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-xl bg-gray-100 border-2 border-dashed border-gray-300 overflow-hidden flex items-center justify-center">
              {logoPreview ? (
                <img src={logoPreview} alt="logo" className="w-full h-full object-cover" />
              ) : (
                <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              )}
            </div>
            <div>
              <label className="cursor-pointer px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                Choose Image
                <input type="file" accept="image/*" onChange={handleLogoChange} className="hidden" />
              </label>
              <p className="text-xs text-gray-400 mt-1">Max 2MB</p>
            </div>
          </div>
          {uploadProgress > 0 && uploadProgress < 100 && (
            <div className="mt-2 h-1.5 bg-gray-200 rounded-full overflow-hidden">
              <div className="h-full bg-orange-500 transition-all" style={{ width: `${uploadProgress}%` }} />
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Store Name *</label>
          <input name="storeName" value={form.storeName} onChange={handleChange} required className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-400" placeholder="My Awesome Store" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Store Description</label>
          <textarea name="storeDescription" value={form.storeDescription} onChange={handleChange} rows={3} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none" placeholder="Tell buyers what you sell…" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Contact Phone</label>
            <input name="contactPhone" value={form.contactPhone} onChange={handleChange} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-400" placeholder="09XX-XXX-XXXX" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Contact Email</label>
            <input name="contactEmail" type="email" value={form.contactEmail} onChange={handleChange} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-400" placeholder="store@example.com" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Pickup Address</label>
          <input name="address" value={form.address} onChange={handleChange} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-400" placeholder="123 Rizal St., Barangay, City" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Accepted Payments *</label>
          <div className="flex flex-wrap gap-3">
            {PAYMENT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => togglePayment(opt.value)}
                className={`px-4 py-2 rounded-lg border-2 text-sm font-medium transition-all ${
                  form.acceptedPayments.includes(opt.value)
                    ? 'border-orange-500 bg-orange-50 text-orange-700'
                    : 'border-gray-200 text-gray-600 hover:border-gray-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl transition-colors disabled:opacity-60"
        >
          {loading ? 'Saving…' : 'Save Store'}
        </button>
      </form>
    </div>
  );
}
