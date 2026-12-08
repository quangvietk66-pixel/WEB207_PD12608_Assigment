<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { Modal } from 'bootstrap'
import { store, api, run, money, fdate, ST, NEXT, loadCatalog } from '../../store.mjs'
import Pager from '../../components/Pager.vue'
const list = ref([]), st = ref(''), q = ref(''), page = ref(1), per = ref(8), o = ref(null), mEl = ref(null); let md
const load = async () => (list.value = (await run(() => api('admin/orders'))) || [])
onMounted(() => { md = new Modal(mEl.value); load() })
const filtered = computed(() => list.value.filter(x => (!st.value || x.status === st.value) && (x.code + x.name + x.phone).toLowerCase().includes(q.value.toLowerCase())))
const pages = computed(() => Math.max(1, Math.ceil(filtered.value.length / per.value)))
const rows = computed(() => filtered.value.slice((page.value - 1) * per.value, page.value * per.value))
watch([st, q, per], () => (page.value = 1))
const count = s => list.value.filter(x => x.status === s).length
const show = x => { o.value = x; md.show() }
async function move(s) { const note = s === 'cancelled' || s === 'returned' ? prompt('Lý do (tùy chọn):') || '' : ''; const r = await run(() => api(`admin/orders/${o.value.id}/status`, 'PUT', { status: s, note }), 'Đã cập nhật: ' + ST[s][0]); if (r) { Object.assign(o.value, r); await load(); loadCatalog() } }
async function paid() { const r = await run(() => api(`admin/orders/${o.value.id}/paid`, 'PUT'), 'Đã ghi nhận thanh toán'); if (r) { Object.assign(o.value, r); load() } }
</script>
<template>
  <div class="page-head"><div><h1>Đơn hàng</h1><div class="text-muted small">Xác nhận → Đóng gói → Đang giao → Hoàn thành (hoặc Hủy / Đổi trả)</div></div></div>
  <div class="d-flex gap-2 flex-wrap mb-3"><button class="btn btn-sm rounded-pill" :class="!st ? 'btn-dark' : 'btn-light border'" @click="st = ''">Tất cả ({{ list.length }})</button><button v-for="(v, k) in ST" :key="k" class="btn btn-sm rounded-pill" :class="st === k ? 'btn-dark' : 'btn-light border'" @click="st = k">{{ v[0] }} ({{ count(k) }})</button></div>
  <input v-model="q" class="form-control mb-3" style="max-width:380px" placeholder="Mã đơn, tên, SĐT..." />
  <div class="cardx"><div class="table-responsive"><table class="table tablex"><thead><tr><th>Mã</th><th>Khách</th><th>Ngày</th><th>Tổng</th><th>Thanh toán</th><th>Trạng thái</th><th></th></tr></thead><tbody>
    <tr v-for="x in rows" :key="x.id"><td class="fw-bold">#{{ x.code }}</td><td>{{ x.name }}<div class="small text-muted">{{ x.phone }}</div></td><td class="small">{{ fdate(x.createdAt) }}</td><td class="fw-semibold">{{ money(x.total) }}</td><td><span class="pill" :class="x.paid ? 'ok' : 'off'">{{ x.payment.toUpperCase() }} · {{ x.paid ? 'Đã thu' : 'Chưa thu' }}</span></td><td><span class="pill" :class="ST[x.status][1]">{{ ST[x.status][0] }}</span></td><td class="text-end"><button class="btn btn-sm btn-light border" @click="show(x)"><i class="bi bi-eye me-1"></i>Chi tiết</button></td></tr>
    <tr v-if="!rows.length"><td colspan="7" class="text-center text-muted py-5">Không có đơn hàng</td></tr></tbody></table></div><Pager v-model:page="page" v-model:per="per" :pages="pages" :total="filtered.length" /></div>
  <div ref="mEl" class="modal fade" tabindex="-1"><div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable"><div class="modal-content" v-if="o">
    <div class="modal-header"><h5 class="mb-0">Đơn #{{ o.code }} <span class="pill ms-2" :class="ST[o.status][1]">{{ ST[o.status][0] }}</span></h5><button class="btn-close" data-bs-dismiss="modal"></button></div>
    <div class="modal-body"><div class="row g-3"><div class="col-md-7"><div class="small mb-2"><b>{{ o.name }}</b> · {{ o.phone }}<br />{{ o.address }}<span v-if="o.note"><br />Ghi chú: {{ o.note }}</span></div>
      <div v-for="i in o.items" :key="i.sku" class="d-flex justify-content-between py-2 border-bottom small"><span>{{ i.name }} ({{ i.size }}/{{ i.color }}) ×{{ i.qty }}<br /><span class="text-muted">{{ i.sku }}</span></span><b>{{ money(i.price * i.qty) }}</b></div>
      <div class="small mt-2 d-flex justify-content-between"><span>Giảm giá {{ o.voucher }}</span><span>−{{ money(o.discount) }}</span></div><div class="small d-flex justify-content-between"><span>Vận chuyển</span><span>{{ money(o.shippingFee) }}</span></div><div class="d-flex justify-content-between fs-5 fw-bold"><span>Tổng</span><span class="text-danger">{{ money(o.total) }}</span></div></div>
      <div class="col-md-5"><b class="small">Lịch sử xử lý</b><div class="mt-2"><div v-for="(e, i) in [...o.events].reverse()" :key="i" class="tl-step"><div class="tl-dot"></div><div class="small"><b>{{ ST[e.status][0] }}</b><div class="text-muted">{{ fdate(e.at) }}<span v-if="e.note"> · {{ e.note }}</span></div></div></div></div></div></div></div>
    <div class="modal-footer justify-content-between"><button v-if="!o.paid && !['cancelled', 'returned'].includes(o.status)" class="btn btn-outline-success" @click="paid"><i class="bi bi-cash-coin me-1"></i>Đã nhận tiền</button><span v-else></span>
      <div class="d-flex gap-2"><button v-for="s in NEXT[o.status]" :key="s" class="btn" :class="['cancelled', 'returned'].includes(s) ? 'btn-outline-danger' : 'btn-primary'" @click="move(s)">→ {{ ST[s][0] }}</button></div></div></div></div></div>
</template>
