<script setup>
import { ref, computed, onMounted } from 'vue'
import { Modal } from 'bootstrap'
import { api, run, money, tier, fdate, ST, isAdmin } from '../../store.mjs'

const list = ref([]), q = ref(''), d = ref(null), mEl = ref(null)
let md
const load = async () => (list.value = (await run(() => api('admin/customers'))) || [])
onMounted(() => { md = new Modal(mEl.value); load() })
const rows = computed(() => list.value.filter(c => (c.name + c.username + c.phone + c.email).toLowerCase().includes(q.value.toLowerCase())))

async function detail(c) { d.value = await run(() => api('admin/customers/' + c.id)); if (d.value) md.show() }
async function lock(c) {
  if (!c.locked && !confirm(`Khóa tài khoản của ${c.name}? Khách sẽ bị đăng xuất và không thể đăng nhập.`)) return
  await run(() => api('admin/customers/' + c.id, 'PUT', { locked: !c.locked }), c.locked ? 'Đã mở khóa' : 'Đã khóa tài khoản'); load()
}
async function pts(c) {
  const n = parseInt(prompt(`Cộng/trừ điểm cho ${c.name} (VD: 50 hoặc -20):`) || '0')
  if (!n) return
  const reason = prompt('Lý do (tùy chọn):') || ''
  if (await run(() => api('admin/customers/' + c.id, 'PUT', { pointsDelta: n, reason }), 'Đã cập nhật điểm')) { load(); if (d.value?.customer.id === c.id) detail(c) }
}
</script>

<template>
  <div class="page-head"><div><h1>Khách hàng</h1><div class="text-muted small">Hạng thành viên theo điểm tích lũy · {{ list.length }} khách</div></div></div>
  <input v-model="q" class="form-control mb-3" style="max-width:380px" placeholder="Tên, tài khoản, SĐT..." />
  <div v-if="!isAdmin()" class="alert alert-info py-2 small">Bạn đang xem với quyền Nhân viên – chỉ Admin được khóa tài khoản và chỉnh điểm.</div>

  <div class="cardx"><div class="table-responsive"><table class="table tablex">
    <thead><tr><th>Khách hàng</th><th>Liên hệ</th><th>Đơn</th><th>Đã chi</th><th>Điểm / Hạng</th><th>Trạng thái</th><th class="text-end">Thao tác</th></tr></thead>
    <tbody>
      <tr v-for="c in rows" :key="c.id">
        <td><b>{{ c.name }}</b><div class="small text-muted">@{{ c.username }} · {{ fdate(c.createdAt).split(',')[0] }}</div></td>
        <td class="small">{{ c.phone }}<div class="text-muted">{{ c.email }}</div></td>
        <td>{{ c.orders }}</td><td class="fw-semibold">{{ money(c.spent) }}</td>
        <td>{{ c.points }}<div><span class="pill s0">{{ tier(c.points) }}</span></div></td>
        <td><span class="pill" :class="c.locked ? 's4' : 'ok'">{{ c.locked ? 'Đã khóa' : 'Hoạt động' }}</span></td>
        <td class="text-end text-nowrap">
          <button class="btn btn-sm btn-light border me-1" @click="detail(c)"><i class="bi bi-eye me-1"></i>Chi tiết</button>
          <template v-if="isAdmin()"><button class="btn btn-sm btn-light border me-1" @click="pts(c)">± Điểm</button><button class="btn btn-sm btn-light border" :class="c.locked ? '' : 'text-danger'" @click="lock(c)">{{ c.locked ? 'Mở khóa' : 'Khóa' }}</button></template>
        </td>
      </tr>
      <tr v-if="!rows.length"><td colspan="7" class="text-center text-muted py-5">Không có khách hàng</td></tr>
    </tbody>
  </table></div></div>

  <div ref="mEl" class="modal fade" tabindex="-1"><div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable"><div class="modal-content" v-if="d">
    <div class="modal-header"><h5 class="mb-0">{{ d.customer.name }} <span class="small text-muted">@{{ d.customer.username }}</span></h5><button class="btn-close" data-bs-dismiss="modal"></button></div>
    <div class="modal-body">
      <div class="row g-3 mb-3 small">
        <div class="col-md-6"><b>SĐT:</b> {{ d.customer.phone || '—' }}<br /><b>Email:</b> {{ d.customer.email || '—' }}<br /><b>Địa chỉ:</b> {{ d.customer.address || '—' }}</div>
        <div class="col-md-6"><b>Hạng:</b> {{ tier(d.customer.points) }} ({{ d.customer.points }} điểm)<br /><b>Số đơn:</b> {{ d.customer.orders }} · <b>Đã chi:</b> {{ money(d.customer.spent) }}<br /><b>Tham gia:</b> {{ fdate(d.customer.createdAt) }}</div>
      </div>
      <b class="small">Đơn hàng ({{ d.orders.length }})</b>
      <div v-if="!d.orders.length" class="small text-muted py-2">Chưa có đơn hàng.</div>
      <div v-for="o in d.orders" :key="o.id" class="d-flex justify-content-between align-items-center py-2 border-bottom small"><span><b>#{{ o.code }}</b> · {{ fdate(o.createdAt) }}</span><span><span class="pill me-2" :class="ST[o.status][1]">{{ ST[o.status][0] }}</span><b>{{ money(o.total) }}</b></span></div>
      <b class="small d-block mt-3">Lịch sử điểm</b>
      <div v-if="!d.pointsLog.length" class="small text-muted py-2">Chưa có biến động điểm.</div>
      <div v-for="(l, i) in d.pointsLog" :key="i" class="d-flex justify-content-between py-1 border-bottom small"><span>{{ l.reason }}<span v-if="l.order"> · #{{ l.order }}</span> <span class="text-muted">· {{ fdate(l.at) }}</span></span><b :class="l.delta > 0 ? 'text-success' : 'text-danger'">{{ l.delta > 0 ? '+' : '' }}{{ l.delta }}</b></div>
    </div>
  </div></div></div>
</template>
