import { describe, expect, it } from 'vitest';
import {
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
  addItem,
  calculateCartSummary,
  formatCurrency,
  removeItem,
  roundCurrency,
  updateItemQuantity,
  validateCoupon,
} from './cartLogic';

const keyboard = { id: 'kb-1', name: 'Mechanical Keyboard', price: 120 };
const hub = { id: 'hub-1', name: 'USB-C Hub', price: 45 };

describe('roundCurrency and formatCurrency', () => {
  it('rounds floating point numbers to two decimal places', () => {
    expect(roundCurrency(10.005)).toBe(10.01);
    expect(roundCurrency(19.991)).toBe(19.99);
  });

  it('formats positive, zero, negative, and invalid amounts', () => {
    expect(formatCurrency(120)).toBe('$120.00');
    expect(formatCurrency(0)).toBe('$0.00');
    expect(formatCurrency(-12.5)).toBe('-$12.50');
    expect(formatCurrency(-0)).toBe('$0.00');
    expect(formatCurrency(Number.NaN)).toBe('$0.00');
  });
});

describe('addItem', () => {
  it('adds a new product with quantity 1 without mutating input', () => {
    const initial = [];
    const result = addItem(initial, keyboard);

    expect(result).toEqual([{ ...keyboard, quantity: 1 }]);
    expect(initial).toEqual([]);
  });

  it('increments quantity when the product already exists', () => {
    const initial = [{ ...keyboard, quantity: 1 }, { ...hub, quantity: 2 }];
    const result = addItem(initial, keyboard);

    expect(result).toEqual([
      { ...keyboard, quantity: 2 },
      { ...hub, quantity: 2 },
    ]);
    expect(initial[0].quantity).toBe(1);
  });

  it('throws an error for invalid products', () => {
    expect(() => addItem([], null)).toThrow('Invalid product');
    expect(() => addItem([], { name: 'Missing id', price: 10 })).toThrow(
      'Invalid product',
    );
    expect(() => addItem([], { id: 'bad', name: 'Bad price', price: -5 })).toThrow(
      'Invalid product',
    );
    expect(() =>
      addItem([], { id: 'nan', name: 'NaN price', price: Number.NaN }),
    ).toThrow('Invalid product');
  });
});

describe('updateItemQuantity', () => {
  it('updates quantity for the matching item', () => {
    const items = [{ ...keyboard, quantity: 2 }, { ...hub, quantity: 1 }];
    const result = updateItemQuantity(items, 'kb-1', 4);

    expect(result[0].quantity).toBe(4);
    expect(result[1].quantity).toBe(1);
  });

  it('removes the item when nextQuantity is zero or negative', () => {
    const items = [{ ...keyboard, quantity: 1 }, { ...hub, quantity: 1 }];
    expect(updateItemQuantity(items, 'kb-1', 0)).toEqual([
      { ...hub, quantity: 1 },
    ]);
    expect(updateItemQuantity(items, 'kb-1', -2)).toEqual([
      { ...hub, quantity: 1 },
    ]);
  });
});

describe('removeItem', () => {
  it('removes only the item with matching id', () => {
    const items = [{ ...keyboard, quantity: 1 }, { ...hub, quantity: 2 }];
    expect(removeItem(items, 'kb-1')).toEqual([{ ...hub, quantity: 2 }]);
  });
});

describe('validateCoupon', () => {
  it('returns inactive result for empty or whitespace code', () => {
    expect(validateCoupon('', 100)).toEqual({
      valid: false,
      code: '',
      discount: 0,
      freeShipping: false,
      error: '',
    });
    expect(validateCoupon('   ', 100).code).toBe('');
  });

  it('accepts SAVE10 case-insensitively and trims whitespace', () => {
    expect(validateCoupon('  save10 ', 120)).toEqual({
      valid: true,
      code: 'SAVE10',
      discount: 12,
      freeShipping: false,
      error: '',
    });
  });

  it('rejects SAVE10 and FREESHIP when subtotal is zero', () => {
    expect(validateCoupon('SAVE10', 0)).toMatchObject({
      valid: false,
      error: 'Add items before applying a coupon',
    });
    expect(validateCoupon('FREESHIP', 0)).toMatchObject({
      valid: false,
      error: 'Add items before applying a coupon',
    });
  });

  it('enforces minimum subtotal of $100 for FLAT50', () => {
    expect(validateCoupon('FLAT50', 99.99)).toMatchObject({
      valid: false,
      error: 'Minimum order of $100.00 required for FLAT50',
    });
    expect(validateCoupon('flat50', 100)).toEqual({
      valid: true,
      code: 'FLAT50',
      discount: 50,
      freeShipping: false,
      error: '',
    });
  });

  it('validates FREESHIP when subtotal is positive', () => {
    expect(validateCoupon('freeship', 45)).toEqual({
      valid: true,
      code: 'FREESHIP',
      discount: 0,
      freeShipping: true,
      error: '',
    });
  });

  it('rejects unknown coupon codes', () => {
    expect(validateCoupon('NOPE', 100)).toEqual({
      valid: false,
      code: 'NOPE',
      discount: 0,
      freeShipping: false,
      error: 'Invalid coupon code',
    });
  });
});

describe('calculateCartSummary', () => {
  it('returns zeroes for an empty cart', () => {
    expect(calculateCartSummary([])).toEqual({
      itemCount: 0,
      subtotal: 0,
      discount: 0,
      shipping: 0,
      tax: 0,
      total: 0,
      coupon: {
        valid: false,
        code: '',
        discount: 0,
        freeShipping: false,
        error: '',
      },
    });
  });

  it('applies standard shipping below the free shipping threshold', () => {
    const summary = calculateCartSummary([{ ...hub, quantity: 2 }]);
    // subtotal: 90, shipping: 15, tax: 7.20, total: 112.20
    expect(summary.itemCount).toBe(2);
    expect(summary.subtotal).toBe(90);
    expect(summary.shipping).toBe(STANDARD_SHIPPING_FEE);
    expect(summary.tax).toBe(7.2);
    expect(summary.total).toBe(112.2);
  });

  it('grants free shipping at or above FREE_SHIPPING_THRESHOLD', () => {
    const summary = calculateCartSummary([
      { id: 'item-1', name: 'Monitor', price: FREE_SHIPPING_THRESHOLD, quantity: 1 },
    ]);
    expect(summary.shipping).toBe(0);
    expect(summary.tax).toBe(16);
    expect(summary.total).toBe(216);
  });

  it('applies FREESHIP coupon to waive shipping under threshold', () => {
    const summary = calculateCartSummary([{ ...hub, quantity: 1 }], 'FREESHIP');
    expect(summary.shipping).toBe(0);
    expect(summary.discount).toBe(0);
    expect(summary.tax).toBe(3.6);
    expect(summary.total).toBe(48.6);
  });

  it('applies SAVE10 discount before computing tax', () => {
    const summary = calculateCartSummary([{ ...keyboard, quantity: 1 }], 'SAVE10');
    // subtotal: 120, discount: 12, discounted: 108, shipping: 15, tax: 8.64, total: 131.64
    expect(summary.subtotal).toBe(120);
    expect(summary.discount).toBe(12);
    expect(summary.shipping).toBe(15);
    expect(summary.tax).toBe(8.64);
    expect(summary.total).toBe(131.64);
  });
});
