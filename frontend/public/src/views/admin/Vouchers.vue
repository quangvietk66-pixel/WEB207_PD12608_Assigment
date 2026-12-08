<script setup>
import { ref, onMounted } from 'vue'
import { api, run, money } from '../../store.mjs'

const blank = () => ({ code: '', description: '', type: 'percent', value: '', min_order: '', max_discount: '', usage_limit: '', min_points: '', expires: '' })
const list = ref([]), f = ref(blank()), show = ref(false), editId = ref(null)
const load = async () => (list.value = (await run(() => api('admin/vouchers'))) || [])
onMounted(load)

const newOne = () => { f.value = blank(); editId.value = null; show.value = !show.value }
const edit = v => { f.value = { ...v, max_discount: v.max_discount || '', usage_limit: v.usage_limit || '', expires: v.expires || '' }; editId.value = v.id; show.value = true; window.scrollTo({ top: 0, behavior: 'smooth' }) }
async function save() {
  const body = { ...f.value, code: f.value.code.toUpperCase() }
  const r = await run(() => api('admin/vouchers' + (editId.value ? '/' + editId.value : ''), editId.value ? 'PUT' : 'POST', body), editId.value ? 'Đã cập nhật voucher' : 'Đã tạo voucher')
  if (r) { f.value = blank(); editId.value = null; show.value = false; load() }
}
const tog = async v => { await run(() => api('admin/vouchers/' + v.id, 'PUT', { active: !v.active })); load() }
const del = async v => { if (confirm('Xóa voucher ' + v.code + '?')) { await run(() => api('admin/vouchers/' + v.id, 'DELETE'), 'Đã xóa'); load() } }
const expired = v => v.expires && new Date(v.expires + 'T23:59:59') < new Date()
</script>

<template>
  <div class="page-head">
    <div><h1>Voucher</h1><div class="text-muted small">% hoặc số tiền, đơn tối thiểu, giới hạn lượt, điều kiện điểm thưởng</div></div>
    <button class="btn btn-primary" @click="newOne"><i class="bi bi-plus-square me-1"></i>Tạo voucher</button>
  </div>

  <div v-if="show" class="cardx p-3 mb-3">
    <div class="fw-bold mb-2">{{ editId ? 'Sửa voucher ' + f.code : 'Voucher mới' }}</div>
    <div class="row g-2">
      <div class="col-md-3"><label class="small">Mã *</label><input v-model="f.code" class="form-control text-uppercase" placeholder="VD: SALE20" :disabled="!!editId" /></div>
      <div class="col-md-5"><label class="small">Mô tả</label><input v-model="f.description" class="form-control" placeholder="Hiển thị cho khách" /></div>
      <div class="col-md-2"><label class="small">Loại</label><select v-model="f.type" class="form-select"><option value="percent">Giảm %</option><option value="fixed">Giảm tiền</option></select></div>
      <div class="col-md-2"><label class="small">Giá trị *</label><input v-model="f.value" type="number" min="1" class="form-control" /></div>
      <div class="col-md-2"><label class="small">Đơn tối thiểu</label><input v-model="f.min_order" type="number" min="0" class="form-control" /></div>
      <div class="col-md-2"><label class="small">Giảm tối đa</label><input v-model="f.max_discount" type="number" min="0" class="form-control" /></div>
      <div class="col-md-2"><label class="small">Giới hạn lượt</label><input v-model="f.usage_limit" type="number" min="0" class="form-control" /></div>
      <div class="col-md-2"><label class="small">Điểm tối thiểu</label><input v-model="f.min_points" type="number" min="0" class="form-control" /></div>
      <div class="col-md-2"><label class="small">Hạn dùng</label><input v-model="f.expires" type="date" class="form-control" /></div>
      <div class="col-md-2 d-flex align-items-end gap-2"><button class="btn btn-primary flex-grow-1" @click="save">Lưu</button><button class="btn btn-light border" @click="show = false">Hủy</button></div>
    </div>
  </div>

  <div class="cardx"><div class="table-responsive"><table class="table tablex">
    <thead><tr><th>Mã</th><th>Ưu đãi</th><th>Điều kiện</th><th>Đã dùng</th><th>Hạn</th><th>Bật</th><th></th></tr></thead>
    <tbody>
      <tr v-for="v in list" :key="v.id">
        <td class="fw-bold">{{ v.code }}<div class="small text-muted fw-normal">{{ v.description }}</div></td>
        <td>{{ v.type === 'percent' ? v.value + '%' : money(v.value) }}<div v-if="v.max_discount" class="small text-muted">tối đa {{ money(v.max_discount) }}</div></td>
        <td class="small">Đơn ≥ {{ money(v.min_order) }}<span v-if="v.min_points"><br />≥ {{ v.min_points }} điểm</span></td>
        <td>{{ v.used }}{{ v.usage_limit ? ' / ' + v.usage_limit : '' }}</td>
        <td class="small">{{ v.expires || '—' }}<span v-if="expired(v)" class="pill s4 ms-1">Hết hạn</span></td>
        <td><div class="form-check form-switch"><input class="form-check-input" type="checkbox" :checked="v.active" @change="tog(v)" /></div></td>
        <td class="text-end text-nowrap"><button class="btn btn-sm btn-light border me-1" @click="edit(v)"><i class="bi bi-pencil"></i></button><button class="btn btn-sm btn-light border text-danger" @click="del(v)"><i class="bi bi-trash"></i></button></td>
      </tr>
      <tr v-if="!list.length"><td colspan="7" class="text-center text-muted py-5">Chưa có voucher</td></tr>
    </tbody>
  </table></div></div>
</template>
