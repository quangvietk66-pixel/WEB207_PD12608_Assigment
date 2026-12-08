const { bad } = require('../utils/errors')

// Header bảo mật cơ bản cho mọi phản hồi
function headers(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'SAMEORIGIN')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
}

// Chống CSRF: yêu cầu thay đổi dữ liệu phải là JSON (form của trang khác không gửi được) và không đến từ site khác
function csrfGuard(ctx) {
  if (ctx.method === 'GET' || ctx.method === 'HEAD') return
  if (ctx.req.headers['sec-fetch-site'] === 'cross-site') bad('Yêu cầu bị từ chối', 403)
  const type = String(ctx.req.headers['content-type'] || '')
  if (!type.includes('application/json')) bad('Content-Type phải là application/json', 415)
}

module.exports = { headers, csrfGuard }
