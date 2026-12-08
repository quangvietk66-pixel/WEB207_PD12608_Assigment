const db = require('../config/db')
const { bad } = require('../utils/errors')
const { hash, verify } = require('../utils/security')
const { now, nextId, safeUser } = require('../utils/helpers')
const { setSession, clearSession } = require('../middleware/auth')
const limiter = require('../middleware/rateLimit')

const EMAIL = /^\S+@\S+\.\S+$/, PHONE = /^0\d{9}$/

exports.register = ctx => {
  limiter.check(ctx, 'register', 20, 3600e3)
  const b = ctx.body, username = String(b.username || '').trim(), name = String(b.name || '').trim()
  if (!/^[a-z0-9_]{3,20}$/i.test(username)) bad('Tên đăng nhập 3–20 ký tự (chữ, số, _)')
  if (String(b.password || '').length < 6) bad('Mật khẩu tối thiểu 6 ký tự')
  if (name.length < 2) bad('Vui lòng nhập họ tên')
  if (b.email && !EMAIL.test(b.email)) bad('Email không hợp lệ')
  if (b.phone && !PHONE.test(b.phone)) bad('Số điện thoại gồm 10 số, bắt đầu bằng 0')
  if (db.data.users.some(u => u.username.toLowerCase() === username.toLowerCase())) bad('Tên đăng nhập đã tồn tại')
  const u = {
    id: nextId(db.data.users), username, name, email: b.email || '', phone: b.phone || '', address: '',
    pass: hash(b.password), role: 'user', points: 0, locked: false, createdAt: now(), tokenVersion: 0, pointsLog: []
  }
  db.data.users.push(u); db.save()
  setSession(ctx, u)
  return safeUser(u)
}

exports.login = ctx => {
  const username = String(ctx.body.username || '').trim().toLowerCase()
  limiter.check(ctx, 'login', 10, 600e3, username)
  const u = db.data.users.find(x => x.username.toLowerCase() === username)
  if (!u || !verify(ctx.body.password || '', u.pass)) bad('Sai tên đăng nhập hoặc mật khẩu', 401)
  if (u.locked) bad('Tài khoản đã bị khóa, vui lòng liên hệ cửa hàng', 403)
  limiter.reset(ctx, 'login', username)
  setSession(ctx, u)
  return safeUser(u)
}

exports.logout = ctx => { clearSession(ctx); return { ok: true } }
exports.me = ctx => safeUser(ctx.user) || null

exports.profile = ctx => {
  const u = ctx.user, b = ctx.body
  const name = String(b.name ?? u.name).trim()
  if (name.length < 2) bad('Vui lòng nhập họ tên')
  if (b.email && !EMAIL.test(b.email)) bad('Email không hợp lệ')
  if (b.phone && !PHONE.test(b.phone)) bad('Số điện thoại gồm 10 số, bắt đầu bằng 0')
  Object.assign(u, { name, email: b.email ?? u.email, phone: b.phone ?? u.phone, address: String(b.address ?? u.address).trim() })
  db.save()
  return safeUser(u)
}

exports.password = ctx => {
  const u = ctx.user, b = ctx.body
  limiter.check(ctx, 'password', 10, 600e3, u.username)
  if (!verify(b.old || '', u.pass)) bad('Mật khẩu hiện tại không đúng')
  if (String(b.new || '').length < 6) bad('Mật khẩu mới tối thiểu 6 ký tự')
  u.pass = hash(b.new)
  u.tokenVersion++ // đăng xuất các thiết bị khác
  db.save()
  setSession(ctx, u)
  return { ok: true }
}

// Lịch sử điểm thưởng của chính mình
exports.points = ctx => ({ points: ctx.user.points, log: [...ctx.user.pointsLog].reverse().slice(0, 100) })
