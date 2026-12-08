const crypto = require('crypto')

// Mật khẩu: scrypt + salt ngẫu nhiên, lưu dạng "salt:hash"
const hash = (pw, salt = crypto.randomBytes(8).toString('hex')) => salt + ':' + crypto.scryptSync(String(pw), salt, 32).toString('hex')
function verify(pw, stored) {
  try {
    const [salt, hex] = String(stored).split(':')
    const a = crypto.scryptSync(String(pw), salt, 32), b = Buffer.from(hex, 'hex')
    return a.length === b.length && crypto.timingSafeEqual(a, b)
  } catch { return false }
}

// Token đăng nhập không trạng thái: uid.version.hạn.chữ-ký (khởi động lại server vẫn còn đăng nhập)
const sig = (data, secret) => crypto.createHmac('sha256', secret).update(data).digest('hex').slice(0, 40)
function makeToken(user, secret, days) {
  const body = `${user.id}.${user.tokenVersion || 0}.${Date.now() + days * 864e5}`
  return body + '.' + sig(body, secret)
}
function readToken(token, secret) {
  const p = String(token || '').split('.')
  if (p.length !== 4) return null
  const expect = sig(p.slice(0, 3).join('.'), secret)
  if (p[3].length !== expect.length || !crypto.timingSafeEqual(Buffer.from(p[3]), Buffer.from(expect))) return null
  if (+p[2] < Date.now()) return null
  return { uid: +p[0], tv: +p[1] }
}
const sameSecret = (a, b) => {
  const x = crypto.createHash('sha256').update(String(a)).digest(), y = crypto.createHash('sha256').update(String(b)).digest()
  return crypto.timingSafeEqual(x, y)
}
module.exports = { hash, verify, makeToken, readToken, sameSecret }
