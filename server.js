// CosplayVerse – server không cần thư viện ngoài: `node server.js`
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto')
const DBF = path.join(__dirname, 'data.json'), PUB = path.join(__dirname, 'public'), PORT = process.env.PORT || 3000
const BANK = { id: process.env.BANK_ID || 'MB', acc: process.env.BANK_ACCOUNT || '32326969020207', name: process.env.BANK_ACCOUNT_NAME || 'HO THANH SON' }
const NEXT = { pending: ['confirmed', 'cancelled'], confirmed: ['packing', 'cancelled'], packing: ['shipping', 'cancelled'], shipping: ['completed', 'returned'], completed: ['returned'], cancelled: [], returned: [] }
const hash = (pw, salt = crypto.randomBytes(8).toString('hex')) => salt + ':' + crypto.scryptSync(pw, salt, 32).toString('hex')
const verify = (pw, h) => hash(pw, h.split(':')[0]) === h
const daysAgo = n => new Date(Date.now() - n * 864e5).toISOString()
const bad = (m, c = 400) => { throw { c, m } }

function seed() {
  const R = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed.json'), 'utf8')); let s = 11; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280
  const products = R.products.map(p => ({ ...p, active: true, variants: R.variants.filter(v => v.product_id === p.id).map(({ product_id, ...v }) => v) }))
  const U = [['admin', 'Quản trị viên', 'Admin@123', 'admin'], ['nhanvien', 'Nhân viên bán hàng', 'Staff@123', 'staff'], ['khachhang', 'Khách hàng demo', 'Khach@123', 'user'], ['linh', 'Võ Khánh Linh', 'Khach@123', 'user'], ['khang', 'Trần Minh Khang', 'Khach@123', 'user'], ['ngoc', 'Lê Bảo Ngọc', 'Khach@123', 'user']]
  const users = U.map((u, i) => ({ id: i + 1, username: u[0], name: u[1], email: u[0] + '@mail.com', phone: '09' + String(10000000 + Math.floor(r() * 89999999)), address: 'Hải Châu, Đà Nẵng', pass: hash(u[2]), role: u[3], points: 0, locked: false, createdAt: daysAgo(40) }))
  const db = { users, categories: R.categories.map(c => ({ ...c, size_chart: JSON.parse(c.size_chart) })), products, vouchers: [
    { id: 1, code: 'WELCOME10', description: 'Giảm 10% cho đơn từ 300.000₫', type: 'percent', value: 10, min_order: 300000, max_discount: 100000, usage_limit: null, min_points: 0, expires: '2027-12-31', active: true, used: 0 },
    { id: 2, code: 'FREESHIP30', description: 'Giảm 30.000₫ cho đơn từ 200.000₫', type: 'fixed', value: 30000, min_order: 200000, max_discount: null, usage_limit: 500, min_points: 0, expires: '2027-12-31', active: true, used: 0 },
    { id: 3, code: 'VIP15', description: 'Ưu đãi 15% cho khách VIP (từ 300 điểm)', type: 'percent', value: 15, min_order: 500000, max_discount: 200000, usage_limit: null, min_points: 300, expires: '2027-12-31', active: true, used: 0 }],
    shipping: [{ code: 'ghn', name: 'Giao Hàng Nhanh', fee: 30000, eta: '2–3 ngày' }, { code: 'ghtk', name: 'Giao Hàng Tiết Kiệm', fee: 22000, eta: '3–5 ngày' }, { code: 'viettel', name: 'Viettel Post', fee: 25000, eta: '3–4 ngày' }, { code: 'express', name: 'Hỏa tốc nội thành', fee: 50000, eta: 'Trong 24 giờ' }], orders: [], seq: 1000 }
  for (let i = 0; i < 45; i++) { // đơn mẫu cho thống kê
    const u = users[2 + Math.floor(r() * 4)], p = products[Math.floor(r() * products.length)], v = p.variants[0], qty = 1 + Math.floor(r() * 2), age = Math.floor(r() * 30), st = age < 2 ? 'pending' : r() > 0.08 ? 'completed' : 'cancelled', subtotal = p.price * qty
    const o = { id: ++db.seq, code: 'CC' + db.seq, userId: u.id, name: u.name, phone: u.phone, address: u.address, items: [{ productId: p.id, sku: v.sku, name: p.name, size: v.size, color: v.color, price: p.price, qty, image: p.image }], subtotal, discount: 0, shippingFee: 30000, total: subtotal + 30000, voucher: null, shipping: 'ghn', payment: r() > 0.5 ? 'cod' : 'qr', paid: st === 'completed', status: st, events: [{ status: 'pending', at: daysAgo(age), note: 'Đặt hàng' }, ...(st !== 'pending' ? [{ status: st, at: daysAgo(age), note: '' }] : [])], createdAt: daysAgo(age) }
    db.orders.push(o); if (st === 'completed') u.points += Math.floor(o.total / 1e4)
  }
  return db
}
const db = fs.existsSync(DBF) ? JSON.parse(fs.readFileSync(DBF, 'utf8')) : seed()
const persist = () => fs.writeFileSync(DBF, JSON.stringify(db)); persist()
const sessions = new Map()
const safe = u => u && { id: u.id, username: u.username, name: u.name, email: u.email, phone: u.phone, address: u.address, role: u.role, points: u.points }

