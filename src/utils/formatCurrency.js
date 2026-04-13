/**
 * Format a number as Philippine Peso currency
 * @param {number} amount
 * @returns {string} formatted string e.g. "₱150.00"
 */
export function formatCurrency(amount) {
  if (typeof amount !== 'number') return '₱0.00';
  return `₱${amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}
