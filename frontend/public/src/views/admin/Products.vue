<script setup>
import { ref, computed, onMounted } from 'vue'
import { Offcanvas } from 'bootstrap'
import { store, api, run, money, loadCatalog, uploadImage, toast, isAdmin } from '../../store.mjs'

const list = ref([]), q = ref(''), cat = ref(''), lowOnly = ref(false), ocEl = ref(null), f = ref(null), up = ref(false)
let oc
const imgs = Array.from({ length: 20 }, (_, i) => `/images/product-${String(i + 1).padStart(2, '0')}.svg`)
const load = async () => (list.value = (await run(() => api('admin/products'))) || [])
onMounted(() => { oc = new Offcanvas(ocEl.value); load() })

const stock = p => p.variants.reduce((t, v) => t + v.stock, 0)
const low = p => p.variants.some(v => v.stock <= 3)
const rows = computed(() => list.value.filter(p => p.name.toLowerCase().includes(q.value.toLowerCase()) && (!cat.value || p.category_id === +cat.value) && (!lowOnly.value || low(p))))
const blank = () => ({ name: '', description: '', material: '', price: '', old_price: '', badge: '', category_id: '', image: imgs[0], active: true, variants: [{ size: 'M', color: 'Đen', color_hex: '#222222', stock: 10 }] })

const open = p => { f.value = p ? JSON.parse(JSON.stringify(p)) : blank(); oc.show() }
const clone = p => { const c = JSON.parse(JSON.stringify(p)); delete c.id; c.name += ' (bản sao)'; c.variants.forEach(v => delete v.sku); f.value = c; oc.show() }

async function save() {
  const r = await run(() => api('admin/products' + (f.value.id ? '/' + f.value.id : ''), f.value.id ? 'PUT' : 'POST', f.value), 'Đã lưu sản phẩm')
  if (r) { oc.hide(); await load(); loadCatalog() }
}
async function del(p) {
  if (confirm(`Xóa vĩnh viễn "${p.name}"?\n(Đơn hàng cũ vẫn giữ nguyên. Nếu chỉ muốn ngừng bán, hãy tắt công tắc "Hiển thị".)`) && await run(() => api('admin/products/' + p.id, 'DELETE'), 'Đã xóa sản phẩm')) { await load(); loadCatalog() }
}
async function toggle(p) { p.active = !p.active; await run(() => api('admin/products/' + p.id, 'PUT', p), p.active ? 'Đã hiện sản phẩm' : 'Đã ẩn sản phẩm'); loadCatalog() }
async function pick(e) {
  const file = e.target.files[0]; e.target.value = ''
  up.value = true
  try { f.value.image = await uploadImage(file); toast('Đã tải ảnh lên') } catch (err) { toast(err.message, 'danger') }
  up.value = false
}
</script>

