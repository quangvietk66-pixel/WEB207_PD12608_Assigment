<script setup>
import { ref, onMounted } from 'vue'
import { Offcanvas } from 'bootstrap'
import { api, run, loadCatalog, isAdmin } from '../../store.mjs'

const list = ref([]), ocEl = ref(null), f = ref(null)
let oc
const load = async () => (list.value = (await run(() => api('admin/categories'))) || [])
onMounted(() => { oc = new Offcanvas(ocEl.value); load() })

const blank = () => ({ name: '', icon: '🎭', description: '', size_chart: { headers: ['Size', 'Chiều cao (cm)', 'Cân nặng (kg)'], rows: [['S', '', ''], ['M', '', ''], ['L', '', '']] } })
const open = c => { f.value = c ? JSON.parse(JSON.stringify(c)) : blank(); oc.show() }
const sc = () => f.value.size_chart
const addCol = () => { if (sc().headers.length >= 8) return; sc().headers.push('Cột mới'); sc().rows.forEach(r => r.push('')) }
const delCol = i => { sc().headers.splice(i, 1); sc().rows.forEach(r => r.splice(i, 1)) }
const addRow = () => sc().rows.push(sc().headers.map(() => ''))

async function save() {
  const r = await run(() => api('admin/categories' + (f.value.id ? '/' + f.value.id : ''), f.value.id ? 'PUT' : 'POST', f.value), 'Đã lưu danh mục')
  if (r) { oc.hide(); await load(); loadCatalog() }
}
async function del(c) {
  if (confirm(`Xóa danh mục "${c.name}"?`) && await run(() => api('admin/categories/' + c.id, 'DELETE'), 'Đã xóa danh mục')) { await load(); loadCatalog() }
}
</script>

<template>
  <div class="page-head">
    <div><h1>Danh mục</h1><div class="text-muted small">Nhóm sản phẩm & bảng size hiển thị ở trang chi tiết sản phẩm</div></div>
    <button v-if="isAdmin()" class="btn btn-primary" @click="open()"><i class="bi bi-plus-square me-1"></i>Thêm danh mục</button>
  </div>
  <div v-if="!isAdmin()" class="alert alert-info py-2 small">Bạn đang xem với quyền Nhân viên – chỉ Admin được thêm, sửa, xóa danh mục.</div>

  <div class="cardx"><div class="table-responsive"><table class="table tablex">
    <thead><tr><th>Danh mục</th><th>Mô tả</th><th>Bảng size</th><th>Sản phẩm</th><th class="text-end">Thao tác</th></tr></thead>
    <tbody>
      <tr v-for="c in list" :key="c.id">
        <td><span class="fs-4 me-2">{{ c.icon }}</span><b>{{ c.name }}</b><div class="small text-muted">{{ c.slug }}</div></td>
        <td class="small">{{ c.description }}</td>
        <td class="small">{{ c.size_chart.rows.length }} dòng · {{ c.size_chart.headers.length }} cột</td>
        <td><span class="pill ok">{{ c.products }}</span></td>
        <td class="text-end text-nowrap"><template v-if="isAdmin()"><button class="btn btn-sm btn-light border me-1" @click="open(c)"><i class="bi bi-pencil"></i></button><button class="btn btn-sm btn-light border text-danger" @click="del(c)"><i class="bi bi-trash"></i></button></template></td>
      </tr>
    </tbody>
  </table></div></div>

  <div ref="ocEl" class="offcanvas offcanvas-end" style="--bs-offcanvas-width:620px" tabindex="-1">
    <div class="offcanvas-header border-bottom"><h5 class="mb-0">{{ f?.id ? 'Sửa danh mục' : 'Thêm danh mục' }}</h5><button class="btn-close" data-bs-dismiss="offcanvas"></button></div>
    <div v-if="f" class="offcanvas-body">
      <div class="row g-2 mb-2"><div class="col-9"><label class="form-label fw-semibold">Tên danh mục *</label><input v-model="f.name" class="form-control" /></div><div class="col-3"><label class="form-label fw-semibold">Biểu tượng</label><input v-model="f.icon" class="form-control text-center" maxlength="4" /></div></div>
      <label class="form-label fw-semibold">Mô tả</label><input v-model="f.description" class="form-control mb-3" />

      <div class="d-flex justify-content-between align-items-center mb-1"><b>Bảng size</b><div><button class="btn btn-sm btn-light border me-1" @click="addCol">+ Cột</button><button class="btn btn-sm btn-light border" @click="addRow">+ Dòng</button></div></div>
      <div class="table-responsive"><table class="table table-sm align-middle">
        <thead><tr><th v-for="(h, i) in f.size_chart.headers" :key="i" style="min-width:110px"><div class="input-group input-group-sm"><input v-model="f.size_chart.headers[i]" class="form-control fw-bold" /><button class="btn btn-outline-secondary" :disabled="f.size_chart.headers.length < 2" @click="delCol(i)">×</button></div></th><th></th></tr></thead>
        <tbody><tr v-for="(r, ri) in f.size_chart.rows" :key="ri"><td v-for="(c, ci) in r" :key="ci"><input v-model="f.size_chart.rows[ri][ci]" class="form-control form-control-sm" /></td><td><button class="btn btn-sm text-danger" @click="f.size_chart.rows.splice(ri, 1)"><i class="bi bi-x-lg"></i></button></td></tr></tbody>
      </table></div>
    </div>
    <div class="offcanvas-footer"><button class="btn btn-light border" data-bs-dismiss="offcanvas">Hủy</button><button class="btn btn-primary" @click="save">Lưu</button></div>
  </div>
</template>
