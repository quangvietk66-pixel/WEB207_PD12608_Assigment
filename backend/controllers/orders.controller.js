const db = require('../config/db')
const { bad } = require('../utils/errors')
const svc = require('../services/order.service')

const mine = (ctx) => db.data.orders.find(o => o.id === +ctx.params.id && o.userId === ctx.user.id) || bad('Không tìm thấy đơn hàng', 404)
const any = ctx => db.data.orders.find(o => o.id === +ctx.params.id) || bad('Đơn hàng không tồn tại', 404)

// ---- Khách hàng ----
exports.create = ctx => svc.createOrder(ctx.user, ctx.body)
exports.list = ctx => db.data.orders.filter(o => o.userId === ctx.user.id).sort((a, b) => b.id - a.id)
exports.detail = ctx => mine(ctx)
exports.cancel = ctx => {
  const o = mine(ctx)
  if (o.status !== 'pending') bad('Chỉ hủy được đơn đang chờ xác nhận')
  svc.changeStatus(o, 'cancelled', 'Khách hủy đơn', ctx.user)
  db.save()
  return o
}

// ---- Admin / nhân viên ----
exports.adminList = () => [...db.data.orders].sort((a, b) => b.id - a.id)
exports.adminStatus = ctx => {
  const o = any(ctx)
  svc.changeStatus(o, ctx.body.status, String(ctx.body.note || '').slice(0, 200), ctx.user)
  db.save()
  return o
}
exports.adminPaid = ctx => {
  const o = any(ctx)
  if (o.paid) bad('Đơn này đã được ghi nhận thanh toán')
  if (['cancelled', 'returned'].includes(o.status)) bad('Đơn đã hủy/đổi trả, không thể ghi nhận thanh toán')
  svc.markPaid(o, 'Đã nhận tiền', ctx.user)
  db.save()
  return o
}
