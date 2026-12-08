# 🎭 CosplayVerse – Website bán đồ cosplay

Website bán áo quần, tóc giả, đạo cụ và phụ kiện cosplay.
**Frontend** Vue 3 + Bootstrap 5 · **Backend** Node.js REST API (không cần cài thư viện) · **Database** file JSON.

## 1. Chạy website

Yêu cầu: **Node.js 18 trở lên** và có Internet (giao diện tải Vue, Bootstrap, Chart.js từ CDN).
Dự án **không có thư viện nào cần cài** – không cần `npm install`.

```bash
npm start            # chạy server: http://localhost:3000
npm run dev          # như trên nhưng tự khởi động lại khi sửa code backend
npm run seed         # XÓA dữ liệu hiện tại, tạo lại dữ liệu mẫu từ database/seed.json (có sao lưu file cũ)
```

| Vai trò | Tài khoản | Mật khẩu |
|---|---|---|
| Admin | `admin` | `Admin@123` |
| Nhân viên | `nhanvien` | `Staff@123` |
| Khách hàng | `khachhang` | `Khach@123` |

> Trang đăng nhập có nút bấm để điền sẵn tài khoản demo. Khi triển khai thật hãy đổi mật khẩu các tài khoản này (trang **Tài khoản quản trị**).

## 2. Cấu trúc thư mục

```
cosplay-shop-v3/
├── frontend/
│   └── public/                  ← thư mục web (server phục vụ nguyên thư mục này)
│       ├── index.html           ← trang gốc, nạp thư viện CDN
│       ├── style.css            ← giao diện chung (cửa hàng + quản trị)
│       ├── app.js               ← khởi động Vue, khai báo các đường dẫn (router) và phân quyền trang
│       ├── images/              ← ảnh sản phẩm mẫu
│       ├── uploads/             ← ảnh admin tải lên
│       └── src/
│           ├── store.mjs        ← trạng thái chung, giỏ hàng, hàm gọi API
│           ├── App.vue          ← khung trang (cửa hàng / quản trị)
│           ├── components/      ← ProductCard, Pager, Chart
│           ├── views/           ← các trang: Home, Shop, Product, Cart, Checkout, Auth, Account, OrderDetail…
│           │   └── admin/       ← Dashboard, Products, Categories, Orders, Customers, Vouchers, Staff
│           └── assets/          ← logo.svg
│
├── backend/
│   ├── server.js                ← khởi động server HTTP
│   ├── routes/                  ← khai báo API: URL → quyền → controller
│   ├── controllers/             ← xử lý từng nhóm API (auth, products, orders, …)
│   ├── services/                ← nghiệp vụ đơn hàng, voucher, điểm thưởng, tồn kho
│   ├── middleware/              ← đăng nhập/phân quyền, chống CSRF, giới hạn thử mật khẩu, đọc body, file tĩnh, log
│   ├── utils/                   ← mã hóa mật khẩu/token, hàm tiện ích
│   └── config/                  ← đọc .env, cấu hình, lớp đọc/ghi JSON (db.js), tạo dữ liệu mẫu (seed.js)
│
├── database/
│   ├── data.json                ← DỮ LIỆU CHÍNH (tài khoản, sản phẩm, đơn hàng…) – tự ghi sau mỗi thao tác
│   └── seed.json                ← dữ liệu gốc để tạo lại data.json
│
├── package.json                 ← tên dự án + lệnh chạy (start, dev, seed)
├── .env                         ← cấu hình & thông tin bí mật (KHÔNG đưa lên GitHub)
├── .env.example                 ← mẫu .env để chia sẻ
├── .gitignore
└── README.md
```

| Thành phần | Nhiệm vụ |
|---|---|
| Frontend | Giao diện: sản phẩm, giỏ hàng, thanh toán, tài khoản, trang quản trị |
| Backend | API, đăng nhập & phân quyền, xử lý đơn hàng / tồn kho / voucher / điểm |
| Database | Lưu tài khoản, sản phẩm, danh mục, đơn hàng, voucher bằng JSON |
| package.json | Quản lý tên dự án và lệnh chạy |
| .env | Cổng, khóa phiên, tài khoản ngân hàng QR, cấu hình điểm thưởng |

## 3. Chức năng

