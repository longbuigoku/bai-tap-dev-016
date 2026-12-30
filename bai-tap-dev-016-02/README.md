# bai-tap-dev-016-02 — Vite + React + Vitest Testing

Dự án Vite + React minh họa cách viết test cho component thật (`ShoppingCart`) và logic nghiệp vụ (`cartLogic`), đảm bảo độ phủ (coverage) ≥ 60% và chạy ổn định trong CI.

## Cấu trúc chính

- `src/utils/cartLogic.js` — Các hàm thuần xử lý giỏ hàng: thêm, cập nhật số lượng, xóa, kiểm tra mã giảm giá (`SAVE10`, `FLAT50`, `FREESHIP`), tính tổng/thuế/phí ship.
- `src/utils/cartLogic.test.js` — Unit test cho toàn bộ logic và các trường hợp biên.
- `src/components/ShoppingCart.jsx` — Component React tương tác thật (danh sách sản phẩm, giỏ hàng, tăng/giảm/xóa, mã giảm giá, thanh toán).
- `src/components/ShoppingCart.test.jsx` — Component test với React Testing Library và `user-event`.
- `vite.config.js` — Cấu hình Vitest (`jsdom`), coverage V8 và ngưỡng bắt buộc `60%` cho statements, branches, functions, lines.
- `.github/workflows/ci.yml` — Workflow GitHub Actions chạy `npm ci`, `npm run test:ci`, và `npm run build` trên Node 20 & 22.

## Lệnh sử dụng

```bash
npm install          # Cài đặt dependencies
npm run dev          # Chạy dev server Vite
npm test             # Chạy toàn bộ test (single run, không treo watch mode)
npm run test:watch   # Chạy test ở chế độ watch khi phát triển
npm run test:coverage # Chạy test kèm báo cáo coverage
npm run test:ci      # Chạy test verbose + coverage check (dùng trong CI)
npm run build        # Build bản production vào dist/
```

## Ngưỡng coverage

Cấu hình trong `vite.config.js` tự động fail nếu bất kỳ chỉ số nào dưới 60%:

- Statements ≥ 60%
- Branches ≥ 60%
- Functions ≥ 60%
- Lines ≥ 60%
