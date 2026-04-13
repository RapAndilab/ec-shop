/**
 * Generate an array of lowercase search keywords from a product name.
 * Includes individual words and the full name phrase.
 * @param {string} name
 * @returns {string[]}
 */
export function generateSearchKeywords(name) {
  if (!name) return [];
  const lower = name.toLowerCase().trim();
  const words = lower.split(/\s+/).filter(Boolean);
  const keywords = new Set([lower, ...words]);
  return Array.from(keywords);
}

export const CATEGORIES = [
  'Electronics',
  'Clothing & Accessories',
  'Food & Beverages',
  'Health & Beauty',
  'Home & Living',
  'School Supplies',
  'Handmade & Crafts',
  'Others',
];
