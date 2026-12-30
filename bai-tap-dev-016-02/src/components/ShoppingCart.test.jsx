import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ShoppingCart, { DEFAULT_PRODUCTS } from './ShoppingCart';

describe('ShoppingCart component', () => {
  it('renders product catalog and empty cart state with disabled checkout', () => {
    render(<ShoppingCart />);

    for (const product of DEFAULT_PRODUCTS) {
      expect(screen.getByText(product.name)).toBeInTheDocument();
    }

    expect(screen.getByText('Your cart is empty')).toBeInTheDocument();
    expect(screen.getByTestId('cart-item-count')).toHaveTextContent('0 items');
    expect(screen.getByTestId('summary-total')).toHaveTextContent('$0.00');
    expect(screen.getByRole('button', { name: 'Checkout' })).toBeDisabled();
  });

  it('adds products, increments quantity on repeat add, and updates totals', async () => {
    const user = userEvent.setup();
    render(<ShoppingCart />);

    const addKeyboard = screen.getByRole('button', {
      name: 'Add Mechanical Keyboard to cart',
    });
    const addHub = screen.getByRole('button', {
      name: 'Add USB-C Hub to cart',
    });

    await user.click(addKeyboard);
    expect(screen.getByTestId('cart-item-count')).toHaveTextContent('1 item');
    expect(screen.getByTestId('summary-subtotal')).toHaveTextContent('$120.00');
    expect(screen.getByTestId('summary-shipping')).toHaveTextContent('$15.00');
    expect(screen.getByTestId('summary-tax')).toHaveTextContent('$9.60');
    expect(screen.getByTestId('summary-total')).toHaveTextContent('$144.60');

    await user.click(addKeyboard);
    await user.click(addHub);

    expect(screen.getByTestId('quantity-kb-1')).toHaveTextContent('2');
    expect(screen.getByTestId('quantity-hub-1')).toHaveTextContent('1');
    expect(screen.getByTestId('cart-item-count')).toHaveTextContent('3 items');
    // subtotal: 285 >= 200 -> free shipping, tax: 22.80, total: 307.80
    expect(screen.getByTestId('summary-subtotal')).toHaveTextContent('$285.00');
    expect(screen.getByTestId('summary-shipping')).toHaveTextContent('$0.00');
    expect(screen.getByTestId('summary-total')).toHaveTextContent('$307.80');
    expect(screen.getByRole('button', { name: 'Checkout' })).toBeEnabled();
  });

  it('updates item quantities with +/- buttons and removes items', async () => {
    const user = userEvent.setup();
    render(<ShoppingCart />);

    await user.click(
      screen.getByRole('button', { name: 'Add USB-C Hub to cart' }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Add Ergonomic Mouse to cart' }),
    );

    await user.click(
      screen.getByRole('button', { name: 'Increase quantity of USB-C Hub' }),
    );
    expect(screen.getByTestId('quantity-hub-1')).toHaveTextContent('2');

    await user.click(
      screen.getByRole('button', { name: 'Decrease quantity of USB-C Hub' }),
    );
    expect(screen.getByTestId('quantity-hub-1')).toHaveTextContent('1');

    await user.click(
      screen.getByRole('button', { name: 'Decrease quantity of USB-C Hub' }),
    );
    expect(screen.queryByTestId('quantity-hub-1')).not.toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Remove Ergonomic Mouse' }),
    );
    expect(screen.getByText('Your cart is empty')).toBeInTheDocument();
  });

  it('validates, applies, and clears coupon codes', async () => {
    const user = userEvent.setup();
    render(<ShoppingCart />);

    const couponInput = screen.getByLabelText('Coupon code');
    const applyButton = screen.getByRole('button', { name: 'Apply' });

    // Empty submit error
    await user.click(applyButton);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please enter a coupon code',
    );

    // Add USB-C Hub ($45) -> ineligible for FLAT50
    await user.click(
      screen.getByRole('button', { name: 'Add USB-C Hub to cart' }),
    );
    await user.type(couponInput, 'FLAT50');
    await user.click(applyButton);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Minimum order of $100.00 required for FLAT50',
    );

    // Invalid code
    await user.clear(couponInput);
    await user.type(couponInput, 'BADCODE');
    await user.click(applyButton);
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid coupon code');

    // Valid SAVE10 coupon
    await user.clear(couponInput);
    await user.type(couponInput, 'save10');
    await user.click(applyButton);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Coupon SAVE10 applied!',
    );
    expect(screen.getByTestId('summary-discount')).toHaveTextContent('-$4.50');

    // Add Mechanical Keyboard ($120) so subtotal is $165 -> eligible for FLAT50
    await user.click(
      screen.getByRole('button', { name: 'Add Mechanical Keyboard to cart' }),
    );
    await user.clear(couponInput);
    await user.type(couponInput, 'FLAT50');
    await user.click(applyButton);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Coupon FLAT50 applied!',
    );
    expect(screen.getByTestId('summary-discount')).toHaveTextContent('-$50.00');

    // Remove keyboard -> subtotal drops to $45, FLAT50 becomes ineligible live
    await user.click(
      screen.getByRole('button', { name: 'Remove Mechanical Keyboard' }),
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Minimum order of $100.00 required for FLAT50',
    );
    expect(screen.getByTestId('summary-discount')).toHaveTextContent('$0.00');

    // Clear coupon
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(couponInput).toHaveValue('');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('completes checkout, invokes onCheckout, shows confirmation, and resets cart', async () => {
    const user = userEvent.setup();
    const onCheckout = vi.fn();
    render(<ShoppingCart onCheckout={onCheckout} />);

    await user.click(
      screen.getByRole('button', { name: 'Add Mechanical Keyboard to cart' }),
    );
    await user.type(screen.getByLabelText('Coupon code'), 'SAVE10');
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    await user.click(screen.getByRole('button', { name: 'Checkout' }));

    expect(onCheckout).toHaveBeenCalledTimes(1);
    const [summary, items] = onCheckout.mock.calls[0];
    expect(summary.total).toBe(131.64);
    expect(items).toEqual([
      { id: 'kb-1', name: 'Mechanical Keyboard', price: 120, quantity: 1 },
    ]);

    expect(screen.getByRole('status')).toHaveTextContent(
      'Order confirmed! Total charged: $131.64',
    );
    expect(screen.getByText('Your cart is empty')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Checkout' })).toBeDisabled();
  });
});
