<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { Modal } from 'bootstrap'
import { store, api, run, money, fdate, ST, NEXT, loadCatalog, downloadCsv, toast, localDate } from '../../store.mjs'
import Pager from '../../components/Pager.vue'

const list = ref([]), st = ref(''), pay = ref(''), q = ref(''), page = ref(1), per = ref(8), o = ref(null), mEl = ref(null)
let md
const load = async () => (list.value = (await run(() => api('admin/orders'))) || [])
onMounted(() => { md = new Modal(mEl.value); load() })

const filtered = computed(() => list.value.filter(x => (!st.value || x.status === st.value)
  && (!pay.value || (pay.value === 'unpaid' ? !x.paid && !['cancelled', 'returned'].includes(x.status) : x.payment === pay.value))
  && (x.code + x.name + x.phone).toLowerCase().includes(q.value.toLowerCase())))
const pages = computed(() => Math.max(1, Math.ceil(filtered.value.length / per.value)))
const rows = computed(() => filtered.value.slice((page.value - 1) * per.value, page.value * per.value))
watch([st, pay, q, per], () => (page.value = 1))
const count = s => list.value.filter(x => x.status === s).length
const show = x => { o.value = x; md.show() }
const closed = () => ['cancelled', 'returned'].includes(o.value.status)

async function move(s) {
  const note = s === 'cancelled' || s === 'returned' ? prompt('Lý do (tùy chọn):') || '' : ''
  const r = await run(() => api(`admin/orders/${o.value.id}/status`, 'PUT', { status: s, note }), 'Đã cập nhật: ' + ST[s][0])
  if (r) { Object.assign(o.value, r); await load(); loadCatalog() }
}
async function paid() {
  const r = await run(() => api(`admin/orders/${o.value.id}/paid`, 'PUT'), 'Đã ghi nhận thanh toán')
  if (r) { Object.assign(o.value, r); load() }
}