const routes = []
const R = (m, p, h, auth) => routes.push({ m, re: new RegExp('^' + p.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), h, auth })
const findVariant = sku => { for (const p of db.products) { const v = p.variants.find(v => v.sku === sku); if (v) return { p, v } } }
function checkVoucher(code, subtotal, u) {
  const v = db.vouchers.find(x => x.code === String(code).trim().toUpperCase())
  if (!v || !v.active) bad('Mã giảm giá không hợp lệ'); if (v.expires && new Date(v.expires) < new Date()) bad('Mã đã hết hạn')
  if (v.usage_limit && v.used >= v.usage_limit) bad('Mã đã hết lượt dùng'); if (subtotal < v.min_order) bad(`Đơn tối thiểu ${v.min_order.toLocaleString('vi-VN')}₫`)
  if (u.points < v.min_points) bad(`Cần tối thiểu ${v.min_points} điểm VIP`)
  let d = v.type === 'percent' ? Math.floor(subtotal * v.value / 100) : v.value; if (v.max_discount) d = Math.min(d, v.max_discount)
  return { v, discount: Math.min(d, subtotal) }
}
function setStatus(o, st, note = '') {
  if (!NEXT[o.status].includes(st)) bad('Không thể chuyển trạng thái này')
  const u = db.users.find(x => x.id === o.userId)
  if (['cancelled', 'returned'].includes(st)) { o.items.forEach(i => { const f = findVariant(i.sku); if (f) f.v.stock += i.qty }); const vc = o.voucher && db.vouchers.find(v => v.code === o.voucher); if (vc && st === 'cancelled') vc.used = Math.max(0, vc.used - 1) }
  if (st === 'completed') { u.points += Math.floor(o.total / 1e4); if (o.payment === 'cod') o.paid = true }
  if (st === 'returned' && o.status === 'completed') u.points = Math.max(0, u.points - Math.floor(o.total / 1e4))
  o.status = st; o.events.push({ status: st, at: new Date().toISOString(), note })
}
const publicProducts = () => db.products.filter(p => p.active)

