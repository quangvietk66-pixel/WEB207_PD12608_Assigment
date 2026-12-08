// Toàn bộ cấu hình của server đi qua file này.
require('./env')
const path = require('path')

const ROOT = path.resolve(__dirname, '..', '..')
const num = (v, d) => (v !== undefined && v !== '' && Number.isFinite(+v) ? +v : d)

module.exports = {
  ROOT,
  PORT: num(process.env.PORT, 3000),
  DB_FILE: path.join(ROOT, 'database', 'data.json'),
  SEED_FILE: path.join(ROOT, 'database', 'seed.json'),
  PUBLIC_DIR: path.join(ROOT, 'frontend', 'public'),
  UPLOAD_DIR: path.join(ROOT, 'frontend', 'public', 'uploads'),

  SESSION_SECRET: process.env.SESSION_SECRET || '',
  SESSION_DAYS: num(process.env.SESSION_DAYS, 7),
  COOKIE_SECURE: process.env.COOKIE_SECURE === '1',

  BANK: {
    id: process.env.BANK_ID || 'VCB',
    acc: process.env.BANK_ACCOUNT || '',
    name: process.env.BANK_ACCOUNT_NAME || ''
  },
  SEPAY_API_KEY: process.env.SEPAY_API_KEY || '',

  POINTS: {
    earnPerVnd: num(process.env.POINT_EARN_VND, 10000), // 10.000₫ = 1 điểm
    valueVnd: num(process.env.POINT_VALUE_VND, 100), // 1 điểm = 100₫
    maxPercent: num(process.env.POINT_MAX_PERCENT, 50) // tối đa 50% giá trị đơn
  },
  LOW_STOCK: num(process.env.LOW_STOCK, 3),

  // Luồng trạng thái đơn hàng
  NEXT_STATUS: {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['packing', 'cancelled'],
    packing: ['shipping', 'cancelled'],
    shipping: ['completed', 'returned'],
    completed: ['returned'],
    cancelled: [],
    returned: []
  }
}
