import { reactive, watch } from 'vue'
export const money = n => new Intl.NumberFormat('vi-VN').format(n || 0) + ' ₫'
export const fdate = d => new Date(d).toLocaleString('vi-VN')
export const ST = { pending: ['Chờ xác nhận', 's0'], confirmed: ['Đã xác nhận', 's1'], packing: ['Đóng gói', 's2'], shipping: ['Đang giao', 's1'], completed: ['Hoàn thành', 's3'], cancelled: ['Đã hủy', 's4'], returned: ['Đổi trả', 's4'] }
export const NEXT = { pending: ['confirmed', 'cancelled'], confirmed: ['packing', 'cancelled'], packing: ['shipping', 'cancelled'], shipping: ['completed', 'returned'], completed: ['returned'], cancelled: [], returned: [] }
export const tier = p => (p >= 800 ? '💎 Kim cương' : p >= 300 ? '🥇 VIP Vàng' : p >= 100 ? '🥈 VIP Bạc' : 'Thành viên')
export const store = reactive({ user: null, cats: [], products: [], shipping: [], bank: {}, cart: JSON.parse(localStorage.getItem('cv_cart') || '[]'), toast: null })
watch(() => store.cart, c => localStorage.setItem('cv_cart', JSON.stringify(c)), { deep: true })

export async function api(path, method = 'GET', body) {
  const r = await fetch('/api/' + path, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.message || 'Lỗi máy chủ')
  return d
}
let tt
export function toast(msg, type = 'success') { store.toast = { msg, type }; clearTimeout(tt); tt = setTimeout(() => (store.toast = null), 2600) }
export async function run(fn, ok) { try { const r = await fn(); if (ok) toast(ok); return r } catch (e) { toast(e.message, 'danger') } }
export async function loadCatalog() { const d = await api('catalog'); Object.assign(store, { cats: d.categories, products: d.products, shipping: d.shipping, bank: d.bank }) }
export async function init() { await loadCatalog(); store.user = await api('auth/me') }
export async function login(body, reg) { store.user = await api('auth/' + (reg ? 'register' : 'login'), 'POST', body) }
export async function logout() { await api('auth/logout', 'POST'); store.user = null }

export const findVar = sku => { const p = store.products.find(p => p.variants.some(v => v.sku === sku)); return p && { p, v: p.variants.find(v => v.sku === sku) } }
export const cartLines = () => store.cart.map(c => { const f = findVar(c.sku); return f && { ...f, qty: c.qty } }).filter(Boolean)
export const cartTotal = () => cartLines().reduce((t, l) => t + l.p.price * l.qty, 0)
export const cartCount = () => store.cart.reduce((t, c) => t + c.qty, 0)
export function addCart(sku, qty = 1) {
  const f = findVar(sku); if (!f) return toast('Sản phẩm không còn bán', 'danger')
  const line = store.cart.find(c => c.sku === sku), want = (line?.qty || 0) + qty
  if (want > f.v.stock) return toast(`Chỉ còn ${f.v.stock} sản phẩm trong kho`, 'danger')
  line ? (line.qty = want) : store.cart.push({ sku, qty }); toast('Đã thêm vào giỏ hàng 🛒'); return true
}
