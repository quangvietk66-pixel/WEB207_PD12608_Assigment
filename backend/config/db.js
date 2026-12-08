// "Cơ sở dữ liệu" bằng file JSON: database/data.json
//  - Đọc 1 lần vào bộ nhớ khi server khởi động.
//  - Mỗi thao tác thêm / sửa / xóa gọi db.save() -> ghi xuống file ngay (ghi file tạm rồi đổi tên để không hỏng dữ liệu).
//  - Khởi động lại server vẫn còn nguyên dữ liệu.
const fs = require('fs')
const path = require('path')
const cfg = require('./index')

let data = null
let lastBackup = 0
const BACKUP_FILE = cfg.DB_FILE.replace(/\.json$/, '.backup.json')

// Bổ sung các trường mới cho dữ liệu cũ (an toàn khi chạy nhiều lần)
function migrate(d) {
  d.meta ||= {}
  d.meta.version = 3
  delete d.meta.secret // (bản cũ) khóa ký phiên không còn nằm trong data.json
  for (const k of ['users', 'categories', 'products', 'vouchers', 'shipping', 'orders', 'bankTx']) d[k] ||= []
  d.seq ||= 1000
  d.users.forEach(u => {
    if (!u.pointsLog) { u.pointsLog = []; if (u.points > 0) u.pointsLog.push({ at: u.createdAt || new Date().toISOString(), delta: u.points, reason: 'Điểm tích lũy trước đây', order: null }) }
    u.tokenVersion ??= 0; u.locked ??= false; u.email ??= ''; u.phone ??= ''; u.address ??= ''
  })
  d.categories.forEach(c => { if (typeof c.size_chart === 'string') c.size_chart = JSON.parse(c.size_chart); c.size_chart ||= { headers: [], rows: [] } })
  d.products.forEach(p => { p.active ??= true; p.sold_count ??= 0; p.variants ||= [] })
  d.orders.forEach(o => { o.pointsUsed ??= 0; o.pointsDiscount ??= 0; o.note ??= '' })
  return d
}

function write(json) {
  const tmp = cfg.DB_FILE + '.tmp'
  try {
    fs.writeFileSync(tmp, json)
    fs.renameSync(tmp, cfg.DB_FILE)
  } catch (e) {
    // Một số máy (OneDrive, antivirus) khóa file khi đổi tên -> ghi thẳng vào file chính
    fs.writeFileSync(cfg.DB_FILE, json)
    try { fs.unlinkSync(tmp) } catch {}
  }
}

function save() {
  if (fs.existsSync(cfg.DB_FILE) && Date.now() - lastBackup > 5 * 60e3) {
    try { fs.copyFileSync(cfg.DB_FILE, BACKUP_FILE); lastBackup = Date.now() } catch {}
  }
  write(JSON.stringify(data, null, 2))
}

function load() {
  fs.mkdirSync(path.dirname(cfg.DB_FILE), { recursive: true })
  if (!fs.existsSync(cfg.DB_FILE)) {
    data = migrate(require('./seed').build())
    save()
    console.log('• Chưa có database/data.json -> đã tạo mới từ database/seed.json')
    return data
  }
  try {
    data = migrate(JSON.parse(fs.readFileSync(cfg.DB_FILE, 'utf8')))
  } catch (e) {
    if (!fs.existsSync(BACKUP_FILE)) throw new Error('database/data.json bị lỗi JSON: ' + e.message)
    console.error('• data.json bị lỗi, đang khôi phục từ database/data.backup.json')
    data = migrate(JSON.parse(fs.readFileSync(BACKUP_FILE, 'utf8')))
  }
  save()
  return data
}

module.exports = {
  load,
  save,
  get data() { return data },
  set data(d) { data = migrate(d) },
  migrate
}