// ---- Auth
R('POST', '/api/auth/register', ({ b, res }) => {
  if (!/^[a-z0-9_]{3,20}$/i.test(b.username || '')) bad('Tên đăng nhập 3–20 ký tự (chữ, số, _)'); if ((b.password || '').length < 6) bad('Mật khẩu tối thiểu 6 ký tự')
  if (!b.name?.trim()) bad('Nhập họ tên'); if (db.users.some(u => u.username.toLowerCase() === b.username.toLowerCase())) bad('Tên đăng nhập đã tồn tại')
  const u = { id: Math.max(...db.users.map(x => x.id)) + 1, username: b.username, name: b.name.trim(), email: b.email || '', phone: b.phone || '', address: '', pass: hash(b.password), role: 'user', points: 0, locked: false, createdAt: new Date().toISOString() }
  db.users.push(u); persist(); return login(res, u)
})
function login(res, u) { const sid = crypto.randomBytes(24).toString('hex'); sessions.set(sid, u.id); res.setHeader('Set-Cookie', `sid=${sid}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800`); return safe(u) }
R('POST', '/api/auth/login', ({ b, res }) => {
  const u = db.users.find(x => x.username.toLowerCase() === String(b.username || '').toLowerCase())
  if (!u || !verify(b.password || '', u.pass)) bad('Sai tên đăng nhập hoặc mật khẩu', 401); if (u.locked) bad('Tài khoản đã bị khóa', 403); return login(res, u)
})
R('POST', '/api/auth/logout', ({ res, sid }) => { sessions.delete(sid); res.setHeader('Set-Cookie', 'sid=; Path=/; Max-Age=0'); return { ok: true } })
R('GET', '/api/auth/me', ({ u }) => safe(u) || null)
R('PUT', '/api/auth/profile', ({ u, b }) => { Object.assign(u, { name: b.name?.trim() || u.name, email: b.email ?? u.email, phone: b.phone ?? u.phone, address: b.address ?? u.address }); persist(); return safe(u) }, 'user')
R('PUT', '/api/auth/password', ({ u, b }) => { if (!verify(b.old || '', u.pass)) bad('Mật khẩu cũ không đúng'); if ((b.new || '').length < 6) bad('Mật khẩu mới tối thiểu 6 ký tự'); u.pass = hash(b.new); persist(); return { ok: true } }, 'user')

// ---- Shop
R('GET', '/api/catalog', () => ({ categories: db.categories, products: publicProducts(), shipping: db.shipping, bank: BANK }))
R('POST', '/api/vouchers/check', ({ u, b }) => { const r = checkVoucher(b.code || '', +b.subtotal || 0, u); return { code: r.v.code, discount: r.discount, description: r.v.description } }, 'user')
R('POST', '/api/orders', ({ u, b }) => {
  const lines = new Map(); for (const it of b.items || []) lines.set(it.sku, (lines.get(it.sku) || 0) + Math.max(1, +it.qty | 0))
  const items = [...lines].map(([sku, qty]) => { const f = findVariant(sku); if (!f || !f.p.active) bad('Sản phẩm không còn bán'); if (f.v.stock < qty) bad(`"${f.p.name}" (${f.v.size}/${f.v.color}) chỉ còn ${f.v.stock}`); return { ...f, qty } })
  if (!items.length) bad('Giỏ hàng trống'); const sh = db.shipping.find(s => s.code === b.shipping); if (!sh) bad('Chọn đơn vị vận chuyển')
  if (!b.name?.trim() || !/^0\d{9}$/.test(b.phone || '') || !b.address?.trim()) bad('Vui lòng nhập đúng họ tên, SĐT (10 số) và địa chỉ')
  if (!['cod', 'qr'].includes(b.payment)) bad('Chọn phương thức thanh toán')
  const subtotal = items.reduce((t, i) => t + i.p.price * i.qty, 0); let discount = 0, vc = null
  if (b.voucher) { const r = checkVoucher(b.voucher, subtotal, u); discount = r.discount; vc = r.v }
  items.forEach(i => (i.v.stock -= i.qty)); if (vc) vc.used++
  const id = ++db.seq, now = new Date().toISOString()
  const o = { id, code: 'CC' + id, userId: u.id, name: b.name.trim(), phone: b.phone, address: b.address.trim(), note: b.note || '', items: items.map(i => ({ productId: i.p.id, sku: i.v.sku, name: i.p.name, size: i.v.size, color: i.v.color, price: i.p.price, qty: i.qty, image: i.p.image })), subtotal, discount, shippingFee: sh.fee, total: subtotal - discount + sh.fee, voucher: vc?.code || null, shipping: sh.code, payment: b.payment, paid: false, status: 'pending', events: [{ status: 'pending', at: now, note: 'Đặt hàng thành công' }], createdAt: now }
  db.orders.push(o); persist(); return o
}, 'user')
R('GET', '/api/my/orders', ({ u }) => db.orders.filter(o => o.userId === u.id).sort((a, b) => b.id - a.id), 'user')
R('GET', '/api/my/orders/:id', ({ u, p }) => db.orders.find(o => o.id == p.id && o.userId === u.id) || bad('Không tìm thấy đơn', 404), 'user')
R('POST', '/api/my/orders/:id/cancel', ({ u, p }) => { const o = db.orders.find(o => o.id == p.id && o.userId === u.id) || bad('Không tìm thấy đơn', 404); if (o.status !== 'pending') bad('Chỉ hủy được đơn đang chờ xác nhận'); setStatus(o, 'cancelled', 'Khách hủy đơn'); persist(); return o }, 'user')

