// Đọc file .env (không cần thư viện dotenv). Biến đã có trong môi trường sẽ không bị ghi đè.
const fs = require('fs')
const path = require('path')

const file = path.resolve(__dirname, '..', '..', '.env')
if (fs.existsSync(file)) {
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/)
    if (!m) continue
    let v = m[2].trim()
    if (/^(["']).*\1$/.test(v)) v = v.slice(1, -1)
    else v = v.replace(/\s+#.*$/, '')
    if (process.env[m[1]] === undefined) process.env[m[1]] = v
  }
}
