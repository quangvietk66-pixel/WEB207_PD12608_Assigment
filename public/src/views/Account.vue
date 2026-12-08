<script setup>
import { ref, onMounted } from 'vue'
import { store, api, run, money, fdate, ST, tier } from '../store.mjs'
const tab = ref('orders'), orders = ref([]), pf = ref({ ...store.user }), pw = ref({ old: '', new: '' })
onMounted(async () => (orders.value = (await run(() => api('my/orders'))) || []))
const saveProfile = async () => { const u = await run(() => api('auth/profile', 'PUT', pf.value), 'Đã lưu hồ sơ'); if (u) store.user = u }
const savePw = async () => { if (await run(() => api('auth/password', 'PUT', pw.value), 'Đã đổi mật khẩu')) pw.value = { old: '', new: '' } }
</script>
<template>
  <div class="container pt-4"><div class="row g-4">
    <div class="col-lg-3"><div class="cardx p-3 text-center mb-3"><div class="thumb rounded-circle mx-auto fw-bold text-white fs-3" style="width:70px;height:70px;background:linear-gradient(135deg,#ff7a3d,#ff5a1f)">{{ store.user.name.split(' ').pop()[0] }}</div><div class="fw-bold mt-2">{{ store.user.name }}</div><div class="small text-muted">@{{ store.user.username }}</div><div class="mt-2"><span class="pill s0">{{ tier(store.user.points) }}</span></div><div class="small text-muted mt-1">{{ store.user.points }} điểm (1 điểm / 10.000₫)</div></div>
      <div class="list-group"><button v-for="t in [['orders', 'Đơn hàng của tôi'], ['profile', 'Hồ sơ'], ['pw', 'Đổi mật khẩu']]" :key="t[0]" class="list-group-item list-group-item-action" :class="{ active: tab === t[0] }" @click="tab = t[0]">{{ t[1] }}</button></div></div>
    <div class="col-lg-9">
      <div v-if="tab === 'orders'" class="cardx"><div class="p-3 fw-bold border-bottom">Đơn hàng của tôi</div>
        <div v-if="!orders.length" class="p-5 text-center text-muted">Bạn chưa có đơn hàng. <RouterLink to="/shop">Mua sắm ngay</RouterLink></div>
        <RouterLink v-for="o in orders" :key="o.id" :to="'/account/orders/' + o.id" class="d-flex gap-3 p-3 border-bottom align-items-center text-decoration-none text-dark">
          <img :src="o.items[0].image" style="width:60px;height:60px;object-fit:cover;border-radius:10px" /><div class="flex-grow-1"><b>#{{ o.code }}</b> <span class="small text-muted">· {{ fdate(o.createdAt) }}</span><div class="small text-muted">{{ o.items.map(i => i.name + ' ×' + i.qty).join(', ') }}</div></div>
          <div class="text-end"><span class="pill" :class="ST[o.status][1]">{{ ST[o.status][0] }}</span><div class="fw-bold mt-1">{{ money(o.total) }}</div></div></RouterLink></div>
      <div v-if="tab === 'profile'" class="cardx p-4"><h5>Hồ sơ</h5><div class="row g-2"><div class="col-md-6"><label class="small">Họ tên</label><input v-model="pf.name" class="form-control" /></div><div class="col-md-6"><label class="small">Email</label><input v-model="pf.email" class="form-control" /></div><div class="col-md-6"><label class="small">Số điện thoại</label><input v-model="pf.phone" class="form-control" /></div><div class="col-12"><label class="small">Địa chỉ</label><input v-model="pf.address" class="form-control" /></div></div><button class="btn btn-primary mt-3" @click="saveProfile">Lưu thay đổi</button></div>
      <div v-if="tab === 'pw'" class="cardx p-4" style="max-width:420px"><h5>Đổi mật khẩu</h5><input v-model="pw.old" type="password" class="form-control mb-2" placeholder="Mật khẩu hiện tại" /><input v-model="pw.new" type="password" class="form-control mb-3" placeholder="Mật khẩu mới (≥ 6 ký tự)" /><button class="btn btn-primary" @click="savePw">Đổi mật khẩu</button></div>
    </div></div></div>
</template>
