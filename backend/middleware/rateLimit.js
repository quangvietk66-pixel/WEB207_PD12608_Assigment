const { bad } = require('../utils/errors')

// Giới hạn số lần thử (chống dò mật khẩu). Lưu trong bộ nhớ.
const hits = new Map()
function check(ctx, name, max, windowMs, extra = '') {
  const key = `${name}|${ctx.ip}|${extra}`, now = Date.now()
  const list = (hits.get(key) || []).filter(t => now - t < windowMs)
  if (list.length >= max) bad('Thử quá nhiều lần, vui lòng đợi vài phút rồi thử lại', 429)
  list.push(now); hits.set(key, list)
}
const reset = (ctx, name, extra = '') => hits.delete(`${name}|${ctx.ip}|${extra}`)
setInterval(() => hits.clear(), 3600e3).unref()

module.exports = { check, reset }