// ---- Admin / nhân viên
R('GET', '/api/admin/products', () => db.products, 'staff')
const prodFrom = (b, old = {}) => {
  if (!b.name?.trim() || !(+b.price > 0) || !b.category_id) bad('Cần tên, giá > 0 và danh mục'); const id = old.id || Math.max(0, ...db.products.map(p => p.id)) + 1
  const vs = (b.variants || []).filter(v => v.size && v.color).map((v, i) => ({ sku: v.sku || `CC-${id}-${v.size}-${i + 1}-${Date.now() % 1e4}`, size: v.size, color: v.color, color_hex: v.color_hex || '#b9a5ec', stock: Math.max(0, +v.stock | 0) }))
  if (!vs.length) bad('Cần ít nhất 1 biến thể (size + màu)'); return { sold_count: 0, badge: '', old_price: null, image: '/images/product-01.svg', ...old, id, category_id: +b.category_id, name: b.name.trim(), description: b.description || '', material: b.material || '', price: +b.price, old_price: +b.old_price || null, badge: b.badge || '', image: b.image || old.image || '/images/product-01.svg', active: b.active !== false, variants: vs }
}
R('POST', '/api/admin/products', ({ b }) => { const p = prodFrom(b); db.products.unshift(p); persist(); return p }, 'staff')
R('PUT', '/api/admin/products/:id', ({ b, p }) => { const i = db.products.findIndex(x => x.id == p.id); if (i < 0) bad('Không tồn tại', 404); db.products[i] = prodFrom(b, db.products[i]); persist(); return db.products[i] }, 'staff')
R('DELETE', '/api/admin/products/:id', ({ p }) => { db.products = db.products.filter(x => x.id != p.id); persist(); return { ok: true } }, 'admin')
R('GET', '/api/admin/orders', () => [...db.orders].sort((a, b) => b.id - a.id), 'staff')
R('PUT', '/api/admin/orders/:id/status', ({ p, b }) => { const o = db.orders.find(o => o.id == p.id) || bad('Không tồn tại', 404); setStatus(o, b.status, b.note || ''); persist(); return o }, 'staff')
R('PUT', '/api/admin/orders/:id/paid', ({ p }) => { const o = db.orders.find(o => o.id == p.id) || bad('Không tồn tại', 404); o.paid = true; o.events.push({ status: o.status, at: new Date().toISOString(), note: 'Đã nhận tiền' }); persist(); return o }, 'staff')
R('GET', '/api/admin/customers', () => db.users.filter(u => u.role === 'user').map(u => { const os = db.orders.filter(o => o.userId === u.id); return { ...safe(u), locked: u.locked, createdAt: u.createdAt, orders: os.length, spent: os.filter(o => o.status === 'completed').reduce((t, o) => t + o.total, 0) } }), 'staff')
R('PUT', '/api/admin/customers/:id', ({ p, b }) => { const u = db.users.find(x => x.id == p.id && x.role === 'user') || bad('Không tồn tại', 404); if (b.locked !== undefined) u.locked = !!b.locked; if (b.pointsDelta) u.points = Math.max(0, u.points + (+b.pointsDelta | 0)); persist(); return safe(u) }, 'admin')
R('GET', '/api/admin/vouchers', () => db.vouchers, 'admin')
R('POST', '/api/admin/vouchers', ({ b }) => { if (!/^[A-Z0-9]{3,20}$/.test(b.code || '')) bad('Mã gồm chữ HOA/số, 3–20 ký tự'); if (db.vouchers.some(v => v.code === b.code)) bad('Mã đã tồn tại'); if (!(+b.value > 0)) bad('Giá trị phải > 0'); const v = { id: Math.max(0, ...db.vouchers.map(x => x.id)) + 1, code: b.code, description: b.description || '', type: b.type === 'fixed' ? 'fixed' : 'percent', value: +b.value, min_order: +b.min_order || 0, max_discount: +b.max_discount || null, usage_limit: +b.usage_limit || null, min_points: +b.min_points || 0, expires: b.expires || null, active: true, used: 0 }; db.vouchers.push(v); persist(); return v }, 'admin')
R('PUT', '/api/admin/vouchers/:id', ({ p, b }) => { const v = db.vouchers.find(x => x.id == p.id) || bad('Không tồn tại', 404); v.active = !!b.active; persist(); return v }, 'admin')
R('DELETE', '/api/admin/vouchers/:id', ({ p }) => { db.vouchers = db.vouchers.filter(x => x.id != p.id); persist(); return { ok: true } }, 'admin')
R('GET', '/api/admin/stats', ({ q }) => {
  const from = q.get('from') || daysAgo(30).slice(0, 10), to = q.get('to') || daysAgo(0).slice(0, 10), g = q.get('group') || 'day'
  const key = d => { const dt = new Date(d); if (g === 'month') return d.slice(0, 7); if (g === 'quarter') return dt.getFullYear() + '-Q' + (Math.floor(dt.getMonth() / 3) + 1); if (g === 'week') { const m = new Date(dt); m.setDate(dt.getDate() - ((dt.getDay() + 6) % 7)); return m.toISOString().slice(0, 10) } return d.slice(0, 10) }
  const os = db.orders.filter(o => !['cancelled', 'returned'].includes(o.status) && o.createdAt.slice(0, 10) >= from && o.createdAt.slice(0, 10) <= to)
  const m = {}; os.forEach(o => { const k = key(o.createdAt); (m[k] ||= { key: k, revenue: 0, orders: 0 }); m[k].revenue += o.total; m[k].orders++ })
  const t = {}; os.forEach(o => o.items.forEach(i => { (t[i.productId] ||= { name: i.name, image: i.image, qty: 0, revenue: 0 }); t[i.productId].qty += i.qty; t[i.productId].revenue += i.price * i.qty }))
  const all = db.orders
  return { series: Object.values(m).sort((a, b) => a.key.localeCompare(b.key)), top: Object.values(t).sort((a, b) => b.qty - a.qty).slice(0, 6), totals: { revenue: os.reduce((s, o) => s + o.total, 0), orders: os.length, pending: all.filter(o => o.status === 'pending').length, customers: db.users.filter(u => u.role === 'user').length, lowStock: db.products.flatMap(p => p.variants).filter(v => v.stock <= 3).length } }
}, 'staff')

