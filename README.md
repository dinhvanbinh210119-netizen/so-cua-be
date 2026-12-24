# Sổ của bé

App cài trên điện thoại (iPhone và Android) để cả nhà cùng ghi cân đo, tiêm chủng, mốc phát triển, lần ốm, ăn uống và vitamin của bé.

Trong kho mã này chỉ có mã của app. Dữ liệu của bé nằm trong điện thoại của gia đình và trong một kho riêng (Google Apps Script) thuộc tài khoản Google của gia đình, mở bằng mã trong link mời.

## Có gì ở đâu

| Thư mục | Việc |
| --- | --- |
| `src/` | Mã app (Preact). `store.js` giữ sổ, `sync.js` đồng bộ, `model.js` tính lịch và việc cần làm, `data/` là bảng WHO, lịch tiêm, mốc phát triển |
| `server/` | Kho chung chạy trên Google Apps Script |
| `static/` | Trang gốc, biểu tượng, font chữ hẹp ở trang chủ, phần chạy khi mất mạng |
| `docs/` | Bản đã đóng gói, GitHub Pages phục vụ thư mục này |
| `tests/` | Bài thử phần tính toán, đồng bộ và thử app như người dùng |

## Sửa và đưa lên mạng

```
npm ci
npm test                 # phần tính toán và đồng bộ
npm run test:app         # mở app trong trình duyệt, cần Playwright
npm run build            # đóng gói ra docs/
```

`site.config.json` giữ `server` (mã triển khai Apps Script) và `url` (địa chỉ app). Sửa mã xong thì chạy `npm run build` rồi đẩy lên nhánh `main`. Điện thoại tự tải bản mới ở lần mở sau.

Đổi `server/Code.gs`: dán vào dự án Apps Script, chọn Triển khai, Quản lý bản triển khai, sửa bản đang chạy và chọn phiên bản mới. Đừng tạo bản triển khai khác vì link kho chung sẽ đổi.

## Font chữ

Tên bé và số đo ở trang chủ dùng `static/fonts/narrow-h.woff2`: chữ hoa dáng Arial Narrow (kiểu .VnArial NarrowH) nhưng gõ được Unicode tiếng Việt. `tools/font.py` dựng font này từ Liberation Sans, giấy phép ở `static/fonts/OFL.txt`. Chữ còn lại là Barlow.

## Nguồn số liệu

Chuẩn tăng trưởng WHO 2006, sáu mốc vận động WHO, bộ mốc phát triển CDC 2022, Thông tư 52/2025/TT-BYT và lịch tiêm dịch vụ tại Việt Nam. App giúp ghi chép và nhắc lịch, không thay lời bác sĩ.
