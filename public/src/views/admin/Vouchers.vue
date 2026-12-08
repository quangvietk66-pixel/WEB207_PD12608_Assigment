<script setup>
import { ref, onMounted } from 'vue'
import { api, run, money } from '../../store.mjs'
const list = ref([]), blank = () => ({ code: '', description: '', type: 'percent', value: '', min_order: '', max_discount: '', usage_limit: '', min_points: '', expires: '' }), f = ref(blank()), show = ref(false)
const load = async () => (list.value = (await run(() => api('admin/vouchers'))) || [])
onMounted(load)
const save = async () => { if (await run(() => api('admin/vouchers', 'POST', { ...f.value, code: f.value.code.toUpperCase() }), 'Đã tạo voucher')) { f.value = blank(); show.value = false; load() } }
const tog = async v => { await run(() => api('admin/vouchers/' + v.id, 'PUT', { active: !v.active })); load() }
const del = async v => { if (confirm('Xóa voucher ' + v.code + '?')) { await run(() => api('admin/vouchers/' + v.id, 'DELETE'), 'Đã xóa'); load() } }
</script>
<template>
  <div class="page-head"><div><h1>Voucher</h1><div class="text-muted small">% hoặc số tiền, đơn tối thiểu, giới hạn lượt, điều kiện điểm VIP</div></div><button class="btn btn-primary" @click="show = !show"><i class="bi bi-plus-square me-1"></i>Tạo voucher</button></div>
  <div v-if="show" class="cardx p-3 mb-3"><div class="row g-2"><div class="col-md-3"><input v-model="f.code" class="form-control text-uppercase" placeholder="MÃ (VD: SALE20)" /></div><div class="col-md-5"><input v-model="f.description" class="form-control" placeholder="Mô tả" /></div><div class="col-md-2"><select v-model="f.type" class="form-select"><option value="percent">Giảm %</option><option value="fixed">Giảm tiền</option></select></div><div class="col-md-2"><input v-model="f.value" type="number" class="form-control" placeholder="Giá trị" /></div>
    <div class="col-md-2"><input v-model="f.min_order" type="number" class="form-control" placeholder="Đơn tối thiểu" /></div><div class="col-md-2"><input v-model="f.max_discount" type="number" class="form-control" placeholder="Giảm tối đa" /></div><div class="col-md-2"><input v-model="f.usage_limit" type="number" class="form-control" placeholder="Giới hạn lượt" /></div><div class="col-md-2"><input v-model="f.min_points" type="number" class="form-control" placeholder="Điểm VIP tối thiểu" /></div><div class="col-md-2"><input v-model="f.expires" type="date" class="form-control" /></div><div class="col-md-2"><button class="btn btn-primary w-100" @click="save">Lưu</button></div></div></div>
  <div class="cardx"><div class="table-responsive"><table class="table tablex"><thead><tr><th>Mã</th><th>Ưu đãi</th><th>Điều kiện</th><th>Đã dùng</th><th>Hạn</th><th>Bật</th><th></th></tr></thead><tbody>
    <tr v-for="v in list" :key="v.id"><td class="fw-bold">{{ v.code }}<div class="small text-muted fw-normal">{{ v.description }}</div></td><td>{{ v.type === 'percent' ? v.value + '%' : money(v.value) }}<div class="small text-muted" v-if="v.max_discount">tối đa {{ money(v.max_discount) }}</div></td><td class="small">Đơn ≥ {{ money(v.min_order) }}<span v-if="v.min_points"><br />≥ {{ v.min_points }} điểm</span></td><td>{{ v.used }}{{ v.usage_limit ? ' / ' + v.usage_limit : '' }}</td><td class="small">{{ v.expires || '—' }}</td>
      <td><div class="form-check form-switch"><input class="form-check-input" type="checkbox" :checked="v.active" @change="tog(v)" /></div></td><td class="text-end"><button class="btn btn-sm btn-light border text-danger" @click="del(v)"><i class="bi bi-trash"></i></button></td></tr></tbody></table></div></div>
</template>
