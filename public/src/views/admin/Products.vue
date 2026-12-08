<script setup>
import { ref, computed, onMounted } from 'vue'
import { Offcanvas } from 'bootstrap'
import { store, api, run, money, loadCatalog } from '../../store.mjs'
const list = ref([]), q = ref(''), cat = ref(''), ocEl = ref(null), f = ref(null); let oc
const imgs = Array.from({ length: 20 }, (_, i) => `/images/product-${String(i + 1).padStart(2, '0')}.svg`)
const load = async () => (list.value = (await run(() => api('admin/products'))) || [])
onMounted(() => { oc = new Offcanvas(ocEl.value); load() })
const rows = computed(() => list.value.filter(p => p.name.toLowerCase().includes(q.value.toLowerCase()) && (!cat.value || p.category_id === +cat.value)))
const stock = p => p.variants.reduce((t, v) => t + v.stock, 0)
const blank = () => ({ name: '', description: '', material: '', price: '', old_price: '', badge: '', category_id: '', image: imgs[0], active: true, variants: [{ size: 'M', color: 'Đen', color_hex: '#222222', stock: 10 }] })
const open = p => { f.value = p ? JSON.parse(JSON.stringify(p)) : blank(); oc.show() }
async function save() {
  const r = await run(() => api('admin/products' + (f.value.id ? '/' + f.value.id : ''), f.value.id ? 'PUT' : 'POST', f.value), 'Đã lưu sản phẩm')
  if (r) { oc.hide(); await load(); loadCatalog() }
}
async function del(p) { if (confirm(`Xóa "${p.name}"?`) && await run(() => api('admin/products/' + p.id, 'DELETE'), 'Đã xóa')) { await load(); loadCatalog() } }
async function toggle(p) { p.active = !p.active; await run(() => api('admin/products/' + p.id, 'PUT', p)); loadCatalog() }
</script>
<template>
  <div class="page-head"><div><h1>Sản phẩm & tồn kho</h1><div class="text-muted small">Biến thể size/màu có SKU và tồn kho riêng</div></div><button class="btn btn-primary" @click="open()"><i class="bi bi-plus-square me-1"></i>Thêm sản phẩm</button></div>
  <div class="row g-2 mb-3"><div class="col-md-6"><input v-model="q" class="form-control" placeholder="Tìm sản phẩm..." /></div><div class="col-md-3"><select v-model="cat" class="form-select"><option value="">Mọi danh mục</option><option v-for="c in store.cats" :key="c.id" :value="c.id">{{ c.name }}</option></select></div></div>
  <div class="cardx"><div class="table-responsive"><table class="table tablex"><thead><tr><th>Sản phẩm</th><th>Danh mục</th><th>Giá</th><th>Biến thể</th><th>Tồn kho</th><th>Hiển thị</th><th class="text-end">Thao tác</th></tr></thead><tbody>
    <tr v-for="p in rows" :key="p.id"><td><div class="d-flex align-items-center gap-3"><img :src="p.image" style="width:44px;height:44px;border-radius:10px;object-fit:cover" /><b>{{ p.name }}</b></div></td><td>{{ store.cats.find(c => c.id === p.category_id)?.name }}</td><td class="fw-semibold">{{ money(p.price) }}</td><td>{{ p.variants.length }}</td>
      <td><span class="pill" :class="stock(p) === 0 ? 's4' : p.variants.some(v => v.stock <= 3) ? 's0' : 'ok'">{{ stock(p) }}{{ p.variants.some(v => v.stock <= 3) ? ' · sắp hết' : '' }}</span></td>
      <td><div class="form-check form-switch"><input class="form-check-input" type="checkbox" :checked="p.active" @change="toggle(p)" /></div></td>
      <td class="text-end text-nowrap"><button class="btn btn-sm btn-light border me-1" @click="open(p)"><i class="bi bi-pencil"></i></button><button v-if="store.user.role === 'admin'" class="btn btn-sm btn-light border text-danger" @click="del(p)"><i class="bi bi-trash"></i></button></td></tr></tbody></table></div></div>
  <div ref="ocEl" class="offcanvas offcanvas-end" style="--bs-offcanvas-width:560px" tabindex="-1"><div class="offcanvas-header border-bottom"><h5 class="mb-0">{{ f?.id ? 'Sửa sản phẩm' : 'Thêm sản phẩm' }}</h5><button class="btn-close" data-bs-dismiss="offcanvas"></button></div>
    <div v-if="f" class="offcanvas-body"><label class="form-label fw-semibold">Tên *</label><input v-model="f.name" class="form-control mb-2" />
      <label class="form-label fw-semibold">Mô tả</label><textarea v-model="f.description" rows="2" class="form-control mb-2"></textarea><label class="form-label fw-semibold">Chất liệu</label><input v-model="f.material" class="form-control mb-2" />
      <div class="row g-2 mb-2"><div class="col-4"><label class="form-label fw-semibold">Giá *</label><input v-model="f.price" type="number" class="form-control" /></div><div class="col-4"><label class="form-label fw-semibold">Giá gốc</label><input v-model="f.old_price" type="number" class="form-control" /></div><div class="col-4"><label class="form-label fw-semibold">Nhãn</label><input v-model="f.badge" class="form-control" placeholder="HOT" /></div></div>
      <div class="row g-2 mb-2"><div class="col-6"><label class="form-label fw-semibold">Danh mục *</label><select v-model="f.category_id" class="form-select"><option value="">Chọn</option><option v-for="c in store.cats" :key="c.id" :value="c.id">{{ c.name }}</option></select></div><div class="col-6"><label class="form-label fw-semibold">Ảnh</label><select v-model="f.image" class="form-select"><option v-for="i in imgs" :key="i" :value="i">{{ i.split('/').pop() }}</option></select></div></div>
      <img :src="f.image" style="height:90px;border-radius:12px" class="mb-3" />
      <div class="d-flex justify-content-between align-items-center mb-1"><b>Biến thể (size · màu · tồn kho)</b><button class="btn btn-sm btn-light border" @click="f.variants.push({ size: 'M', color: '', color_hex: '#b9a5ec', stock: 10 })">+ Thêm</button></div>
      <div v-for="(v, i) in f.variants" :key="i" class="d-flex gap-1 mb-1"><input v-model="v.size" class="form-control form-control-sm" style="width:64px" placeholder="Size" /><input v-model="v.color" class="form-control form-control-sm" placeholder="Màu" /><input v-model="v.color_hex" type="color" class="form-control form-control-color form-control-sm" /><input v-model.number="v.stock" type="number" min="0" class="form-control form-control-sm" style="width:80px" /><button class="btn btn-sm text-danger" @click="f.variants.splice(i, 1)"><i class="bi bi-x-lg"></i></button></div></div>
    <div class="offcanvas-footer"><button class="btn btn-light border" data-bs-dismiss="offcanvas">Hủy</button><button class="btn btn-primary" @click="save">Lưu</button></div></div>
</template>
