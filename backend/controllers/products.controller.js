const db = require('../config/db')
const { bad } = require('../utils/errors')
const { int, slugify, nextId } = require('../utils/helpers')

const skuTaken = (sku, exceptId) => db.data.products.some(p => p.id !== exceptId && p.variants.some(v => v.sku === sku))

function buildVariants(list, productId) {
  const seen = new Set(), out = []
  for (const v of Array.isArray(list) ? list : []) {
    const size = String(v.size || '').trim(), color = String(v.color || '').trim()
    if (!size || !color) continue
    const key = (size + '|' + color).toLowerCase()
    if (seen.has(key)) bad(`Biến thể ${size} / ${color} bị trùng`)
    seen.add(key)
    let sku = String(v.sku || '').trim()
    if (!sku) {
      const base = `CC-${String(productId).padStart(3, '0')}-${size}-${slugify(color)}`.toUpperCase()
      sku = base
      for (let n = 2; skuTaken(sku, productId) || out.some(x => x.sku === sku); n++) sku = `${base}-${n}`
    } else if (skuTaken(sku, productId) || out.some(x => x.sku === sku)) bad(`SKU ${sku} đã tồn tại`)
    out.push({ sku, size, color, color_hex: /^#[0-9a-f]{6}$/i.test(v.color_hex) ? v.color_hex : '#b9a5ec', stock: Math.max(0, int(v.stock)) })
  }
  if (!out.length) bad('Cần ít nhất 1 biến thể (size + màu)')
  return out
}

function build(b, old = null) {
  const name = String(b.name || '').trim(), price = int(b.price)
  if (name.length < 2 || name.length > 120) bad('Tên sản phẩm 2–120 ký tự')
  if (!(price > 0)) bad('Giá bán phải lớn hơn 0')
  if (!db.data.categories.some(c => c.id === int(b.category_id))) bad('Vui lòng chọn danh mục')
  const image = String(b.image || old?.image || '/images/product-01.svg')
  if (!/^(\/images\/|\/uploads\/|https:\/\/)/.test(image)) bad('Đường dẫn ảnh không hợp lệ')
  const id = old ? old.id : nextId(db.data.products)
  return {
    id, category_id: int(b.category_id), name, description: String(b.description || '').slice(0, 1000), material: String(b.material || '').slice(0, 300),
    price, old_price: int(b.old_price) > price ? int(b.old_price) : null, badge: String(b.badge || '').slice(0, 20), image,
    sold_count: old ? old.sold_count : 0, active: b.active !== false, variants: buildVariants(b.variants, id)
  }
}

exports.list = () => db.data.products
exports.create = ctx => { const p = build(ctx.body); db.data.products.unshift(p); db.save(); return p }
exports.update = ctx => {
  const i = db.data.products.findIndex(x => x.id === +ctx.params.id)
  if (i < 0) bad('Sản phẩm không tồn tại', 404)
  db.data.products[i] = build(ctx.body, db.data.products[i])
  db.save()
  return db.data.products[i]
}
exports.remove = ctx => {
  const i = db.data.products.findIndex(x => x.id === +ctx.params.id)
  if (i < 0) bad('Sản phẩm không tồn tại', 404)
  db.data.products.splice(i, 1) // đơn hàng cũ vẫn giữ nguyên thông tin sản phẩm đã mua
  db.save()
  return { ok: true }
}
