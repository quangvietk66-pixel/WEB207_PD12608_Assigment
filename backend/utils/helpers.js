const daysAgo = n => new Date(Date.now() - n * 864e5).toISOString()
const now = () => new Date().toISOString()
const money = n => new Intl.NumberFormat('vi-VN').format(n || 0) + '₫'
const int = (v, d = 0) => (Number.isFinite(+v) ? Math.trunc(+v) : d)
const slugify = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase()
const nextId = list => list.reduce((m, x) => Math.max(m, x.id || 0), 0) + 1
// Thông tin user an toàn để gửi cho trình duyệt (không có mật khẩu)
const safeUser = u => u && { id: u.id, username: u.username, name: u.name, email: u.email, phone: u.phone, address: u.address, role: u.role, points: u.points }
module.exports = { daysAgo, now, money, int, slugify, nextId, safeUser }
