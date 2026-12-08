<script setup>
import { ref, onMounted } from 'vue'
import { Offcanvas } from 'bootstrap'
import { store, api, run, fdate } from '../../store.mjs'

const list = ref([]), ocEl = ref(null), f = ref(null)
let oc
const load = async () => (list.value = (await run(() => api('admin/staff'))) || [])
onMounted(() => { oc = new Offcanvas(ocEl.value); load() })

const ROLE = { admin: ['Admin', 's2'], staff: ['Nhân viên', 's1'] }
const me = u => u.id === store.user.id
const open = u => { f.value = u ? { ...u, password: '' } : { username: '', name: '', email: '', phone: '', role: 'staff', password: '' }; oc.show() }
async function save() {
  const b = { ...f.value }
  if (b.id && !b.password) delete b.password
  const r = await run(() => api('admin/staff' + (b.id ? '/' + b.id : ''), b.id ? 'PUT' : 'POST', b), b.id ? 'Đã cập nhật tài khoản' : 'Đã tạo tài khoản')
  if (r) { oc.hide(); load() }
}
async function lock(u) {
  if (!u.locked && !confirm(`Khóa tài khoản ${u.username}?`)) return
  await run(() => api('admin/staff/' + u.id, 'PUT', { locked: !u.locked }), u.locked ? 'Đã mở khóa' : 'Đã khóa'); load()
}
async function del(u) { if (confirm(`Xóa tài khoản ${u.username}?`) && await run(() => api('admin/staff/' + u.id, 'DELETE'), 'Đã xóa')) load() }
</script>

<template>
  <div class="page-head">
    <div><h1>Tài khoản quản trị</h1><div class="text-muted small">Phân quyền: <b>Admin</b> toàn quyền · <b>Nhân viên</b> quản lý sản phẩm & đơn hàng, xem khách hàng</div></div>
    <button class="btn btn-primary" @click="open()"><i class="bi bi-person-plus me-1"></i>Thêm tài khoản</button>
  </div>

  <div class="cardx"><div class="table-responsive"><table class="table tablex">
    <thead><tr><th>Tài khoản</th><th>Liên hệ</th><th>Vai trò</th><th>Trạng thái</th><th>Tạo lúc</th><th class="text-end">Thao tác</th></tr></thead>
    <tbody>
      <tr v-for="u in list" :key="u.id">
        <td><b>{{ u.name }}</b> <span v-if="me(u)" class="pill ok ms-1">Bạn</span><div class="small text-muted">@{{ u.username }}</div></td>
        <td class="small">{{ u.phone || '—' }}<div class="text-muted">{{ u.email }}</div></td>
        <td><span class="pill" :class="ROLE[u.role][1]">{{ ROLE[u.role][0] }}</span></td>
        <td><span class="pill" :class="u.locked ? 's4' : 'ok'">{{ u.locked ? 'Đã khóa' : 'Hoạt động' }}</span></td>
        <td class="small">{{ fdate(u.createdAt) }}</td>
        <td class="text-end text-nowrap">
          <button class="btn btn-sm btn-light border me-1" title="Sửa / đặt lại mật khẩu" @click="open(u)"><i class="bi bi-pencil"></i></button>
          <template v-if="!me(u)"><button class="btn btn-sm btn-light border me-1" @click="lock(u)">{{ u.locked ? 'Mở khóa' : 'Khóa' }}</button><button class="btn btn-sm btn-light border text-danger" @click="del(u)"><i class="bi bi-trash"></i></button></template>
        </td>
      </tr>
    </tbody>
  </table></div></div>

  <div class="cardx p-3 mt-3 small">
    <b>Bảng phân quyền</b>
    <div class="table-responsive mt-2"><table class="table table-sm mb-0 text-center align-middle">
      <thead><tr><th class="text-start">Chức năng</th><th>Khách</th><th>Nhân viên</th><th>Admin</th></tr></thead>
      <tbody>
        <tr v-for="r in [['Mua hàng, đặt đơn, tích điểm', 1, 1, 1], ['Xem tổng quan, quản lý đơn hàng', 0, 1, 1], ['Thêm / sửa sản phẩm, upload ảnh', 0, 1, 1], ['Xem danh mục, khách hàng', 0, 1, 1], ['Xóa sản phẩm, quản lý danh mục', 0, 0, 1], ['Khóa khách, chỉnh điểm thưởng', 0, 0, 1], ['Voucher, tài khoản quản trị', 0, 0, 1]]" :key="r[0]">
          <td class="text-start">{{ r[0] }}</td><td v-for="i in [1, 2, 3]" :key="i"><i :class="r[i] ? 'bi bi-check-circle-fill text-success' : 'bi bi-dash text-muted'"></i></td>
        </tr>
      </tbody>
    </table></div>
  </div>

  <div ref="ocEl" class="offcanvas offcanvas-end" style="--bs-offcanvas-width:440px" tabindex="-1">
    <div class="offcanvas-header border-bottom"><h5 class="mb-0">{{ f?.id ? 'Sửa tài khoản' : 'Thêm tài khoản' }}</h5><button class="btn-close" data-bs-dismiss="offcanvas"></button></div>
    <div v-if="f" class="offcanvas-body">
      <label class="form-label fw-semibold">Tên đăng nhập *</label><input v-model="f.username" class="form-control mb-2" :disabled="!!f.id" />
      <label class="form-label fw-semibold">Họ tên *</label><input v-model="f.name" class="form-control mb-2" />
      <div class="row g-2 mb-2"><div class="col-6"><label class="form-label fw-semibold">Email</label><input v-model="f.email" class="form-control" /></div><div class="col-6"><label class="form-label fw-semibold">Số điện thoại</label><input v-model="f.phone" class="form-control" /></div></div>
      <label class="form-label fw-semibold">Vai trò *</label>
      <select v-model="f.role" class="form-select mb-2" :disabled="f.id && me(f)"><option value="staff">Nhân viên</option><option value="admin">Admin</option></select>
      <label class="form-label fw-semibold">{{ f.id ? 'Mật khẩu mới (để trống nếu không đổi)' : 'Mật khẩu * (≥ 6 ký tự)' }}</label><input v-model="f.password" type="password" class="form-control" autocomplete="new-password" />
    </div>
    <div class="offcanvas-footer"><button class="btn btn-light border" data-bs-dismiss="offcanvas">Hủy</button><button class="btn btn-primary" @click="save">Lưu</button></div>
  </div>
</template>
