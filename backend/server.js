// CosplayVerse – máy chủ không cần cài thư viện:  npm start   (hoặc: node backend/server.js)
const http = require('http')
const fs = require('fs')
const cfg = require('./config')
const db = require('./config/db')

db.load() // đọc database/data.json (tự tạo từ seed.json nếu chưa có)
fs.mkdirSync(cfg.UPLOAD_DIR, { recursive: true })

const { handleApi } = require('./routes')
const security = require('./middleware/security')
const { serve } = require('./middleware/static')

const server = http.createServer((req, res) => {
  security.headers(res)
  const url = new URL(req.url, 'http://localhost')
  if (url.pathname.startsWith('/api/')) return handleApi(req, res, url)
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end() }
  serve(req, res, url.pathname)
})

server.on('error', e => {
  if (e.code === 'EADDRINUSE') console.error(`\n✘ Cổng ${cfg.PORT} đang được chương trình khác dùng (có thể là server cũ chưa tắt).\n  Tắt server cũ (Ctrl+C) hoặc đổi PORT trong file .env\n`)
  else console.error(e)
  process.exit(1)
})

server.listen(cfg.PORT, () => {
  const d = db.data
  console.log('\n🎭 CosplayVerse đang chạy:  http://localhost:' + cfg.PORT)
  console.log(`   Dữ liệu: database/data.json  (${d.products.length} sản phẩm · ${d.orders.length} đơn · ${d.users.length} tài khoản)`)
  console.log('   Tài khoản demo:  admin/Admin@123 · nhanvien/Staff@123 · khachhang/Khach@123')
  console.log(`   Thanh toán QR:   ${cfg.BANK.id} ${cfg.BANK.acc} ${cfg.BANK.name}`)
  console.log(`   Webhook SePay:   ${cfg.SEPAY_API_KEY ? '✔ ĐÃ BẬT (POST /api/webhooks/sepay)' : 'tắt (đặt SEPAY_API_KEY trong .env để bật)'}\n`)
})

// Tắt server bằng Ctrl+C: ghi dữ liệu lần cuối rồi thoát
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { try { db.save() } catch {} process.exit(0) })
