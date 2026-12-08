// Tạo dữ liệu ban đầu từ database/seed.json.
//   npm run seed      -> XÓA toàn bộ dữ liệu hiện tại và tạo lại dữ liệu mẫu (có sao lưu file cũ)
const fs = require('fs')
const cfg = require('./index')
const { hash } = require('../utils/security')
const { daysAgo } = require('../utils/helpers')

function build() {
  const S = JSON.parse(fs.readFileSync(cfg.SEED_FILE, 'utf8'))
  let s = 11
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280 // số giả ngẫu nhiên cố định -> dữ liệu mẫu luôn giống nhau

  const users = S.users.map((u, i) => ({
    id: i + 1, username: u.username, name: u.name, email: u.email || '', phone: u.phone || '', address: u.address || '',
    pass: hash(u.password), role: u.role, points: 0, locked: false, createdAt: daysAgo(40), tokenVersion: 0, pointsLog: []
  }))
  const db = {
    meta: { version: 3 },
    users,
    categories: S.categories,
    products: S.products,
    vouchers: S.vouchers,
    shipping: S.shipping,
    orders: [],
    bankTx: [],
    seq: 1000
  }

  // Đơn hàng mẫu để biểu đồ thống kê có dữ liệu
  const customers = users.filter(u => u.role === 'user')
  for (let i = 0; i < (S.demoOrders || 0); i++) {
    const u = customers[Math.floor(rnd() * customers.length)]
    const p = db.products[Math.floor(rnd() * db.products.length)], v = p.variants[0]
    const qty = 1 + Math.floor(rnd() * 2), age = Math.floor(rnd() * 30)
    const st = age < 2 ? 'pending' : rnd() > 0.08 ? 'completed' : 'cancelled'
    const subtotal = p.price * qty, fee = 30000, id = ++db.seq
    const order = {
      id, code: 'CC' + id, userId: u.id, name: u.name, phone: u.phone, address: u.address, note: '',
      items: [{ productId: p.id, sku: v.sku, name: p.name, size: v.size, color: v.color, price: p.price, qty, image: p.image }],
      subtotal, discount: 0, pointsUsed: 0, pointsDiscount: 0, shippingFee: fee, total: subtotal + fee, voucher: null,
      shipping: 'ghn', payment: rnd() > 0.5 ? 'cod' : 'qr', paid: st === 'completed', status: st,
      events: [{ status: 'pending', at: daysAgo(age), note: 'Đặt hàng' }, ...(st !== 'pending' ? [{ status: st, at: daysAgo(age), note: '' }] : [])],
      createdAt: daysAgo(age)
    }
    db.orders.push(order)
    if (st === 'completed') {
      const pts = Math.floor(order.total / cfg.POINTS.earnPerVnd)
      u.points += pts
      u.pointsLog.push({ at: order.createdAt, delta: pts, reason: 'Đơn hoàn thành', order: order.code })
    }
  }
  return db
}

module.exports = { build }

if (require.main === module) {
  if (!process.argv.includes('--force')) {
    console.log('Lệnh này XÓA dữ liệu hiện tại (database/data.json) và tạo lại dữ liệu mẫu.\nChạy:  npm run seed')
    process.exit(0)
  }
  if (fs.existsSync(cfg.DB_FILE)) {
    const bak = cfg.DB_FILE.replace(/\.json$/, `.backup-${Date.now()}.json`)
    fs.copyFileSync(cfg.DB_FILE, bak)
    console.log('Đã sao lưu dữ liệu cũ ->', bak)
  }
  const db = require('./db')
  db.data = build()
  db.save()
  console.log('Đã tạo lại database/data.json từ seed.json')
}
