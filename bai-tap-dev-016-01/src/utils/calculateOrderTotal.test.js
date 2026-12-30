import { describe, it, expect } from 'vitest';
import { calculateOrderTotal } from './calculateOrderTotal.js';

describe('calculateOrderTotal', () => {
  describe('normal cases', () => {
    it('calculates total for a single item with default options', () => {
      expect(calculateOrderTotal([{ price: 100, quantity: 2 }])).toBe(200);
    });

    it('calculates total for multiple items with different prices and quantities', () => {
      const items = [
        { price: 25, quantity: 2 },
        { price: 10.5, quantity: 4 },
        { price: 7, quantity: 1 },
      ];
      expect(calculateOrderTotal(items)).toBe(99);
    });

    it('applies discount only', () => {
      const items = [{ price: 200, quantity: 1 }];
      expect(calculateOrderTotal(items, { discountPercent: 15 })).toBe(170);
    });

    it('applies tax only', () => {
      const items = [{ price: 100, quantity: 1 }];
      expect(calculateOrderTotal(items, { taxPercent: 8 })).toBe(108);
    });

    it('applies discount before tax', () => {
      const items = [{ price: 100, quantity: 2 }];
      // subtotal = 200, after 10% discount = 180, after 8% tax = 194.4
      expect(calculateOrderTotal(items, { discountPercent: 10, taxPercent: 8 })).toBe(194.4);
    });
  });

  describe('boundary and empty cases', () => {
    it('returns 0 for an empty items array with or without discount and tax', () => {
      expect(calculateOrderTotal([])).toBe(0);
      expect(calculateOrderTotal([], { discountPercent: 50, taxPercent: 20 })).toBe(0);
    });

    it('handles free items (price = 0)', () => {
      expect(calculateOrderTotal([{ price: 0, quantity: 5 }], { taxPercent: 10 })).toBe(0);
    });

    it('handles items with quantity = 0', () => {
      const items = [
        { price: 50, quantity: 0 },
        { price: 20, quantity: 1 },
      ];
      expect(calculateOrderTotal(items)).toBe(20);
    });

    it('handles discountPercent = 0 and taxPercent = 0', () => {
      expect(
        calculateOrderTotal([{ price: 45, quantity: 2 }], { discountPercent: 0, taxPercent: 0 }),
      ).toBe(90);
    });

    it('returns positive 0 when discountPercent is 100 even with taxPercent > 0', () => {
      const result = calculateOrderTotal([{ price: 100, quantity: 3 }], {
        discountPercent: 100,
        taxPercent: 10,
      });
      expect(Object.is(result, 0)).toBe(true);
    });

    it('allows tax rates greater than 100%', () => {
      expect(calculateOrderTotal([{ price: 100, quantity: 1 }], { taxPercent: 150 })).toBe(250);
    });

    it('handles large order values accurately', () => {
      expect(
        calculateOrderTotal([{ price: 1000000, quantity: 5 }], {
          discountPercent: 10,
          taxPercent: 8,
        }),
      ).toBe(4860000);
    });

    it('handles omitted, undefined, or partial options', () => {
      const items = [{ price: 50, quantity: 2 }];
      expect(calculateOrderTotal(items, undefined)).toBe(100);
      expect(calculateOrderTotal(items, { discountPercent: 10 })).toBe(90);
      expect(calculateOrderTotal(items, { taxPercent: 8 })).toBe(108);
      expect(
        calculateOrderTotal(items, { discountPercent: undefined, taxPercent: undefined }),
      ).toBe(100);
    });
  });

  describe('floating-point precision and rounding', () => {
    it('handles 0.1 + 0.2 floating-point addition', () => {
      const items = [
        { price: 0.1, quantity: 1 },
        { price: 0.2, quantity: 1 },
      ];
      expect(calculateOrderTotal(items)).toBe(0.3);
    });

    it('handles decimal prices multiplied by quantity', () => {
      expect(calculateOrderTotal([{ price: 19.99, quantity: 3 }])).toBe(59.97);
    });

    it('rounds half-cent values properly', () => {
      expect(calculateOrderTotal([{ price: 1.005, quantity: 1 }])).toBe(1.01);
    });

    it('rounds repeating decimal results from discount and tax', () => {
      // 19.99 * 1.1 = 21.989 -> 21.99
      expect(calculateOrderTotal([{ price: 19.99, quantity: 1 }], { taxPercent: 10 })).toBe(21.99);
    });
  });

  describe('invalid inputs', () => {
    it.each([null, undefined, 'items', 123, { price: 10, quantity: 1 }])(
      'throws TypeError when items is %p',
      (invalidItems) => {
        expect(() => calculateOrderTotal(invalidItems)).toThrow(TypeError);
      },
    );

    it.each([null, 'options', 42, []])('throws TypeError when options is %p', (invalidOptions) => {
      expect(() => calculateOrderTotal([], invalidOptions)).toThrow(TypeError);
    });

    it.each([null, undefined, 'item', 10, []])(
      'throws TypeError when an item element is %p',
      (invalidItem) => {
        expect(() => calculateOrderTotal([invalidItem])).toThrow(TypeError);
      },
    );

    it.each([undefined, '10', Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
      'throws TypeError when item.price is %p',
      (invalidPrice) => {
        expect(() => calculateOrderTotal([{ price: invalidPrice, quantity: 1 }])).toThrow(
          TypeError,
        );
      },
    );

    it.each([-1, -0.01])('throws RangeError when item.price is %p', (negativePrice) => {
      expect(() => calculateOrderTotal([{ price: negativePrice, quantity: 1 }])).toThrow(
        RangeError,
      );
    });

    it.each([undefined, '2', Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
      'throws TypeError when item.quantity is %p',
      (invalidQuantity) => {
        expect(() => calculateOrderTotal([{ price: 10, quantity: invalidQuantity }])).toThrow(
          TypeError,
        );
      },
    );

    it.each([-1, 1.5])('throws RangeError when item.quantity is %p', (invalidQuantity) => {
      expect(() => calculateOrderTotal([{ price: 10, quantity: invalidQuantity }])).toThrow(
        RangeError,
      );
    });

    it.each(['10', Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
      'throws TypeError when discountPercent is %p',
      (invalidDiscount) => {
        expect(() =>
          calculateOrderTotal([{ price: 10, quantity: 1 }], { discountPercent: invalidDiscount }),
        ).toThrow(TypeError);
      },
    );

    it.each([-5, 100.01, 150])(
      'throws RangeError when discountPercent is %p',
      (outOfRangeDiscount) => {
        expect(() =>
          calculateOrderTotal([{ price: 10, quantity: 1 }], {
            discountPercent: outOfRangeDiscount,
          }),
        ).toThrow(RangeError);
      },
    );

    it.each(['8', Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
      'throws TypeError when taxPercent is %p',
      (invalidTax) => {
        expect(() =>
          calculateOrderTotal([{ price: 10, quantity: 1 }], { taxPercent: invalidTax }),
        ).toThrow(TypeError);
      },
    );

    it('throws RangeError when taxPercent is negative', () => {
      expect(() =>
        calculateOrderTotal([{ price: 10, quantity: 1 }], { taxPercent: -1 }),
      ).toThrow(RangeError);
    });
  });

  describe('immutability', () => {
    it('does not mutate input items array, item objects, or options object', () => {
      const items = Object.freeze([
        Object.freeze({ price: 20, quantity: 2 }),
        Object.freeze({ price: 15, quantity: 1 }),
      ]);
      const options = Object.freeze({ discountPercent: 10, taxPercent: 8 });

      const result = calculateOrderTotal(items, options);

      expect(result).toBe(53.46);
      expect(items).toEqual([
        { price: 20, quantity: 2 },
        { price: 15, quantity: 1 },
      ]);
      expect(options).toEqual({ discountPercent: 10, taxPercent: 8 });
    });
  });
});
