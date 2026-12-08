const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const cfg = require('../config')
const { bad } = require('../utils/errors')

const MAGIC = { png: b => b.slice(0, 4).toString('hex') === '89504e47', jpeg: b => b.slice(0, 3).toString('hex') === 'ffd8ff', gif: b => b.slice(0, 4).toString() === 'GIF8', webp: b => b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP' }

// Nhận ảnh dạng data URL (base64) trong JSON, lưu vào frontend/public/uploads
exports.image = ctx => {
  const m = /^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/=]+)$/.exec(String(ctx.body.data || ''))
  if (!m) bad('Chỉ nhận ảnh PNG, JPG, WEBP hoặc GIF')
  const buf = Buffer.from(m[2], 'base64')
  if (buf.length > 2 * 1024 * 1024) bad('Ảnh tối đa 2MB')
  if (!MAGIC[m[1]](buf)) bad('File không phải ảnh hợp lệ')
  const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${m[1] === 'jpeg' ? 'jpg' : m[1]}`
  fs.mkdirSync(cfg.UPLOAD_DIR, { recursive: true })
  fs.writeFileSync(path.join(cfg.UPLOAD_DIR, name), buf)
  return { url: '/uploads/' + name }
}
