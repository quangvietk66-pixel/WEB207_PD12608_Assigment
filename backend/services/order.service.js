// Nghiệp vụ đơn hàng, voucher, điểm thưởng, tồn kho. Controller chỉ gọi các hàm ở đây.
const cfg = require('../config')
const db = require('../config/db')
const { bad } = require('../utils/errors')
const { now, money, int } = require('../utils/helpers')

const findVariant = sku => {
  for (const p of db.data.products) { const v = p.variants.find(v => v.sku === sku); if (v) return { p, v } }
}

// ---- Điểm thưởng ----
function addPoints(user, delta, reason, orderCode = null) {
  if (!user || !delta) return
  const before = user.points
  user.points = Math.max(0, user.points + delta)
  user.pointsLog.push({ at: now(), delta: user.points - before, reason, order: orderCode })
  if (user.pointsLog.length > 200) user.pointsLog.splice(0, user.pointsLog.length - 200)
}
const earnedPoints = total => Math.floor(total / cfg.POINTS.earnPerVnd)
// Số điểm tối đa được dùng cho phần tiền còn lại sau voucher
function maxPointsFor(user, base) {
  const byRule = Math.floor((base * cfg.POINTS.maxPercent) / 100 / cfg.POINTS.valueVnd)
  return Math.max(0, Math.min(user.points, byRule))
}

// ---- Voucher ----
function checkVoucher(code, subtotal, user) {
  const v = db.data.vouchers.find(x => x.code === String(code || '').trim().toUpperCase())
  if (!v || !v.active) bad('Mã giảm giá không hợp lệ')
  if (v.expires && new Date(v.expires + 'T23:59:59') < new Date()) bad('Mã đã hết hạn')
  if (v.usage_limit && v.used >= v.usage_limit) bad('Mã đã hết lượt dùng')
  if (subtotal < v.min_order) bad(`Đơn tối thiểu ${money(v.min_order)}`)
  if (user.points < v.min_points) bad(`Cần tối thiểu ${v.min_points} điểm thưởng`)
  let d = v.type === 'percent' ? Math.floor((subtotal * v.value) / 100) : v.value
  if (v.max_discount) d = Math.min(d, v.max_discount)
  return { voucher: v, discount: Math.min(d, subtotal) }
}

// ---- Tạo đơn ----
function createOrder(user, b) {
  const d = db.data
  if (!Array.isArray(b.items) || !b.items.length) bad('Giỏ hàng trống')
  if (b.items.length > 50) bad('Giỏ hàng quá nhiều sản phẩm')

  // Gộp các dòng trùng SKU, kiểm tra tồn kho
  const lines = new Map()
  for (const it of b.items) lines.set(it.sku, (lines.get(it.sku) || 0) + Math.min(99, Math.max(1, int(it.qty, 1))))
  const items = [...lines].map(([sku, qty]) => {
    const f = findVariant(sku)
    if (!f || !f.p.active) bad('Có sản phẩm không còn bán, vui lòng kiểm tra lại giỏ hàng')
    if (f.v.stock < qty) bad(`"${f.p.name}" (${f.v.size}/${f.v.color}) chỉ còn ${f.v.stock}`)
    return { ...f, qty }
  })

  const ship = d.shipping.find(s => s.code === b.shipping)
  if (!ship) bad('Vui lòng chọn đơn vị vận chuyển')
  const name = String(b.name || '').trim(), address = String(b.address || '').trim()
  if (name.length < 2 || !/^0\d{9}$/.test(b.phone || '') || address.length < 5) bad('Vui lòng nhập đúng họ tên, SĐT (10 số) và địa chỉ')
  if (!['cod', 'qr'].includes(b.payment)) bad('Vui lòng chọn phương thức thanh toán')

  const subtotal = items.reduce((t, i) => t + i.p.price * i.qty, 0)
  let discount = 0, voucher = null
  if (b.voucher) { const r = checkVoucher(b.voucher, subtotal, user); discount = r.discount; voucher = r.voucher }

  // Dùng điểm thưởng
  const pointsUsed = Math.max(0, int(b.pointsUsed))
  if (pointsUsed > user.points) bad('Bạn không đủ điểm thưởng')
  const maxPts = maxPointsFor(user, subtotal - discount)
  if (pointsUsed > maxPts) bad(`Đơn này dùng tối đa ${maxPts} điểm`)
  const pointsDiscount = pointsUsed * cfg.POINTS.valueVnd

  // Mọi kiểm tra đã đạt -> mới trừ kho / voucher / điểm
  items.forEach(i => (i.v.stock -= i.qty))
  if (voucher) voucher.used++
  const id = ++d.seq, at = now()
  const order = {
    id, code: 'CC' + id, userId: user.id, name, phone: b.phone, address, note: String(b.note || '').slice(0, 300),
    items: items.map(i => ({ productId: i.p.id, sku: i.v.sku, name: i.p.name, size: i.v.size, color: i.v.color, price: i.p.price, qty: i.qty, image: i.p.image })),
    subtotal, discount, pointsUsed, pointsDiscount, shippingFee: ship.fee,
    total: subtotal - discount - pointsDiscount + ship.fee,
    voucher: voucher ? voucher.code : null, shipping: ship.code, payment: b.payment, paid: false, status: 'pending',
    events: [{ status: 'pending', at, note: 'Đặt hàng thành công', by: user.name }], createdAt: at
  }
  if (pointsUsed) addPoints(user, -pointsUsed, 'Dùng điểm cho đơn', order.code)
  d.orders.push(order)
  db.save()
  return order
}

// ---- Đổi trạng thái đơn ----
function changeStatus(order, st, note = '', actor = null) {
  if (!(cfg.NEXT_STATUS[order.status] || []).includes(st)) bad('Không thể chuyển sang trạng thái này')
  const customer = db.data.users.find(u => u.id === order.userId)
  const wasCompleted = order.status === 'completed'

  if (st === 'cancelled' || st === 'returned') {
    order.items.forEach(i => { const f = findVariant(i.sku); if (f) f.v.stock += i.qty }) // trả hàng về kho
    if (st === 'cancelled' && order.voucher) {
      const vc = db.data.vouchers.find(v => v.code === order.voucher)
      if (vc) vc.used = Math.max(0, vc.used - 1)
    }
    if (order.pointsUsed) addPoints(customer, order.pointsUsed, st === 'cancelled' ? 'Hoàn điểm do hủy đơn' : 'Hoàn điểm do đổi trả', order.code)
  }
  if (st === 'completed') {
    addPoints(customer, earnedPoints(order.total), 'Đơn hoàn thành', order.code)
    if (order.payment === 'cod') order.paid = true
    order.items.forEach(i => { const f = findVariant(i.sku); if (f) f.p.sold_count += i.qty })
  }
  if (st === 'returned' && wasCompleted) {
    addPoints(customer, -earnedPoints(order.total), 'Trừ điểm do đổi trả', order.code)
    order.items.forEach(i => { const f = findVariant(i.sku); if (f) f.p.sold_count = Math.max(0, f.p.sold_count - i.qty) })
  }
  order.status = st
  order.events.push({ status: st, at: now(), note, by: actor ? actor.name : null })
}

function markPaid(order, note = 'Đã nhận tiền', actor = null) {
  order.paid = true
  order.events.push({ status: order.status, at: now(), note, by: actor ? actor.name : null })
}

module.exports = { findVariant, addPoints, earnedPoints, maxPointsFor, checkVoucher, createOrder, changeStatus, markPaid }
