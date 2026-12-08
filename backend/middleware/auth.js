const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const cfg = require('../config')
const db = require('../config/db')
const { bad } = require('../utils/errors')
const { makeToken, readToken } = require('../utils/security')

// Khóa ký phiên: lấy từ .env (SESSION_SECRET); nếu để trống thì tự tạo 1 lần và lưu ở database/session.secret
let fileSecret = ''
function secret() {
  if (cfg.SESSION_SECRET) return cfg.SESSION_SECRET
  if (fileSecret) return fileSecret
  const f = path.join(path.dirname(cfg.DB_FILE), 'session.secret')
  try { fileSecret = fs.readFileSync(f, 'utf8').trim() } catch {}
  if (!fileSecret) {
    fileSecret = crypto.randomBytes(32).toString('hex')
    try { fs.writeFileSync(f, fileSecret, { mode: 0o600 }) } catch {}
  }
  return fileSecret
}
const COOKIE = 'sid'

// Gắn ctx.user nếu cookie đăng nhập hợp lệ
function authenticate(ctx) {
  const m = (ctx.req.headers.cookie || '').match(/(?:^|;\s*)sid=([^;]+)/)
  if (!m) return
  const t = readToken(decodeURIComponent(m[1]), secret())
  if (!t) return
  const u = db.data.users.find(x => x.id === t.uid)
  if (u && !u.locked && (u.tokenVersion || 0) === t.tv) ctx.user = u
}

function setSession(ctx, user) {
  const maxAge = cfg.SESSION_DAYS * 86400
  const flags = `HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${cfg.COOKIE_SECURE ? '; Secure' : ''}`
  ctx.res.setHeader('Set-Cookie', `${COOKIE}=${makeToken(user, secret(), cfg.SESSION_DAYS)}; ${flags}`)
}
const clearSession = ctx => ctx.res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`)

// ---- Middleware phân quyền (đặt trước controller trong routes) ----
const login = ctx => { if (!ctx.user) bad('Vui lòng đăng nhập', 401) }
const staff = ctx => { login(ctx); if (!['admin', 'staff'].includes(ctx.user.role)) bad('Bạn không có quyền truy cập', 403) }
const admin = ctx => { login(ctx); if (ctx.user.role !== 'admin') bad('Chỉ Admin được thực hiện thao tác này', 403) }

module.exports = { authenticate, setSession, clearSession, login, staff, admin }
