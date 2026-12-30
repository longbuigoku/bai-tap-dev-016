/**
 * Calculates the final order total after applying discount and tax.
 *
 * @param {Array<{ price: number, quantity: number }>} items
 * @param {{ discountPercent?: number, taxPercent?: number }} [options={}]
 * @returns {number} Final total rounded to 2 decimal places.
 */
export function calculateOrderTotal(items, options = {}) {
  if (!Array.isArray(items)) {
    throw new TypeError('items must be an array');
  }

  if (typeof options !== 'object' || options === null || Array.isArray(options)) {
    throw new TypeError('options must be an object');
  }

  const { discountPercent = 0, taxPercent = 0 } = options;

  if (typeof discountPercent !== 'number' || !Number.isFinite(discountPercent)) {
    throw new TypeError('discountPercent must be a finite number');
  }
  if (discountPercent < 0 || discountPercent > 100) {
    throw new RangeError('discountPercent must be between 0 and 100');
  }

  if (typeof taxPercent !== 'number' || !Number.isFinite(taxPercent)) {
    throw new TypeError('taxPercent must be a finite number');
  }
  if (taxPercent < 0) {
    throw new RangeError('taxPercent must be greater than or equal to 0');
  }

  let subtotal = 0;

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];

    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      throw new TypeError(`items[${i}] must be an object`);
    }

    const { price, quantity } = item;

    if (typeof price !== 'number' || !Number.isFinite(price)) {
      throw new TypeError(`items[${i}].price must be a finite number`);
    }
    if (price < 0) {
      throw new RangeError(`items[${i}].price must be greater than or equal to 0`);
    }

    if (typeof quantity !== 'number' || !Number.isFinite(quantity)) {
      throw new TypeError(`items[${i}].quantity must be a finite number`);
    }
    if (!Number.isInteger(quantity) || quantity < 0) {
      throw new RangeError(`items[${i}].quantity must be a non-negative integer`);
    }

    subtotal += price * quantity;
  }

  const discounted = subtotal * (1 - discountPercent / 100);
  const total = discounted * (1 + taxPercent / 100);
  const rounded = Math.round((total + Number.EPSILON) * 100) / 100;

  return rounded === 0 ? 0 : rounded;
}
