const db = require('../config/db')
const { bad } = require('../utils/errors')
const { int, nextId } = require('../utils/helpers')

function fields(b) {
  const type = b.type === 'fixed' ? 'fixed' : 'percent', value = int(b.value)
  if (!(value > 0)) bad('Giá trị ưu đãi phải lớn hơn 0')
  if (type === 'percent' && value > 100) bad('Giảm theo % không quá 100')
  if (b.expires && Number.isNaN(Date.parse(b.expires))) bad('Ngày hết hạn không hợp lệ')
  return {
    description: String(b.description || '').slice(0, 150), type, value, min_order: Math.max(0, int(b.min_order)),
    max_discount: int(b.max_discount) > 0 ? int(b.max_discount) : null, usage_limit: int(b.usage_limit) > 0 ? int(b.usage_limit) : null,
    min_points: Math.max(0, int(b.min_points)), expires: b.expires || null
  }
}
const find = ctx => db.data.vouchers.find(v => v.id === +ctx.params.id) || bad('Voucher không tồn tại', 404)

exports.list = () => db.data.vouchers
exports.create = ctx => {
  const code = String(ctx.body.code || '').trim().toUpperCase()
  if (!/^[A-Z0-9]{3,20}$/.test(code)) bad('Mã gồm chữ HOA/số, 3–20 ký tự')
  if (db.data.vouchers.some(v => v.code === code)) bad('Mã voucher đã tồn tại')
  const v = { id: nextId(db.data.vouchers), code, ...fields(ctx.body), active: true, used: 0 }
  db.data.vouchers.push(v); db.save()
  return v
}
// Sửa voucher (đủ trường) hoặc chỉ bật/tắt khi body chỉ có { active }
exports.update = ctx => {
  const v = find(ctx), b = ctx.body
  if (Object.keys(b).length === 1 && 'active' in b) v.active = !!b.active
  else { Object.assign(v, fields(b)); if (b.active !== undefined) v.active = !!b.active }
  db.save()
  return v
}
exports.remove = ctx => { const v = find(ctx); db.data.vouchers = db.data.vouchers.filter(x => x !== v); db.save(); return { ok: true } }
