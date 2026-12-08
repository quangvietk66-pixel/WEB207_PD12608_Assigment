<script setup>
import { ref, computed, onMounted } from 'vue'
import { store, api, run, money, tier, fdate } from '../../store.mjs'
const list = ref([]), q = ref('')
const load = async () => (list.value = (await run(() => api('admin/customers'))) || [])
onMounted(load)
const rows = computed(() => list.value.filter(c => (c.name + c.username + c.phone + c.email).toLowerCase().includes(q.value.toLowerCase())))
const lock = async c => { await run(() => api('admin/customers/' + c.id, 'PUT', { locked: !c.locked }), c.locked ? 'Đã mở khóa' : 'Đã khóa tài khoản'); load() }
const pts = async c => { const n = parseInt(prompt(`Cộng/trừ điểm cho ${c.name} (VD: 50 hoặc -20):`) || '0'); if (n) { await run(() => api('admin/customers/' + c.id, 'PUT', { pointsDelta: n }), 'Đã cập nhật điểm'); load() } }
</script>
<template>
  <div class="page-head"><div><h1>Khách hàng</h1><div class="text-muted small">Hạng VIP theo điểm tích lũy (1 điểm / 10.000₫)</div></div></div>
  <input v-model="q" class="form-control mb-3" style="max-width:380px" placeholder="Tên, tài khoản, SĐT..." />
  <div class="cardx"><div class="table-responsive"><table class="table tablex"><thead><tr><th>Khách hàng</th><th>Liên hệ</th><th>Đơn</th><th>Đã chi</th><th>Điểm / Hạng</th><th>Trạng thái</th><th class="text-end">Thao tác</th></tr></thead><tbody>
    <tr v-for="c in rows" :key="c.id"><td><b>{{ c.name }}</b><div class="small text-muted">@{{ c.username }} · {{ fdate(c.createdAt).split(',')[0] }}</div></td><td class="small">{{ c.phone }}<div class="text-muted">{{ c.email }}</div></td><td>{{ c.orders }}</td><td class="fw-semibold">{{ money(c.spent) }}</td><td>{{ c.points }}<div><span class="pill s0">{{ tier(c.points) }}</span></div></td><td><span class="pill" :class="c.locked ? 's4' : 'ok'">{{ c.locked ? 'Đã khóa' : 'Hoạt động' }}</span></td>
      <td class="text-end text-nowrap"><template v-if="store.user.role === 'admin'"><button class="btn btn-sm btn-light border me-1" @click="pts(c)">± Điểm</button><button class="btn btn-sm btn-light border" :class="c.locked ? '' : 'text-danger'" @click="lock(c)">{{ c.locked ? 'Mở khóa' : 'Khóa' }}</button></template><span v-else class="small text-muted">Chỉ Admin</span></td></tr></tbody></table></div></div>
</template>
