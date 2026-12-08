// Gom tất cả route và xử lý 1 request API: xác thực -> phân quyền -> đọc body -> controller -> JSON
require('./auth.routes')
require('./shop.routes')
require('./admin.routes')
const { find } = require('./router')
const { authenticate } = require('../middleware/auth')
const { csrfGuard } = require('../middleware/security')
const { readJson } = require('../middleware/body')
const { log } = require('../middleware/logger')

async function handleApi(req, res, url) {
  const t0 = Date.now()
  const ctx = { req, res, url, method: req.method, query: url.searchParams, ip: req.socket.remoteAddress || '', user: null, params: {}, body: {} }
  let status = 200
  const send = (code, data) => { status = code; res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data)) }
  try {
    const hit = find(req.method, url.pathname)
    if (!hit) return send(404, { message: 'Không tìm thấy API' })
    ctx.params = hit.params
    csrfGuard(ctx)
    authenticate(ctx)
    const fns = hit.route.handlers
    for (let i = 0; i < fns.length - 1; i++) await fns[i](ctx) // middleware: đăng nhập / phân quyền
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) ctx.body = await readJson(req, hit.route.opts.limit)
    const out = await fns[fns.length - 1](ctx)
    send(200, out === undefined ? { ok: true } : out)
  } catch (e) {
    if (e.status) send(e.status, { message: e.message })
    else { console.error(e); send(500, { message: 'Lỗi máy chủ, vui lòng thử lại' }) }
  }
  log(ctx, status, Date.now() - t0)
}
module.exports = { handleApi }
