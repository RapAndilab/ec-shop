import { useState, useEffect } from 'react';
import { collection, addDoc, updateDoc, doc, serverTimestamp, getDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { generateSearchKeywords, CATEGORIES } from '../../utils/searchHelpers';
import { uploadImages } from '../../utils/uploadImage';
import toast from 'react-hot-toast';

export default function ProductForm({ product, onClose }) {
  const { currentUser } = useAuth();
  const isEdit = !!product;

  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    category: CATEGORIES[0],
    stockQuantity: '',
    isAvailable: true,
  });
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (product) {
      setForm({
        name: product.name || '',
        description: product.description || '',
        price: String(product.price || ''),
        category: product.category || CATEGORIES[0],
        stockQuantity: String(product.stockQuantity || ''),
        isAvailable: product.isAvailable !== false,
      });
      setExistingImages(product.images || []);
    }
  }, [product]);

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  }

  function handleImageSelect(e) {
    const files = Array.from(e.target.files);
    const total = existingImages.length + imageFiles.length + files.length;
    if (total > 5) return toast.error('Maximum 5 images allowed');
    const newPreviews = files.map((f) => URL.createObjectURL(f));
    setImageFiles((prev) => [...prev, ...files]);
    setImagePreviews((prev) => [...prev, ...newPreviews]);
  }

  function removeExistingImage(idx) {
    setExistingImages((prev) => prev.filter((_, i) => i !== idx));
  }

  function removeNewImage(idx) {
    setImageFiles((prev) => prev.filter((_, i) => i !== idx));
    setImagePreviews((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Product name is required');
    if (!form.price || isNaN(Number(form.price)) || Number(form.price) <= 0)
      return toast.error('Enter a valid price');
    if (!form.stockQuantity || isNaN(Number(form.stockQuantity)) || Number(form.stockQuantity) < 0)
      return toast.error('Enter a valid stock quantity');

    setSaving(true);
    setUploading(true);
    try {
      // Get seller store name
      const storeSnap = await getDoc(doc(db, 'stores', currentUser.uid));
      const storeName = storeSnap.exists() ? storeSnap.data().storeName : '';

      const price = parseFloat(Number(form.price).toFixed(2));
      const stock = parseInt(form.stockQuantity, 10);
      const keywords = generateSearchKeywords(form.name);

      if (isEdit) {
        const newUrls = imageFiles.length > 0 ? await uploadImages(imageFiles) : [];
        const allImages = [...existingImages, ...newUrls];
        await updateDoc(doc(db, 'products', product.productId), {
          name: form.name.trim(),
          description: form.description.trim(),
          price,
          category: form.category,
          stockQuantity: stock,
          isAvailable: stock > 0 ? form.isAvailable : false,
          images: allImages,
          searchKeywords: keywords,
          storeName,
          updatedAt: serverTimestamp(),
        });
        toast.success('Product updated!');
      } else {
        const docRef = await addDoc(collection(db, 'products'), {
          sellerId: currentUser.uid,
          storeName,
          name: form.name.trim(),
          description: form.description.trim(),
          price,
          category: form.category,
          stockQuantity: stock,
          isAvailable: stock > 0 && form.isAvailable,
          images: [],
          searchKeywords: keywords,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        const imageUrls = imageFiles.length > 0 ? await uploadImages(imageFiles) : [];
        if (imageUrls.length > 0) {
          await updateDoc(docRef, { images: imageUrls });
        }
        toast.success('Product added!');
      }
      onClose();
    } catch (err) {
      console.error(err);
      toast.error('Failed to save product: ' + err.message);
    } finally {
      setSaving(false);
      setUploading(false);
    }
  }

  const allPreviews = [
    ...existingImages.map((url) => ({ url, isExisting: true })),
    ...imagePreviews.map((url) => ({ url, isExisting: false })),
  ];

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={onClose} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="text-2xl font-bold text-gray-900">{isEdit ? 'Edit Product' : 'New Product'}</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
        {/* Images */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Product Images <span className="text-gray-400">(max 5)</span>
          </label>
          <div className="flex flex-wrap gap-3">
            {allPreviews.map((img, idx) => (
              <div key={idx} className="relative w-20 h-20 rounded-xl overflow-hidden border border-gray-200">
                <img src={img.url} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => img.isExisting ? removeExistingImage(existingImages.indexOf(img.url)) : removeNewImage(imagePreviews.indexOf(img.url))}
                  className="absolute top-0.5 right-0.5 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-red-600"
                >×</button>
                {idx === 0 && (
                  <span className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs text-center py-0.5">Main</span>
                )}
              </div>
            ))}
            {allPreviews.length < 5 && (
              <label className="w-20 h-20 rounded-xl border-2 border-dashed border-gray-300 flex items-center justify-center cursor-pointer hover:border-orange-400 transition-colors">
                <span className="text-2xl text-gray-400">+</span>
                <input type="file" accept="image/*" multiple onChange={handleImageSelect} className="hidden" />
              </label>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Product Name *</label>
          <input name="name" value={form.name} onChange={handleChange} required className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-400" placeholder="e.g. Wireless Earbuds" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea name="description" value={form.description} onChange={handleChange} rows={4} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none" placeholder="Describe your product…" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Price (₱) *</label>
            <input name="price" type="number" min="0.01" step="0.01" value={form.price} onChange={handleChange} required className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-400" placeholder="0.00" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Stock Quantity *</label>
            <input name="stockQuantity" type="number" min="0" step="1" value={form.stockQuantity} onChange={handleChange} required className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-400" placeholder="0" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
          <select name="category" value={form.category} onChange={handleChange} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-400 bg-white">
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            id="isAvailable"
            name="isAvailable"
            checked={form.isAvailable}
            onChange={handleChange}
            className="w-5 h-5 rounded accent-orange-500"
          />
          <label htmlFor="isAvailable" className="text-sm font-medium text-gray-700">
            List as available for purchase
          </label>
        </div>

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="flex-1 py-3 border border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="flex-1 py-3 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl transition-colors disabled:opacity-60">
            {saving ? (uploading ? 'Uploading…' : 'Saving…') : (isEdit ? 'Update Product' : 'Add Product')}
          </button>
        </div>
      </form>
    </div>
  );
}
