const db = require('../config/db')
const { bad } = require('../utils/errors')
const { int, safeUser } = require('../utils/helpers')
const svc = require('../services/order.service')

const customer = ctx => db.data.users.find(u => u.id === +ctx.params.id && u.role === 'user') || bad('Khách hàng không tồn tại', 404)
const summary = u => {
  const os = db.data.orders.filter(o => o.userId === u.id)
  return { ...safeUser(u), locked: u.locked, createdAt: u.createdAt, orders: os.length, spent: os.filter(o => o.status === 'completed').reduce((t, o) => t + o.total, 0) }
}

exports.list = () => db.data.users.filter(u => u.role === 'user').map(summary)
exports.detail = ctx => {
  const u = customer(ctx)
  return { customer: summary(u), orders: db.data.orders.filter(o => o.userId === u.id).sort((a, b) => b.id - a.id), pointsLog: [...u.pointsLog].reverse().slice(0, 50) }
}
exports.update = ctx => {
  const u = customer(ctx), b = ctx.body
  if (b.locked !== undefined) { u.locked = !!b.locked; if (u.locked) u.tokenVersion++ }
  if (b.pointsDelta) {
    const n = int(b.pointsDelta)
    if (!n || Math.abs(n) > 100000) bad('Số điểm không hợp lệ')
    svc.addPoints(u, n, String(b.reason || 'Admin điều chỉnh').slice(0, 80))
  }
  db.save()
  return summary(u)
}