- ✅ **Đăng ký, đăng nhập**, đổi hồ sơ / mật khẩu; **phân quyền Admin – Nhân viên – Khách** (bảng quyền ở mục 4).
- ✅ **Quản lý sản phẩm**: thêm / sửa / xóa / ẩn–hiện, biến thể size–màu có SKU và tồn kho riêng, **tải ảnh từ máy**, nhân bản sản phẩm, lọc sắp hết hàng.
- ✅ **Quản lý danh mục**: thêm / sửa / xóa, biểu tượng, **bảng size** chỉnh trực tiếp (hiện ở trang chi tiết sản phẩm). Không cho xóa danh mục còn sản phẩm.
- ✅ **Quản lý khách hàng**: danh sách, chi tiết (đơn hàng + lịch sử điểm), khóa / mở khóa, cộng–trừ điểm.
- ✅ **Giỏ hàng & đặt hàng**: kiểm tra tồn kho, chọn vận chuyển, COD hoặc **chuyển khoản QR (VietQR)**, dùng voucher và điểm thưởng.
- ✅ **Quản lý đơn hàng**: Chờ xác nhận → Đã xác nhận → Đóng gói → Đang giao → Hoàn thành (hoặc Hủy / Đổi trả); tự hoàn kho, hoàn voucher, hoàn điểm; ghi nhận đã thu tiền; **in hóa đơn**; **xuất CSV (Excel)**; lịch sử xử lý có ghi người thao tác.
- ✅ **Voucher**: giảm % hoặc số tiền, đơn tối thiểu, mức giảm tối đa, giới hạn lượt, điều kiện điểm, hạn dùng; thêm / sửa / bật–tắt / xóa.
- ✅ **Điểm thưởng**: cứ 10.000₫ của đơn hoàn thành = 1 điểm · **dùng điểm để trả tiền** (1 điểm = 100₫, tối đa 50% đơn) · hạng thành viên (Thành viên → VIP Bạc → VIP Vàng → Kim cương) · lịch sử điểm.
- ✅ **Lưu dữ liệu sau khi khởi động lại server** (mục 5).
- ✅ **Giao diện quản trị**: tổng quan (doanh thu, đơn hàng, top bán chạy, doanh thu theo danh mục, sắp hết hàng, đơn mới), sản phẩm, danh mục, đơn hàng, khách hàng, voucher, tài khoản quản trị. Dùng được trên điện thoại.
- ✅ **Thanh toán QR tự xác nhận** (tùy chọn): web nhận thông báo từ SePay và tự chuyển đơn sang "Đã thanh toán" (mục 8).

## 4. Phân quyền

| Chức năng | Khách | Nhân viên | Admin |
|---|:-:|:-:|:-:|
| Mua hàng, đặt đơn, tích / dùng điểm | ✔ | ✔ | ✔ |
| Xem tổng quan, quản lý đơn hàng | | ✔ | ✔ |
| Thêm / sửa sản phẩm, tải ảnh | | ✔ | ✔ |
| Xem danh mục, xem khách hàng | | ✔ | ✔ |
| Xóa sản phẩm, quản lý danh mục | | | ✔ |
| Khóa khách, chỉnh điểm thưởng | | | ✔ |
| Voucher, tài khoản quản trị | | | ✔ |

Quyền được kiểm tra **ở backend** (không chỉ ẩn nút trên giao diện). Luôn còn ít nhất 1 Admin hoạt động; không thể tự khóa / xóa / hạ quyền chính mình.

## 5. Lưu trữ dữ liệu (database/data.json)

- Khi khởi động, server đọc `database/data.json` vào bộ nhớ.
- **Mỗi thao tác thêm / sửa / xóa ghi xuống file ngay** (ghi file tạm rồi đổi tên để không bị hỏng file nếu mất điện giữa chừng). Tắt rồi bật lại server dữ liệu vẫn còn.
- Cứ 5 phút (khi có thao tác) server sao lưu thêm 1 bản `database/data.backup.json`; nếu `data.json` bị lỗi, server tự khôi phục từ bản này.
- Chưa có `data.json` → server tự tạo từ `seed.json`. Muốn làm lại từ đầu: `npm run seed` (hoặc xóa `data.json`).
- Mật khẩu **không lưu nguyên văn** (băm scrypt + salt). Phiên đăng nhập dùng token ký HMAC nên vẫn còn sau khi restart; khóa ký tự tạo ở `database/session.secret` (hoặc đặt `SESSION_SECRET` trong `.env`).
- Cấu trúc `data.json`: `users`, `categories`, `products` (kèm `variants`), `vouchers`, `shipping`, `orders`, `bankTx`, `seq` (bộ đếm mã đơn).

> Thư mục dự án nằm trong OneDrive/Google Drive vẫn chạy được, nhưng tốt nhất nên để ngoài thư mục đồng bộ để tránh xung đột file khi đang ghi.

## 6. Các API frontend đang sử dụng

