export const FREE_SHIPPING_THRESHOLD = 200;
export const STANDARD_SHIPPING_FEE = 15;
export const TAX_RATE = 0.08;

export function roundCurrency(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(amount) {
  const numeric = Number.isFinite(amount) ? amount : 0;
  const rounded = roundCurrency(numeric);
  const normalized = Object.is(rounded, -0) ? 0 : rounded;
  const sign = normalized < 0 ? '-' : '';
  return `${sign}$${Math.abs(normalized).toFixed(2)}`;
}

export function addItem(items, product) {
  if (
    !product ||
    !product.id ||
    typeof product.price !== 'number' ||
    Number.isNaN(product.price) ||
    product.price < 0
  ) {
    throw new Error('Invalid product');
  }

  const existingIndex = items.findIndex((item) => item.id === product.id);
  if (existingIndex === -1) {
    return [...items, { ...product, quantity: 1 }];
  }

  return items.map((item, index) =>
    index === existingIndex ? { ...item, quantity: item.quantity + 1 } : item,
  );
}

export function updateItemQuantity(items, id, nextQuantity) {
  if (nextQuantity <= 0) {
    return removeItem(items, id);
  }

  return items.map((item) =>
    item.id === id ? { ...item, quantity: nextQuantity } : item,
  );
}

export function removeItem(items, id) {
  return items.filter((item) => item.id !== id);
}

export function validateCoupon(code, subtotal) {
  const normalized = typeof code === 'string' ? code.trim().toUpperCase() : '';

  if (!normalized) {
    return {
      valid: false,
      code: '',
      discount: 0,
      freeShipping: false,
      error: '',
    };
  }

  if (normalized === 'SAVE10') {
    if (subtotal <= 0) {
      return {
        valid: false,
        code: normalized,
        discount: 0,
        freeShipping: false,
        error: 'Add items before applying a coupon',
      };
    }

    return {
      valid: true,
      code: normalized,
      discount: roundCurrency(subtotal * 0.1),
      freeShipping: false,
      error: '',
    };
  }

  if (normalized === 'FLAT50') {
    if (subtotal < 100) {
      return {
        valid: false,
        code: normalized,
        discount: 0,
        freeShipping: false,
        error: 'Minimum order of $100.00 required for FLAT50',
      };
    }

    return {
      valid: true,
      code: normalized,
      discount: 50,
      freeShipping: false,
      error: '',
    };
  }

  if (normalized === 'FREESHIP') {
    if (subtotal <= 0) {
      return {
        valid: false,
        code: normalized,
        discount: 0,
        freeShipping: false,
        error: 'Add items before applying a coupon',
      };
    }

    return {
      valid: true,
      code: normalized,
      discount: 0,
      freeShipping: true,
      error: '',
    };
  }

  return {
    valid: false,
    code: normalized,
    discount: 0,
    freeShipping: false,
    error: 'Invalid coupon code',
  };
}

export function calculateCartSummary(items, couponCode = '') {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const rawSubtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const subtotal = roundCurrency(rawSubtotal);
  const coupon = validateCoupon(couponCode, subtotal);
  const discount = coupon.valid
    ? roundCurrency(Math.min(coupon.discount, subtotal))
    : 0;
  const discountedSubtotal = roundCurrency(Math.max(0, subtotal - discount));
  const shipping =
    subtotal === 0 ||
    subtotal >= FREE_SHIPPING_THRESHOLD ||
    coupon.freeShipping
      ? 0
      : STANDARD_SHIPPING_FEE;
  const tax = roundCurrency(discountedSubtotal * TAX_RATE);
  const total = roundCurrency(discountedSubtotal + shipping + tax);

  return {
    itemCount,
    subtotal,
    discount,
    shipping,
    tax,
    total,
    coupon,
  };
}