function exportCsv() {
  const head = ['Mã đơn', 'Ngày đặt', 'Khách hàng', 'SĐT', 'Địa chỉ', 'Sản phẩm', 'Tạm tính', 'Giảm giá', 'Dùng điểm', 'Vận chuyển', 'Tổng', 'Thanh toán', 'Đã thu', 'Trạng thái']
  const body = filtered.value.map(x => [x.code, fdate(x.createdAt), x.name, x.phone, x.address, x.items.map(i => `${i.name} (${i.size}/${i.color}) x${i.qty}`).join('; '), x.subtotal, x.discount, x.pointsDiscount || 0, x.shippingFee, x.total, x.payment.toUpperCase(), x.paid ? 'Đã thu' : 'Chưa thu', ST[x.status][0]])
  downloadCsv(`don-hang-${localDate()}.csv`, [head, ...body])
}

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
function printInvoice() {
  const x = o.value, w = window.open('', '_blank', 'width=820,height=900')
  if (!w) return toast('Trình duyệt đang chặn cửa sổ in, hãy cho phép popup', 'danger')
  const lines = x.items.map(i => `<tr><td>${esc(i.name)}<br><small>${esc(i.size)} / ${esc(i.color)} · ${esc(i.sku)}</small></td><td class="r">${i.qty}</td><td class="r">${money(i.price)}</td><td class="r">${money(i.price * i.qty)}</td></tr>`).join('')
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Hóa đơn ${esc(x.code)}</title><style>body{font-family:Arial,sans-serif;padding:28px;color:#111;font-size:14px}h2{margin:0}table{width:100%;border-collapse:collapse;margin:14px 0}th,td{border-bottom:1px solid #ddd;padding:8px;text-align:left}.r{text-align:right}small{color:#666}.tot td{border:0;padding:3px 8px}</style></head><body>
    <h2>🎭 CosplayVerse</h2><div>Hóa đơn #${esc(x.code)} · ${esc(fdate(x.createdAt))}</div><hr>
    <div><b>${esc(x.name)}</b> · ${esc(x.phone)}<br>${esc(x.address)}${x.note ? '<br>Ghi chú: ' + esc(x.note) : ''}</div>
    <table><thead><tr><th>Sản phẩm</th><th class="r">SL</th><th class="r">Đơn giá</th><th class="r">Thành tiền</th></tr></thead><tbody>${lines}</tbody></table>
    <table class="tot"><tr><td class="r">Tạm tính</td><td class="r">${money(x.subtotal)}</td></tr>${x.discount ? `<tr><td class="r">Giảm giá (${esc(x.voucher)})</td><td class="r">−${money(x.discount)}</td></tr>` : ''}${x.pointsDiscount ? `<tr><td class="r">Dùng ${x.pointsUsed} điểm</td><td class="r">−${money(x.pointsDiscount)}</td></tr>` : ''}<tr><td class="r">Vận chuyển</td><td class="r">${money(x.shippingFee)}</td></tr><tr><td class="r"><b>Tổng cộng</b></td><td class="r"><b>${money(x.total)}</b></td></tr></table>
    <div>Thanh toán: ${x.payment === 'cod' ? 'COD (thu tiền khi giao)' : 'Chuyển khoản QR'} – ${x.paid ? 'Đã thanh toán' : 'Chưa thanh toán'}</div></body></html>`)
  w.document.close(); w.focus(); setTimeout(() => w.print(), 300)
}
</script>

<template>
  <div class="page-head">
    <div><h1>Đơn hàng</h1><div class="text-muted small">Xác nhận → Đóng gói → Đang giao → Hoàn thành (hoặc Hủy / Đổi trả)</div></div>
    <button class="btn btn-light border" @click="exportCsv"><i class="bi bi-filetype-csv me-1"></i>Xuất Excel (CSV)</button>
  </div>
  <div class="d-flex gap-2 flex-wrap mb-3">
    <button class="btn btn-sm rounded-pill" :class="!st ? 'btn-dark' : 'btn-light border'" @click="st = ''">Tất cả ({{ list.length }})</button>
    <button v-for="(v, k) in ST" :key="k" class="btn btn-sm rounded-pill" :class="st === k ? 'btn-dark' : 'btn-light border'" @click="st = k">{{ v[0] }} ({{ count(k) }})</button>
  </div>
  <div class="d-flex gap-2 flex-wrap mb-3">
    <input v-model="q" class="form-control" style="max-width:340px" placeholder="Mã đơn, tên, SĐT..." />
    <select v-model="pay" class="form-select w-auto"><option value="">Mọi hình thức thanh toán</option><option value="cod">COD</option><option value="qr">Chuyển khoản QR</option><option value="unpaid">Chưa thu tiền</option></select>
  </div>

  <div class="cardx">
    <div class="table-responsive"><table class="table tablex">
      <thead><tr><th>Mã</th><th>Khách</th><th>Ngày</th><th>Tổng</th><th>Thanh toán</th><th>Trạng thái</th><th></th></tr></thead>
      <tbody>
        <tr v-for="x in rows" :key="x.id">
          <td class="fw-bold">#{{ x.code }}</td><td>{{ x.name }}<div class="small text-muted">{{ x.phone }}</div></td><td class="small">{{ fdate(x.createdAt) }}</td><td class="fw-semibold">{{ money(x.total) }}</td>
          <td><span class="pill" :class="x.paid ? 'ok' : 'off'">{{ x.payment.toUpperCase() }} · {{ x.paid ? 'Đã thu' : 'Chưa thu' }}</span></td>
          <td><span class="pill" :class="ST[x.status][1]">{{ ST[x.status][0] }}</span></td>
          <td class="text-end"><button class="btn btn-sm btn-light border" @click="show(x)"><i class="bi bi-eye me-1"></i>Chi tiết</button></td>
        </tr>
        <tr v-if="!rows.length"><td colspan="7" class="text-center text-muted py-5">Không có đơn hàng</td></tr>
      </tbody>
    </table></div>
    <Pager v-model:page="page" v-model:per="per" :pages="pages" :total="filtered.length" />
  </div>

  <div ref="mEl" class="modal fade" tabindex="-1"><div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable"><div class="modal-content" v-if="o">
    <div class="modal-header"><h5 class="mb-0">Đơn #{{ o.code }} <span class="pill ms-2" :class="ST[o.status][1]">{{ ST[o.status][0] }}</span></h5><button class="btn-close" data-bs-dismiss="modal"></button></div>
    <div class="modal-body"><div class="row g-3">
      <div class="col-md-7">
        <div class="small mb-2"><b>{{ o.name }}</b> · {{ o.phone }}<br />{{ o.address }}<span v-if="o.note"><br />Ghi chú: {{ o.note }}</span></div>
        <div v-for="i in o.items" :key="i.sku" class="d-flex justify-content-between py-2 border-bottom small"><span>{{ i.name }} ({{ i.size }}/{{ i.color }}) ×{{ i.qty }}<br /><span class="text-muted">{{ i.sku }}</span></span><b>{{ money(i.price * i.qty) }}</b></div>
        <div v-if="o.discount" class="small mt-2 d-flex justify-content-between"><span>Voucher {{ o.voucher }}</span><span>−{{ money(o.discount) }}</span></div>
        <div v-if="o.pointsUsed" class="small d-flex justify-content-between"><span>Dùng {{ o.pointsUsed }} điểm</span><span>−{{ money(o.pointsDiscount) }}</span></div>
        <div class="small d-flex justify-content-between"><span>Vận chuyển</span><span>{{ money(o.shippingFee) }}</span></div>
        <div class="d-flex justify-content-between fs-5 fw-bold"><span>Tổng</span><span class="text-danger">{{ money(o.total) }}</span></div>
        <div class="small mt-1">{{ o.payment === 'cod' ? 'COD' : 'Chuyển khoản QR' }} – <b :class="o.paid ? 'text-success' : 'text-warning'">{{ o.paid ? 'Đã thu tiền' : 'Chưa thu tiền' }}</b></div>
      </div>
      <div class="col-md-5"><b class="small">Lịch sử xử lý</b>
        <div class="mt-2"><div v-for="(e, i) in [...o.events].reverse()" :key="i" class="tl-step"><div class="tl-dot"></div><div class="small"><b>{{ ST[e.status][0] }}</b><div class="text-muted">{{ fdate(e.at) }}<span v-if="e.by"> · {{ e.by }}</span><span v-if="e.note"> · {{ e.note }}</span></div></div></div></div>
      </div>
    </div></div>
    <div class="modal-footer justify-content-between">
      <div class="d-flex gap-2">
        <button v-if="!o.paid && !closed()" class="btn btn-outline-success" @click="paid"><i class="bi bi-cash-coin me-1"></i>Đã nhận tiền</button>
        <button class="btn btn-outline-secondary" @click="printInvoice"><i class="bi bi-printer me-1"></i>In hóa đơn</button>
      </div>
      <div class="d-flex gap-2"><button v-for="s in NEXT[o.status]" :key="s" class="btn" :class="['cancelled', 'returned'].includes(s) ? 'btn-outline-danger' : 'btn-primary'" @click="move(s)">→ {{ ST[s][0] }}</button></div>
    </div>
  </div></div></div>
</template>
