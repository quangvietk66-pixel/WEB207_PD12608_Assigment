const cfg = require('../config')
const db = require('../config/db')
const orders = require('../services/order.service')

// Dữ liệu dùng chung cho cửa hàng: danh mục, sản phẩm đang bán, vận chuyển, ngân hàng, cấu hình điểm
exports.catalog = () => ({
  categories: db.data.categories,
  products: db.data.products.filter(p => p.active),
  shipping: db.data.shipping,
  bank: cfg.BANK,
  points: cfg.POINTS
})

exports.health = () => ({
  status: 'ok', time: new Date().toISOString(), uptime: Math.round(process.uptime()),
  counts: { users: db.data.users.length, products: db.data.products.length, orders: db.data.orders.length }
})

exports.checkVoucher = ctx => {
  const r = orders.checkVoucher(ctx.body.code, +ctx.body.subtotal || 0, ctx.user)
  return { code: r.voucher.code, discount: r.discount, description: r.voucher.description }
}

// Voucher đang dùng được (để khách chọn nhanh ở trang thanh toán)
exports.availableVouchers = () => db.data.vouchers
  .filter(v => v.active && !(v.expires && new Date(v.expires + 'T23:59:59') < new Date()) && !(v.usage_limit && v.used >= v.usage_limit))
  .map(({ code, description, type, value, min_order, max_discount, min_points, expires }) => ({ code, description, type, value, min_order, max_discount, min_points, expires }))
