import './style.css';
import { calculateOrderTotal } from './utils/calculateOrderTotal.js';

const sampleItems = [
  { name: 'Bàn phím cơ', price: 49.99, quantity: 1 },
  { name: 'Chuột không dây', price: 24.5, quantity: 2 },
];

const app = document.querySelector('#app');

app.innerHTML = `
  <main class="card">
    <h1>Bài tập DEV 016-01</h1>
    <p class="subtitle">Demo hàm tiện ích <code>calculateOrderTotal</code> với Vite &amp; Vitest.</p>

    <table class="items">
      <thead>
        <tr>
          <th>Sản phẩm</th>
          <th>Đơn giá</th>
          <th>Số lượng</th>
        </tr>
      </thead>
      <tbody>
        ${sampleItems
          .map(
            (item) => `
              <tr>
                <td>${item.name}</td>
                <td>$${item.price.toFixed(2)}</td>
                <td>${item.quantity}</td>
              </tr>
            `,
          )
          .join('')}
      </tbody>
    </table>

    <div class="field-grid">
      <label>
        Giảm giá (%)
        <input id="discount" type="number" step="0.01" value="10" />
      </label>
      <label>
        Thuế (%)
        <input id="tax" type="number" step="0.01" value="8" />
      </label>
    </div>

    <div id="result" class="result" aria-live="polite"></div>
  </main>
`;

const discountInput = document.querySelector('#discount');
const taxInput = document.querySelector('#tax');
const resultEl = document.querySelector('#result');

function renderTotal() {
  const discountPercent = Number(discountInput.value);
  const taxPercent = Number(taxInput.value);

  try {
    const total = calculateOrderTotal(sampleItems, { discountPercent, taxPercent });
    resultEl.classList.remove('error');
    resultEl.textContent = `Tổng thanh toán: $${total.toFixed(2)}`;
  } catch (error) {
    resultEl.classList.add('error');
    resultEl.textContent = `Lỗi: ${error.message}`;
  }
}

discountInput.addEventListener('input', renderTotal);
taxInput.addEventListener('input', renderTotal);

renderTotal();
