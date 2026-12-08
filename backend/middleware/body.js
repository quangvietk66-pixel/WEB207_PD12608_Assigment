const { bad } = require('../utils/errors')

// Đọc & parse body JSON (giới hạn dung lượng để tránh bị gửi dữ liệu quá lớn)
function readJson(req, limit = 1e6) {
  return new Promise((resolve, reject) => {
    let raw = '', size = 0
    req.on('data', chunk => {
      size += chunk.length
      if (size > limit) { req.destroy(); return reject(Object.assign(new Error('Dữ liệu gửi lên quá lớn'), { status: 413 })) }
      raw += chunk
    })
    req.on('end', () => {
      if (!raw) return resolve({})
      try { resolve(JSON.parse(raw)) } catch { reject(Object.assign(new Error('JSON không hợp lệ'), { status: 400 })) }
    })
    req.on('error', reject)
  })
}
module.exports = { readJson }