<template>
  <div class="page-head">
    <div><h1>Sản phẩm & tồn kho</h1><div class="text-muted small">Biến thể size/màu có SKU và tồn kho riêng · {{ list.length }} sản phẩm</div></div>
    <button class="btn btn-primary" @click="open()"><i class="bi bi-plus-square me-1"></i>Thêm sản phẩm</button>
  </div>
  <div class="row g-2 mb-3 align-items-center">
    <div class="col-md-5"><input v-model="q" class="form-control" placeholder="Tìm sản phẩm..." /></div>
    <div class="col-md-3"><select v-model="cat" class="form-select"><option value="">Mọi danh mục</option><option v-for="c in store.cats" :key="c.id" :value="c.id">{{ c.name }}</option></select></div>
    <div class="col-md-4"><div class="form-check"><input id="low" v-model="lowOnly" type="checkbox" class="form-check-input" /><label for="low" class="form-check-label">Chỉ sản phẩm sắp hết hàng</label></div></div>
  </div>

  <div class="cardx"><div class="table-responsive"><table class="table tablex">
    <thead><tr><th>Sản phẩm</th><th>Danh mục</th><th>Giá</th><th>Biến thể</th><th>Tồn kho</th><th>Hiển thị</th><th class="text-end">Thao tác</th></tr></thead>
    <tbody>
      <tr v-for="p in rows" :key="p.id" :class="{ 'row-off': !p.active }">
        <td><div class="d-flex align-items-center gap-3"><img :src="p.image" :alt="p.name" class="thumb-sm" /><div><b>{{ p.name }}</b><div class="small text-muted">Đã bán {{ p.sold_count }}</div></div></div></td>
        <td>{{ store.cats.find(c => c.id === p.category_id)?.name }}</td>
        <td class="fw-semibold">{{ money(p.price) }}</td>
        <td>{{ p.variants.length }}</td>
        <td><span class="pill" :class="stock(p) === 0 ? 's4' : low(p) ? 's0' : 'ok'">{{ stock(p) }}{{ low(p) && stock(p) > 0 ? ' · sắp hết' : '' }}</span></td>
        <td><div class="form-check form-switch"><input class="form-check-input" type="checkbox" :checked="p.active" @change="toggle(p)" /></div></td>
        <td class="text-end text-nowrap">
          <button class="btn btn-sm btn-light border me-1" title="Sửa" @click="open(p)"><i class="bi bi-pencil"></i></button>
          <button class="btn btn-sm btn-light border me-1" title="Nhân bản" @click="clone(p)"><i class="bi bi-files"></i></button>
          <button v-if="isAdmin()" class="btn btn-sm btn-light border text-danger" title="Xóa" @click="del(p)"><i class="bi bi-trash"></i></button>
        </td>
      </tr>
      <tr v-if="!rows.length"><td colspan="7" class="text-center text-muted py-5">Không có sản phẩm</td></tr>
    </tbody>
  </table></div></div>

  <div ref="ocEl" class="offcanvas offcanvas-end" style="--bs-offcanvas-width:580px" tabindex="-1">
    <div class="offcanvas-header border-bottom"><h5 class="mb-0">{{ f?.id ? 'Sửa sản phẩm' : 'Thêm sản phẩm' }}</h5><button class="btn-close" data-bs-dismiss="offcanvas"></button></div>
    <div v-if="f" class="offcanvas-body">
      <label class="form-label fw-semibold">Tên *</label><input v-model="f.name" class="form-control mb-2" />
      <label class="form-label fw-semibold">Mô tả</label><textarea v-model="f.description" rows="2" class="form-control mb-2"></textarea>
      <label class="form-label fw-semibold">Chất liệu</label><input v-model="f.material" class="form-control mb-2" />
      <div class="row g-2 mb-2">
        <div class="col-4"><label class="form-label fw-semibold">Giá bán *</label><input v-model="f.price" type="number" min="0" class="form-control" /></div>
        <div class="col-4"><label class="form-label fw-semibold">Giá gốc</label><input v-model="f.old_price" type="number" min="0" class="form-control" /></div>
        <div class="col-4"><label class="form-label fw-semibold">Nhãn</label><input v-model="f.badge" class="form-control" placeholder="HOT" /></div>
      </div>
      <div class="mb-2"><label class="form-label fw-semibold">Danh mục *</label><select v-model="f.category_id" class="form-select"><option value="">Chọn danh mục</option><option v-for="c in store.cats" :key="c.id" :value="c.id">{{ c.icon }} {{ c.name }}</option></select></div>

      <label class="form-label fw-semibold">Ảnh sản phẩm</label>
      <div class="d-flex gap-3 align-items-start mb-3">
        <img :src="f.image" alt="Ảnh sản phẩm" style="width:96px;height:96px;object-fit:cover;border-radius:12px;border:1px solid var(--line)" />
        <div class="flex-grow-1">
          <select v-model="f.image" class="form-select form-select-sm mb-2"><option v-if="!imgs.includes(f.image)" :value="f.image">Ảnh đã tải lên</option><option v-for="i in imgs" :key="i" :value="i">Ảnh mẫu: {{ i.split('/').pop() }}</option></select>
          <label class="btn btn-sm btn-outline-primary mb-0" :class="{ disabled: up }"><i class="bi bi-upload me-1"></i>{{ up ? 'Đang tải...' : 'Tải ảnh từ máy' }}<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden @change="pick" /></label>
          <div class="small text-muted mt-1">PNG, JPG, WEBP, GIF · tối đa 2MB</div>
        </div>
      </div>

      <div class="d-flex justify-content-between align-items-center mb-1"><b>Biến thể (size · màu · tồn kho)</b><button class="btn btn-sm btn-light border" @click="f.variants.push({ size: 'M', color: '', color_hex: '#b9a5ec', stock: 10 })">+ Thêm</button></div>
      <div v-for="(v, i) in f.variants" :key="i" class="d-flex gap-1 mb-1 align-items-center">
        <input v-model="v.size" class="form-control form-control-sm" style="width:64px" placeholder="Size" />
        <input v-model="v.color" class="form-control form-control-sm" placeholder="Màu" />
        <input v-model="v.color_hex" type="color" class="form-control form-control-color form-control-sm" />
        <input v-model.number="v.stock" type="number" min="0" class="form-control form-control-sm" style="width:80px" title="Tồn kho" />
        <button class="btn btn-sm text-danger" :disabled="f.variants.length < 2" @click="f.variants.splice(i, 1)"><i class="bi bi-x-lg"></i></button>
      </div>
      <div class="form-check form-switch mt-3"><input id="act" v-model="f.active" type="checkbox" class="form-check-input" /><label for="act" class="form-check-label">Hiển thị trên cửa hàng</label></div>
    </div>
    <div class="offcanvas-footer"><button class="btn btn-light border" data-bs-dismiss="offcanvas">Hủy</button><button class="btn btn-primary" @click="save">Lưu</button></div>
  </div>
</template>
