const fs = require('fs')
const path = require('path')
const cfg = require('../config')

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.vue': 'text/plain; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8'
}

// Phục vụ file giao diện trong frontend/public
function serve(req, res, pathname) {
  let rel
  try { rel = decodeURIComponent(pathname) } catch { rel = '/' }
  const file = path.join(cfg.PUBLIC_DIR, rel === '/' ? 'index.html' : rel)
  if (!file.startsWith(cfg.PUBLIC_DIR + path.sep) && file !== path.join(cfg.PUBLIC_DIR, 'index.html')) { res.writeHead(403); return res.end('Forbidden') }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile() || path.basename(file).startsWith('.')) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Không tìm thấy trang') }
    const ext = path.extname(file).toLowerCase()
    const isImage = /^\.(svg|png|jpe?g|webp|gif|ico)$/.test(ext)
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': isImage ? 'public, max-age=86400' : 'no-cache' // code luôn lấy bản mới khi sửa
    })
    if (req.method === 'HEAD') return res.end()
    fs.createReadStream(file).pipe(res)
  })
}
module.exports = { serve }
