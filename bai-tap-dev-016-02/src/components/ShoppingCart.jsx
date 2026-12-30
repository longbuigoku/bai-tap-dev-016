import { useMemo, useState } from 'react';
import {
  FREE_SHIPPING_THRESHOLD,
  addItem,
  calculateCartSummary,
  formatCurrency,
  removeItem,
  updateItemQuantity,
  validateCoupon,
} from '../utils/cartLogic';

export const DEFAULT_PRODUCTS = [
  { id: 'kb-1', name: 'Mechanical Keyboard', price: 120 },
  { id: 'hub-1', name: 'USB-C Hub', price: 45 },
  { id: 'mouse-1', name: 'Ergonomic Mouse', price: 65 },
];

export default function ShoppingCart({
  products = DEFAULT_PRODUCTS,
  initialItems = [],
  onCheckout,
}) {
  const [items, setItems] = useState(initialItems);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [couponError, setCouponError] = useState('');
  const [checkoutMessage, setCheckoutMessage] = useState('');

  const summary = useMemo(
    () => calculateCartSummary(items, appliedCoupon),
    [items, appliedCoupon],
  );

  const activeCouponError =
    couponError || (appliedCoupon && !summary.coupon.valid ? summary.coupon.error : '');

  const handleAddProduct = (product) => {
    setCheckoutMessage('');
    setItems((prev) => addItem(prev, product));
  };

  const handleUpdateQuantity = (id, nextQuantity) => {
    setItems((prev) => updateItemQuantity(prev, id, nextQuantity));
  };

  const handleRemoveItem = (id) => {
    setItems((prev) => removeItem(prev, id));
  };

  const handleApplyCoupon = (event) => {
    event.preventDefault();
    const result = validateCoupon(couponInput, summary.subtotal);

    if (!couponInput.trim()) {
      setCouponError('Please enter a coupon code');
      return;
    }

    if (!result.valid) {
      setAppliedCoupon('');
      setCouponError(result.error);
      return;
    }

    setCouponError('');
    setAppliedCoupon(result.code);
  };

  const handleClearCoupon = () => {
    setAppliedCoupon('');
    setCouponInput('');
    setCouponError('');
  };

  const handleCheckout = () => {
    if (items.length === 0) {
      return;
    }

    onCheckout?.(summary, items);
    setCheckoutMessage(
      `Order confirmed! Total charged: ${formatCurrency(summary.total)}`,
    );
    setItems([]);
    setAppliedCoupon('');
    setCouponInput('');
    setCouponError('');
  };

  return (
    <div className="cart-layout">
      <section className="panel" aria-labelledby="catalog-heading">
        <h2 id="catalog-heading">Products</h2>
        <p className="hint">
          Free shipping on orders over {formatCurrency(FREE_SHIPPING_THRESHOLD)}.
        </p>
        <ul className="product-list">
          {products.map((product) => (
            <li key={product.id} className="product-item">
              <div>
                <div className="product-name">{product.name}</div>
                <div className="product-price">
                  {formatCurrency(product.price)}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                aria-label={`Add ${product.name} to cart`}
                onClick={() => handleAddProduct(product)}
              >
                Add to cart
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel" aria-labelledby="cart-heading">
        <div className="cart-header">
          <h2 id="cart-heading">Shopping Cart</h2>
          <span className="badge" data-testid="cart-item-count">
            {summary.itemCount} {summary.itemCount === 1 ? 'item' : 'items'}
          </span>
        </div>

        {checkoutMessage && (
          <div className="banner banner-success" role="status">
            {checkoutMessage}
          </div>
        )}

        {items.length === 0 ? (
          <p className="empty-state">Your cart is empty</p>
        ) : (
          <ul className="cart-list">
            {items.map((item) => (
              <li key={item.id} className="cart-item">
                <div className="cart-item-info">
                  <div className="product-name">{item.name}</div>
                  <div className="product-price">
                    {formatCurrency(item.price)} each · Line total:{' '}
                    {formatCurrency(item.price * item.quantity)}
                  </div>
                </div>
                <div className="cart-item-controls">
                  <button
                    type="button"
                    className="btn btn-icon"
                    aria-label={`Decrease quantity of ${item.name}`}
                    onClick={() =>
                      handleUpdateQuantity(item.id, item.quantity - 1)
                    }
                  >
                    -
                  </button>
                  <span
                    className="quantity"
                    data-testid={`quantity-${item.id}`}
                  >
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    className="btn btn-icon"
                    aria-label={`Increase quantity of ${item.name}`}
                    onClick={() =>
                      handleUpdateQuantity(item.id, item.quantity + 1)
                    }
                  >
                    +
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => handleRemoveItem(item.id)}
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <form className="coupon-form" onSubmit={handleApplyCoupon}>
          <label htmlFor="coupon-input">Coupon code</label>
          <div className="coupon-row">
            <input
              id="coupon-input"
              type="text"
              value={couponInput}
              placeholder="SAVE10, FLAT50, FREESHIP"
              onChange={(event) => {
                setCouponInput(event.target.value);
                if (couponError) {
                  setCouponError('');
                }
              }}
            />
            <button type="submit" className="btn btn-secondary">
              Apply
            </button>
            {appliedCoupon && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={handleClearCoupon}
              >
                Clear
              </button>
            )}
          </div>
          {activeCouponError && (
            <p className="message message-error" role="alert">
              {activeCouponError}
            </p>
          )}
          {summary.coupon.valid && (
            <p className="message message-success" role="status">
              Coupon {summary.coupon.code} applied!
            </p>
          )}
        </form>

        <dl className="summary">
          <div className="summary-row">
            <dt>Subtotal</dt>
            <dd data-testid="summary-subtotal">
              {formatCurrency(summary.subtotal)}
            </dd>
          </div>
          <div className="summary-row">
            <dt>Discount</dt>
            <dd data-testid="summary-discount">
              {summary.discount > 0
                ? `-${formatCurrency(summary.discount)}`
                : formatCurrency(0)}
            </dd>
          </div>
          <div className="summary-row">
            <dt>Shipping</dt>
            <dd data-testid="summary-shipping">
              {formatCurrency(summary.shipping)}
            </dd>
          </div>
          <div className="summary-row">
            <dt>Tax</dt>
            <dd data-testid="summary-tax">{formatCurrency(summary.tax)}</dd>
          </div>
          <div className="summary-row summary-total">
            <dt>Total</dt>
            <dd data-testid="summary-total">{formatCurrency(summary.total)}</dd>
          </div>
        </dl>

        <button
          type="button"
          className="btn btn-checkout"
          disabled={items.length === 0}
          onClick={handleCheckout}
        >
          Checkout
        </button>
      </section>
    </div>
  );
}
