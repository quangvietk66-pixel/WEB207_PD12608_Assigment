// Trạng thái dùng chung + hàm gọi API. Mọi trang đều import từ file này.
import { reactive, watch } from 'vue'

// ---------- Định dạng ----------
export const money = n => new Intl.NumberFormat('vi-VN').format(n || 0) + ' ₫'
export const fdate = d => new Date(d).toLocaleString('vi-VN')
export const fday = d => new Date(d).toLocaleDateString('vi-VN')
export const localDate = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

// Trạng thái đơn: [tên hiển thị, class màu]
export const ST = { pending: ['Chờ xác nhận', 's0'], confirmed: ['Đã xác nhận', 's1'], packing: ['Đóng gói', 's2'], shipping: ['Đang giao', 's1'], completed: ['Hoàn thành', 's3'], cancelled: ['Đã hủy', 's4'], returned: ['Đổi trả', 's4'] }
export const NEXT = { pending: ['confirmed', 'cancelled'], confirmed: ['packing', 'cancelled'], packing: ['shipping', 'cancelled'], shipping: ['completed', 'returned'], completed: ['returned'], cancelled: [], returned: [] }

// Hạng thành viên theo điểm thưởng
const TIERS = [[800, '💎 Kim cương'], [300, '🥇 VIP Vàng'], [100, '🥈 VIP Bạc'], [0, 'Thành viên']]
export const tier = p => TIERS.find(t => p >= t[0])[1]
export const nextTier = p => { const t = [...TIERS].reverse().find(t => t[0] > p); return t ? { name: t[1], need: t[0] - p, at: t[0] } : null }

// ---------- State ----------
const savedCart = () => { try { return JSON.parse(localStorage.getItem('cv_cart') || '[]') } catch { return [] } }
export const store = reactive({
  user: null, cats: [], products: [], shipping: [], bank: {},
  points: { earnPerVnd: 10000, valueVnd: 100, maxPercent: 50 },
  cart: savedCart(), toast: null
})
watch(() => store.cart, c => localStorage.setItem('cv_cart', JSON.stringify(c)), { deep: true })

export const isStaff = () => ['admin', 'staff'].includes(store.user?.role)
export const isAdmin = () => store.user?.role === 'admin'

// ---------- API ----------
export async function api(path, method = 'GET', body) {
  const r = await fetch('/api/' + path, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) {
    if (r.status === 401 && store.user && !path.startsWith('auth/')) { // phiên đăng nhập hết hạn
      store.user = null; toast('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại', 'danger'); location.hash = '#/login'
    }
    throw Object.assign(new Error(d.message || 'Lỗi máy chủ'), { status: r.status })
  }
  return d
}

let tt
export function toast(msg, type = 'success') { store.toast = { msg, type }; clearTimeout(tt); tt = setTimeout(() => (store.toast = null), 2800) }
// Chạy 1 tác vụ: lỗi -> hiện toast đỏ, thành công -> toast xanh (nếu có thông báo ok)
export async function run(fn, ok) { try { const r = await fn(); if (ok) toast(ok); return r } catch (e) { toast(e.message, 'danger') } }

export async function loadCatalog() {
  const d = await api('catalog')
  Object.assign(store, { cats: d.categories, products: d.products, shipping: d.shipping, bank: d.bank, points: d.points })
}
export const refreshUser = async () => (store.user = await api('auth/me'))
export async function init() { await loadCatalog(); await refreshUser() }
export async function login(body, reg) { store.user = await api('auth/' + (reg ? 'register' : 'login'), 'POST', body) }
export async function logout() { await api('auth/logout', 'POST'); store.user = null }

// ---------- Giỏ hàng ----------
export const findVar = sku => { const p = store.products.find(p => p.variants.some(v => v.sku === sku)); return p && { p, v: p.variants.find(v => v.sku === sku) } }
export const cartLines = () => store.cart.map(c => { const f = findVar(c.sku); return f && { ...f, qty: c.qty } }).filter(Boolean)
export const cartTotal = () => cartLines().reduce((t, l) => t + l.p.price * l.qty, 0)
export const cartCount = () => store.cart.reduce((t, c) => t + c.qty, 0)
export function addCart(sku, qty = 1) {
  const f = findVar(sku)
  if (!f) return toast('Sản phẩm không còn bán', 'danger')
  const line = store.cart.find(c => c.sku === sku), want = (line?.qty || 0) + qty
  if (want > f.v.stock) return toast(`Chỉ còn ${f.v.stock} sản phẩm trong kho`, 'danger')
  line ? (line.qty = want) : store.cart.push({ sku, qty })
  toast('Đã thêm vào giỏ hàng 🛒')
  return true
}

// ---------- Tiện ích ----------
export async function copy(text) {
  try { await navigator.clipboard.writeText(String(text)); toast('Đã sao chép: ' + text) } catch { toast('Không sao chép được, hãy chép thủ công', 'danger') }
}
// Xuất CSV mở được bằng Excel (có BOM để không lỗi tiếng Việt)
export function downloadCsv(filename, rows) {
  const esc = v => '"' + String(v ?? '').replace(/"/g, '""') + '"'
  const blob = new Blob(['\ufeff' + rows.map(r => r.map(esc).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); URL.revokeObjectURL(a.href)
}
// Chọn file ảnh -> gửi lên server -> trả về đường dẫn ảnh
export function uploadImage(file) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('Chưa chọn ảnh'))
    if (file.size > 2 * 1024 * 1024) return reject(new Error('Ảnh tối đa 2MB'))
    const fr = new FileReader()
    fr.onload = async () => { try { resolve((await api('admin/upload', 'POST', { data: fr.result })).url) } catch (e) { reject(e) } }
    fr.onerror = () => reject(new Error('Không đọc được file ảnh'))
    fr.readAsDataURL(file)
  })
}
