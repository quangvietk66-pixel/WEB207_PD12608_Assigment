// Webhook SePay: tự đánh dấu "đã thanh toán" khi tiền vào tài khoản. Chỉ bật khi có SEPAY_API_KEY trong .env
const cfg = require('../config')
const db = require('../config/db')
const { bad } = require('../utils/errors')
const { sameSecret } = require('../utils/security')
const { money } = require('../utils/helpers')
const svc = require('../services/order.service')

// Tìm mã đơn "CC1046" trong nội dung chuyển khoản (không nhầm khi có số dính liền phía sau)
function findCode(...fields) {
  for (const f of fields) {
    const m = String(f || '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').match(/(?:^|\s)(CC\d{4,7})(?=\s|[A-Z]|$)/)
    if (m) return m[1]
  }
  return null
}

exports.sepay = ctx => {
  if (!cfg.SEPAY_API_KEY) bad('Webhook chưa được bật (thiếu SEPAY_API_KEY trong .env)', 503)
  const got = String(ctx.req.headers.authorization || '').replace(/^(Bearer\s+)?Apikey\s+/i, '').trim()
  if (!got || !sameSecret(got, cfg.SEPAY_API_KEY)) bad('Sai API Key', 401)

  const tx = ctx.body, amount = Math.round(+tx.transferAmount)
  if (String(tx.transferType).toLowerCase() !== 'in' || !(amount > 0)) return { success: true, result: 'ignored' }

  const pid = tx.id != null ? 'sepay-' + tx.id : `${tx.referenceCode || 'noref'}-${amount}`
  if (db.data.bankTx.some(t => t.id === pid)) return { success: true, result: 'duplicate' } // gọi lại cùng giao dịch -> không tính 2 lần

  const code = findCode(tx.code, tx.content, tx.description)
  const order = code && db.data.orders.find(o => o.code === code)
  let result
  if (!order) result = 'no_order'
  else if (order.payment !== 'qr') result = 'not_qr'
  else if (['cancelled', 'returned'].includes(order.status)) result = 'order_closed'
  else if (order.paid) result = 'already_paid'
  else if (amount < order.total) result = 'underpaid'
  else result = 'paid'

  const ref = tx.referenceCode || tx.id || ''
  db.data.bankTx.push({ id: pid, ref, amount, content: String(tx.content || '').slice(0, 300), order: order ? order.code : null, result, at: new Date().toISOString() })
  if (db.data.bankTx.length > 500) db.data.bankTx.splice(0, db.data.bankTx.length - 500)

  if (result === 'paid') svc.markPaid(order, `Đã nhận ${money(amount)} qua chuyển khoản (tự động, mã GD ${ref})`)
  else if (order && result !== 'not_qr') {
    const notes = { underpaid: `Nhận ${money(amount)} nhưng đơn cần ${money(order.total)} – chưa đủ (mã GD ${ref})`, already_paid: `Nhận thêm ${money(amount)} dù đơn đã thanh toán – cần kiểm tra/hoàn tiền (mã GD ${ref})`, order_closed: `Nhận ${money(amount)} cho đơn đã hủy/đổi trả – cần hoàn tiền (mã GD ${ref})` }
    order.events.push({ status: order.status, at: new Date().toISOString(), note: notes[result], by: 'SePay' })
  }
  db.save()
  console.log(`[webhook] sepay ${pid} -> ${result}${order ? ' (' + order.code + ')' : ''}`)
  return { success: true, result }
}
