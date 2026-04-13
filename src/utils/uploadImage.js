/**
 * Upload a single image file to ImgBB.
 * @param {File} file
 * @returns {Promise<string>} The hosted image URL
 */
export async function uploadImage(file) {
  const apiKey = import.meta.env.VITE_IMGBB_API_KEY;
  if (!apiKey) throw new Error('ImgBB API key is not set in .env');

  const formData = new FormData();
  formData.append('image', file);

  const res = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
    method: 'POST',
    body: formData,
  });

  const json = await res.json();
  if (!json.success) throw new Error(json.error?.message || 'ImgBB upload failed');

  return json.data.url;
}

/**
 * Upload multiple image files to ImgBB in parallel.
 * @param {File[]} files
 * @returns {Promise<string[]>} Array of hosted image URLs
 */
export async function uploadImages(files) {
  return Promise.all(files.map(uploadImage));
}
