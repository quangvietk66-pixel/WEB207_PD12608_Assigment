const db = require('../config/db')
const { bad } = require('../utils/errors')
const { int, slugify, nextId } = require('../utils/helpers')

function sizeChart(sc) {
  const headers = (Array.isArray(sc?.headers) ? sc.headers : []).slice(0, 8).map(h => String(h).trim().slice(0, 40))
  const rows = (Array.isArray(sc?.rows) ? sc.rows : []).slice(0, 30)
    .map(r => headers.map((_, i) => String((Array.isArray(r) ? r[i] : '') ?? '').trim().slice(0, 40)))
    .filter(r => r.some(Boolean))
  return { headers, rows }
}

function build(b, old = null) {
  const name = String(b.name || '').trim()
  if (name.length < 2 || name.length > 60) bad('Tên danh mục 2–60 ký tự')
  if (db.data.categories.some(c => c.id !== old?.id && c.name.toLowerCase() === name.toLowerCase())) bad('Tên danh mục đã tồn tại')
  const slug = slugify(name) || 'danh-muc'
  return {
    id: old ? old.id : nextId(db.data.categories),
    slug: db.data.categories.some(c => c.id !== old?.id && c.slug === slug) ? slug + '-' + Date.now() % 1000 : slug,
    name, icon: String(b.icon || '🎭').trim().slice(0, 4) || '🎭', description: String(b.description || '').slice(0, 200),
    size_chart: sizeChart(b.size_chart)
  }
}

exports.list = () => db.data.categories.map(c => ({ ...c, products: db.data.products.filter(p => p.category_id === c.id).length }))
exports.create = ctx => { const c = build(ctx.body); db.data.categories.push(c); db.save(); return c }
exports.update = ctx => {
  const i = db.data.categories.findIndex(c => c.id === +ctx.params.id)
  if (i < 0) bad('Danh mục không tồn tại', 404)
  db.data.categories[i] = build(ctx.body, db.data.categories[i])
  db.save()
  return db.data.categories[i]
}
exports.remove = ctx => {
  const id = int(ctx.params.id)
  if (!db.data.categories.some(c => c.id === id)) bad('Danh mục không tồn tại', 404)
  const n = db.data.products.filter(p => p.category_id === id).length
  if (n) bad(`Không thể xóa: còn ${n} sản phẩm thuộc danh mục này. Hãy chuyển sản phẩm sang danh mục khác trước.`)
  db.data.categories = db.data.categories.filter(c => c.id !== id)
  db.save()
  return { ok: true }
}