const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.vue': 'text/plain; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' }
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x')
  if (!url.pathname.startsWith('/api/')) {
    const f = path.join(PUB, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname))
    if (!f.startsWith(PUB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('Not found') }
    res.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); return fs.createReadStream(f).pipe(res)
  }
  const sid = (req.headers.cookie || '').match(/sid=(\w+)/)?.[1], u = db.users.find(x => x.id === sessions.get(sid)) || null
  let raw = ''; req.on('data', c => (raw += c)); req.on('end', () => {
    const send = (c, d) => { res.writeHead(c, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(d)) }
    try {
      const rt = routes.find(r => r.m === req.method && r.re.test(url.pathname)); if (!rt) return send(404, { message: 'Không tìm thấy API' })
      if (rt.auth && !u) return send(401, { message: 'Vui lòng đăng nhập' })
      if (u?.locked) return send(403, { message: 'Tài khoản đã bị khóa' })
      if (rt.auth === 'staff' && !['admin', 'staff'].includes(u.role)) return send(403, { message: 'Không có quyền truy cập' })
      if (rt.auth === 'admin' && u.role !== 'admin') return send(403, { message: 'Chỉ Admin được thực hiện thao tác này' })
      send(200, rt.h({ u, b: raw ? JSON.parse(raw) : {}, p: url.pathname.match(rt.re).groups || {}, q: url.searchParams, res, sid }))
    } catch (e) { e.c ? send(e.c, { message: e.m }) : (console.error(e), send(400, { message: 'Yêu cầu không hợp lệ' })) }
  })
}).listen(PORT, () => console.log(`Mở http://localhost:${PORT}  (admin/Admin@123 · nhanvien/Staff@123 · khachhang/Khach@123)`))
