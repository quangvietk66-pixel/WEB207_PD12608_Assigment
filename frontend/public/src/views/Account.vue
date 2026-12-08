<script setup>
import { ref, computed, onMounted } from 'vue'
import { store, api, run, money, fdate, ST, tier, nextTier } from '../store.mjs'

const tab = ref('orders'), orders = ref([]), plog = ref([])
const pf = ref({ name: store.user.name, email: store.user.email, phone: store.user.phone, address: store.user.address })
const pw = ref({ old: '', new: '' })
const nt = computed(() => nextTier(store.user.points))

onMounted(async () => {
  orders.value = (await run(() => api('my/orders'))) || []
  const p = await run(() => api('my/points'))
  if (p) plog.value = p.log
})
const saveProfile = async () => { const u = await run(() => api('auth/profile', 'PUT', pf.value), 'Đã lưu hồ sơ'); if (u) store.user = u }
const savePw = async () => { if (await run(() => api('auth/password', 'PUT', pw.value), 'Đã đổi mật khẩu')) pw.value = { old: '', new: '' } }
const TABS = [['orders', 'Đơn hàng của tôi'], ['points', 'Điểm thưởng'], ['profile', 'Hồ sơ'], ['pw', 'Đổi mật khẩu']]
</script>

<template>
  <div class="container pt-4"><div class="row g-4">
    <div class="col-lg-3">
      <div class="cardx p-3 text-center mb-3">
        <div class="thumb rounded-circle mx-auto fw-bold text-white fs-3" style="width:70px;height:70px;background:linear-gradient(135deg,#ff7a3d,#ff5a1f)">{{ store.user.name.split(' ').pop()[0] }}</div>
        <div class="fw-bold mt-2">{{ store.user.name }}</div>
        <div class="small text-muted">@{{ store.user.username }}</div>
        <div class="mt-2"><span class="pill s0">{{ tier(store.user.points) }}</span></div>
        <div class="small text-muted mt-1">{{ store.user.points }} điểm</div>
      </div>
      <div class="list-group"><button v-for="t in TABS" :key="t[0]" class="list-group-item list-group-item-action" :class="{ active: tab === t[0] }" @click="tab = t[0]">{{ t[1] }}</button></div>
    </div>

    <div class="col-lg-9">
      <div v-if="tab === 'orders'" class="cardx">
        <div class="p-3 fw-bold border-bottom">Đơn hàng của tôi</div>
        <div v-if="!orders.length" class="p-5 text-center text-muted">Bạn chưa có đơn hàng. <RouterLink to="/shop">Mua sắm ngay</RouterLink></div>
        <RouterLink v-for="o in orders" :key="o.id" :to="'/account/orders/' + o.id" class="d-flex gap-3 p-3 border-bottom align-items-center text-decoration-none text-dark order-row">
          <img :src="o.items[0].image" :alt="o.items[0].name" class="cart-img" style="width:60px;height:60px" />
          <div class="flex-grow-1"><b>#{{ o.code }}</b> <span class="small text-muted">· {{ fdate(o.createdAt) }}</span><div class="small text-muted">{{ o.items.map(i => i.name + ' ×' + i.qty).join(', ') }}</div></div>
          <div class="text-end"><span class="pill" :class="ST[o.status][1]">{{ ST[o.status][0] }}</span><div class="fw-bold mt-1">{{ money(o.total) }}</div></div>
        </RouterLink>
      </div>

      <div v-if="tab === 'points'">
        <div class="cardx p-4 mb-3">
          <div class="d-flex justify-content-between align-items-end flex-wrap gap-2">
            <div><div class="text-muted small">Điểm hiện có</div><div class="display-6 fw-bold text-brand">{{ store.user.points }}</div><span class="pill s0">{{ tier(store.user.points) }}</span></div>
            <div class="small text-muted text-end">Mua hàng: 10.000₫ = 1 điểm (khi đơn hoàn thành)<br />Dùng điểm: 1 điểm = {{ money(store.points.valueVnd) }} (tối đa {{ store.points.maxPercent }}% đơn)</div>
          </div>
          <div v-if="nt" class="mt-3"><div class="small mb-1">Còn <b>{{ nt.need }}</b> điểm nữa để lên <b>{{ nt.name }}</b></div><div class="progress" style="height:8px"><div class="progress-bar" :style="{ width: Math.min(100, (store.user.points / nt.at) * 100) + '%', background: 'var(--brand)' }"></div></div></div>
          <div v-else class="mt-3 small text-success">Bạn đang ở hạng cao nhất 🎉</div>
        </div>
        <div class="cardx">
          <div class="p-3 fw-bold border-bottom">Lịch sử điểm thưởng</div>
          <div v-if="!plog.length" class="p-4 text-center text-muted">Chưa có biến động điểm.</div>
          <div v-for="(l, i) in plog" :key="i" class="d-flex justify-content-between p-3 border-bottom small"><div><b>{{ l.reason }}</b><span v-if="l.order" class="text-muted"> · #{{ l.order }}</span><div class="text-muted">{{ fdate(l.at) }}</div></div><b :class="l.delta > 0 ? 'text-success' : 'text-danger'">{{ l.delta > 0 ? '+' : '' }}{{ l.delta }}</b></div>
        </div>
      </div>

      <div v-if="tab === 'profile'" class="cardx p-4">
        <h5>Hồ sơ</h5>
        <div class="row g-2">
          <div class="col-md-6"><label class="small">Họ tên</label><input v-model="pf.name" class="form-control" /></div>
          <div class="col-md-6"><label class="small">Email</label><input v-model="pf.email" class="form-control" /></div>
          <div class="col-md-6"><label class="small">Số điện thoại</label><input v-model="pf.phone" class="form-control" /></div>
          <div class="col-12"><label class="small">Địa chỉ</label><input v-model="pf.address" class="form-control" /></div>
        </div>
        <button class="btn btn-primary mt-3" @click="saveProfile">Lưu thay đổi</button>
      </div>

      <div v-if="tab === 'pw'" class="cardx p-4" style="max-width:420px">
        <h5>Đổi mật khẩu</h5>
        <input v-model="pw.old" type="password" class="form-control mb-2" placeholder="Mật khẩu hiện tại" />
        <input v-model="pw.new" type="password" class="form-control mb-3" placeholder="Mật khẩu mới (≥ 6 ký tự)" />
        <button class="btn btn-primary" @click="savePw">Đổi mật khẩu</button>
      </div>
    </div>
  </div></div>
</template>