Tất cả đường dẫn bắt đầu bằng `/api`. Gửi/nhận JSON; lỗi trả về `{ "message": "..." }`. Quyền: **Công khai** · **Đăng nhập** · **Nhân viên** (Admin + Nhân viên) · **Admin**.

| Method | Đường dẫn | Quyền | Dùng ở | Chức năng |
|---|---|---|---|---|
| GET | `/catalog` | Công khai | Mọi trang | Danh mục, sản phẩm đang bán, vận chuyển, ngân hàng QR, cấu hình điểm |
| POST | `/auth/register` | Công khai | Đăng ký | Tạo tài khoản khách và đăng nhập luôn |
| POST | `/auth/login` | Công khai | Đăng nhập | Đăng nhập (giới hạn 10 lần / 10 phút) |
| POST | `/auth/logout` | Công khai | Thanh trên | Đăng xuất |
| GET | `/auth/me` | Công khai | Khởi động | Thông tin người đang đăng nhập (hoặc `null`) |
| PUT | `/auth/profile` | Đăng nhập | Tài khoản | Sửa họ tên, email, SĐT, địa chỉ |
| PUT | `/auth/password` | Đăng nhập | Tài khoản | Đổi mật khẩu |
| GET | `/my/points` | Đăng nhập | Tài khoản | Điểm và lịch sử điểm |
| GET | `/vouchers/available` | Đăng nhập | Thanh toán | Voucher đang dùng được |
| POST | `/vouchers/check` | Đăng nhập | Thanh toán | Kiểm tra mã và tính số tiền giảm |
| POST | `/orders` | Đăng nhập | Thanh toán | Đặt hàng (tính lại giá, trừ kho, voucher, điểm ở server) |
| GET | `/my/orders` | Đăng nhập | Tài khoản | Đơn hàng của tôi |
| GET | `/my/orders/:id` | Đăng nhập | Chi tiết đơn | Chi tiết đơn (trang tự hỏi lại mỗi 5 giây khi chờ chuyển khoản) |
| POST | `/my/orders/:id/cancel` | Đăng nhập | Chi tiết đơn | Hủy đơn đang chờ xác nhận |
| GET | `/admin/stats?group=&from=&to=` | Nhân viên | Tổng quan | Thống kê theo ngày / tuần / tháng / quý |
| GET | `/admin/products` | Nhân viên | Sản phẩm | Tất cả sản phẩm (kể cả đang ẩn) |
| POST | `/admin/products` | Nhân viên | Sản phẩm | Thêm sản phẩm |
| PUT | `/admin/products/:id` | Nhân viên | Sản phẩm | Sửa / ẩn–hiện sản phẩm |
| DELETE | `/admin/products/:id` | **Admin** | Sản phẩm | Xóa sản phẩm |
| POST | `/admin/upload` | Nhân viên | Sản phẩm | Tải ảnh lên (PNG/JPG/WEBP/GIF ≤ 2MB) |
| GET | `/admin/categories` | Nhân viên | Danh mục | Danh mục kèm số sản phẩm |
| POST / PUT / DELETE | `/admin/categories[/:id]` | **Admin** | Danh mục | Thêm / sửa / xóa danh mục và bảng size |
| GET | `/admin/orders` | Nhân viên | Đơn hàng | Tất cả đơn hàng |
| PUT | `/admin/orders/:id/status` | Nhân viên | Đơn hàng | Chuyển trạng thái đơn |
| PUT | `/admin/orders/:id/paid` | Nhân viên | Đơn hàng | Ghi nhận đã thu tiền |
| GET | `/admin/customers` | Nhân viên | Khách hàng | Danh sách khách |
| GET | `/admin/customers/:id` | Nhân viên | Khách hàng | Chi tiết: đơn hàng, lịch sử điểm |
| PUT | `/admin/customers/:id` | **Admin** | Khách hàng | Khóa / mở khóa, cộng–trừ điểm |
| GET / POST | `/admin/vouchers` | **Admin** | Voucher | Danh sách / tạo voucher |
| PUT / DELETE | `/admin/vouchers/:id` | **Admin** | Voucher | Sửa, bật–tắt / xóa voucher |
| GET / POST | `/admin/staff` | **Admin** | Tài khoản quản trị | Danh sách / tạo nhân viên, admin |
| PUT / DELETE | `/admin/staff/:id` | **Admin** | Tài khoản quản trị | Sửa vai trò, khóa, đặt lại mật khẩu / xóa |

Ngoài ra: `GET /api/health` (kiểm tra server còn sống) và `POST /api/webhooks/sepay` (SePay gọi vào, mục 8) – frontend không dùng.

## 7. Cấu hình `.env`

