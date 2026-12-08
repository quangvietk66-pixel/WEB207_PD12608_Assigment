// Quản lý tài khoản quản trị: Admin tạo / sửa / khóa / xóa nhân viên và admin khác
const db = require('../config/db')
const { bad } = require('../utils/errors')
const { hash } = require('../utils/security')
const { now, nextId } = require('../utils/helpers')
const { setSession } = require('../middleware/auth')

const isStaff = u => ['admin', 'staff'].includes(u.role)
const view = u => ({ id: u.id, username: u.username, name: u.name, email: u.email, phone: u.phone, role: u.role, locked: u.locked, createdAt: u.createdAt })
const find = ctx => db.data.users.find(u => u.id === +ctx.params.id && isStaff(u)) || bad('Tài khoản không tồn tại', 404)
const activeAdmins = () => db.data.users.filter(u => u.role === 'admin' && !u.locked)

exports.list = () => db.data.users.filter(isStaff).map(view)

exports.create = ctx => {
  const b = ctx.body, username = String(b.username || '').trim(), name = String(b.name || '').trim()
  if (!/^[a-z0-9_]{3,20}$/i.test(username)) bad('Tên đăng nhập 3–20 ký tự (chữ, số, _)')
  if (String(b.password || '').length < 6) bad('Mật khẩu tối thiểu 6 ký tự')
  if (name.length < 2) bad('Vui lòng nhập họ tên')
  if (!['admin', 'staff'].includes(b.role)) bad('Vai trò phải là Admin hoặc Nhân viên')
  if (b.phone && !/^0\d{9}$/.test(b.phone)) bad('Số điện thoại gồm 10 số, bắt đầu bằng 0')
  if (db.data.users.some(u => u.username.toLowerCase() === username.toLowerCase())) bad('Tên đăng nhập đã tồn tại')
  const u = { id: nextId(db.data.users), username, name, email: b.email || '', phone: b.phone || '', address: '', pass: hash(b.password), role: b.role, points: 0, locked: false, createdAt: now(), tokenVersion: 0, pointsLog: [] }
  db.data.users.push(u); db.save()
  return view(u)
}

exports.update = ctx => {
  const u = find(ctx), b = ctx.body, self = u.id === ctx.user.id
  if (b.name !== undefined) { if (String(b.name).trim().length < 2) bad('Vui lòng nhập họ tên'); u.name = String(b.name).trim() }
  if (b.email !== undefined) u.email = String(b.email).trim()
  if (b.phone !== undefined) { if (b.phone && !/^0\d{9}$/.test(b.phone)) bad('Số điện thoại gồm 10 số, bắt đầu bằng 0'); u.phone = b.phone }
  if (b.role !== undefined && b.role !== u.role) {
    if (!['admin', 'staff'].includes(b.role)) bad('Vai trò không hợp lệ')
    if (self) bad('Không thể tự đổi vai trò của chính mình')
    if (u.role === 'admin' && activeAdmins().length <= 1) bad('Phải còn ít nhất 1 Admin đang hoạt động')
    u.role = b.role; u.tokenVersion++
  }
  if (b.locked !== undefined && !!b.locked !== u.locked) {
    if (self) bad('Không thể tự khóa tài khoản của chính mình')
    if (b.locked && u.role === 'admin' && activeAdmins().length <= 1) bad('Phải còn ít nhất 1 Admin đang hoạt động')
    u.locked = !!b.locked; u.tokenVersion++
  }
  if (b.password) {
    if (String(b.password).length < 6) bad('Mật khẩu mới tối thiểu 6 ký tự')
    u.pass = hash(b.password); u.tokenVersion++
  }
  db.save()
  if (self) setSession(ctx, u) // đổi mật khẩu của chính mình thì giữ phiên đăng nhập hiện tại
  return view(u)
}

exports.remove = ctx => {
  const u = find(ctx)
  if (u.id === ctx.user.id) bad('Không thể xóa chính mình')
  if (u.role === 'admin' && activeAdmins().length <= 1 && !u.locked) bad('Phải còn ít nhất 1 Admin đang hoạt động')
  db.data.users = db.data.users.filter(x => x !== u); db.save()
  return { ok: true }
}
