const cfg = require('../config')
const db = require('../config/db')

// Ngày theo giờ máy chủ (YYYY-MM-DD) để gom nhóm đúng ngày của Việt Nam
const ymd = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}` }
const GROUPS = ['day', 'week', 'month', 'quarter']

exports.stats = ctx => {
  const d = db.data, q = ctx.query
  const to = q.get('to') || ymd(Date.now()), from = q.get('from') || ymd(Date.now() - 29 * 864e5)
  const g = GROUPS.includes(q.get('group')) ? q.get('group') : 'day'
  const key = iso => {
    const day = ymd(iso), dt = new Date(iso)
    if (g === 'month') return day.slice(0, 7)
    if (g === 'quarter') return dt.getFullYear() + '-Q' + (Math.floor(dt.getMonth() / 3) + 1)
    if (g === 'week') { const m = new Date(dt); m.setDate(dt.getDate() - ((dt.getDay() + 6) % 7)); return ymd(m) }
    return day
  }
  const valid = d.orders.filter(o => !['cancelled', 'returned'].includes(o.status) && ymd(o.createdAt) >= from && ymd(o.createdAt) <= to)

  const series = {}
  valid.forEach(o => { const k = key(o.createdAt); (series[k] ||= { key: k, revenue: 0, orders: 0 }); series[k].revenue += o.total; series[k].orders++ })

  const top = {}, byCat = {}
  valid.forEach(o => o.items.forEach(i => {
    (top[i.productId] ||= { name: i.name, image: i.image, qty: 0, revenue: 0 }); top[i.productId].qty += i.qty; top[i.productId].revenue += i.price * i.qty
    const cat = d.categories.find(c => c.id === d.products.find(p => p.id === i.productId)?.category_id)
    const name = cat ? cat.icon + ' ' + cat.name : 'Khác'
    byCat[name] = (byCat[name] || 0) + i.price * i.qty
  }))

  const low = d.products.filter(p => p.active).flatMap(p => p.variants.filter(v => v.stock <= cfg.LOW_STOCK).map(v => ({ productId: p.id, name: p.name, sku: v.sku, size: v.size, color: v.color, stock: v.stock })))
  const revenue = valid.reduce((s, o) => s + o.total, 0)
  return {
    series: Object.values(series).sort((a, b) => a.key.localeCompare(b.key)),
    top: Object.values(top).sort((a, b) => b.qty - a.qty).slice(0, 6),
    byCategory: Object.entries(byCat).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
    lowStock: low.sort((a, b) => a.stock - b.stock).slice(0, 8),
    recent: [...d.orders].sort((a, b) => b.id - a.id).slice(0, 5).map(o => ({ id: o.id, code: o.code, name: o.name, total: o.total, status: o.status, createdAt: o.createdAt })),
    totals: {
      revenue, orders: valid.length, avg: valid.length ? Math.round(revenue / valid.length) : 0,
      pending: d.orders.filter(o => o.status === 'pending').length,
      customers: d.users.filter(u => u.role === 'user').length,
      lowStock: low.length
    }
  }
}