| Biến | Ý nghĩa | Mặc định |
|---|---|---|
| `PORT` | Cổng chạy web | `3000` |
| `SESSION_SECRET` | Khóa ký phiên đăng nhập (để trống = tự tạo) | tự tạo |
| `SESSION_DAYS` | Số ngày giữ đăng nhập | `7` |
| `COOKIE_SECURE` | `1` khi chạy HTTPS | `0` |
| `BANK_ID`, `BANK_ACCOUNT`, `BANK_ACCOUNT_NAME` | Ngân hàng nhận tiền QR (ảnh QR từ img.vietqr.io) | xem `.env` |
| `SEPAY_API_KEY` | Bật webhook SePay (để trống = tắt) | trống |
| `POINT_EARN_VND` / `POINT_VALUE_VND` / `POINT_MAX_PERCENT` | 10.000₫ = 1 điểm · 1 điểm = 100₫ · tối đa 50% đơn | `10000` / `100` / `50` |
| `LOW_STOCK` | Ngưỡng cảnh báo sắp hết hàng | `3` |

> ⚠️ `.env` hiện giữ **tài khoản ngân hàng cũ trong code của bạn**. Đổi `BANK_*` thành tài khoản của bạn trước khi dùng thật.

## 8. Thanh toán QR tự xác nhận (SePay) – tùy chọn

Mã QR chỉ chứa thông tin chuyển khoản, ngân hàng **không** tự báo cho web. Muốn web tự hiện "Đã thanh toán": dùng SePay để canh tài khoản và gọi về web.

1. Tạo tài khoản my.sepay.vn, liên kết tài khoản ngân hàng.
2. SePay → *Cấu hình chung → Cấu trúc mã thanh toán*: tiền tố `CC` (mã đơn dạng `CC1046`).
3. Trong `.env` đặt `SEPAY_API_KEY=` một chuỗi bí mật dài, khởi động lại. Terminal sẽ ghi `Webhook SePay: ✔ ĐÃ BẬT`.
4. SePay → *WebHooks → Thêm*: sự kiện *Có tiền vào*, URL `https://<địa-chỉ-công-khai>/api/webhooks/sepay`, chứng thực **API Key** = đúng chuỗi ở bước 3.
5. Chạy trên máy cá nhân thì cần địa chỉ công khai tạm: `ngrok http 3000` rồi dùng địa chỉ ngrok làm URL ở bước 4.

Web chỉ tự xác nhận khi **đủ tiền** và nội dung có mã đơn; thiếu / thừa tiền hoặc đơn đã hủy chỉ được ghi vào lịch sử đơn để nhân viên xử lý; cùng một giao dịch gọi lại nhiều lần chỉ tính một lần. Không dùng SePay: nhân viên bấm **"Đã nhận tiền"** trong chi tiết đơn.

## 9. Bảo mật đã áp dụng

- Mật khẩu băm scrypt + salt; token đăng nhập ký HMAC, cookie `HttpOnly` + `SameSite=Lax`.
- Đổi mật khẩu / khóa tài khoản / đổi vai trò → các phiên đăng nhập cũ mất hiệu lực.
- Giới hạn thử đăng nhập, đổi mật khẩu, đăng ký (chống dò mật khẩu).
- Chống CSRF: yêu cầu thay đổi dữ liệu bắt buộc là JSON và không chấp nhận request từ site khác.
- Kiểm tra dữ liệu ở server; giá, tồn kho, voucher, điểm luôn được **tính lại ở server**, không tin số liệu từ trình duyệt.
- Upload ảnh: chỉ nhận ảnh thật (kiểm tra định dạng + dung lượng), đặt tên ngẫu nhiên; file tĩnh chống truy cập ra ngoài thư mục web.

## 10. Gặp lỗi?

| Hiện tượng | Cách xử lý |
|---|---|
| Trang trắng / "Không thể khởi động website" | Máy chưa có Internet nên không tải được Vue/Bootstrap từ CDN. Kiểm tra mạng rồi nhấn Ctrl+F5 |
| `Cổng 3000 đang được chương trình khác dùng` | Server cũ chưa tắt: nhấn Ctrl+C ở cửa sổ đó, hoặc đổi `PORT` trong `.env` |
| Muốn xóa hết dữ liệu làm lại | `npm run seed` |
| `data.json` bị lỗi | Server tự khôi phục từ `data.backup.json`; nếu không có thì sửa lại JSON hoặc xóa file để tạo mới |
| Quên mật khẩu admin | Dừng server, xóa `database/data.json` (mất dữ liệu) hoặc chạy `npm run seed` |
