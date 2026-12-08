<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { store, money, cartLines, cartTotal, api, run, toast } from '../store.mjs'
const router = useRouter(), u = store.user
const f = ref({ name: u.name, phone: u.phone, address: u.address, note: '', shipping: store.shipping[0]?.code, payment: 'cod' })
const code = ref(''), vc = ref(null), busy = ref(false)
const fee = computed(() => store.shipping.find(s => s.code === f.value.shipping)?.fee || 0)
const total = computed(() => cartTotal() - (vc.value?.discount || 0) + fee.value)
const apply = async () => { vc.value = null; const r = await run(() => api('vouchers/check', 'POST', { code: code.value, subtotal: cartTotal() })); if (r) { vc.value = r; toast('Áp dụng mã ' + r.code) } }
async function place() {
  busy.value = true
  const o = await run(() => api('orders', 'POST', { ...f.value, voucher: vc.value?.code, items: store.cart }))
  busy.value = false
  if (o) { store.cart = []; toast('Đặt hàng thành công 🎉'); router.push('/account/orders/' + o.id) }
}
</script>
<template>
  <div class="container pt-4"><h2 class="fw-bold mb-3">Thanh toán</h2>
    <div v-if="!cartLines().length" class="cardx p-5 text-center">Giỏ hàng trống. <RouterLink to="/shop">Mua sắm</RouterLink></div>
    <div v-else class="row g-4"><div class="col-lg-7">
      <div class="cardx p-4 mb-3"><h5>Thông tin nhận hàng</h5><div class="row g-2"><div class="col-md-6"><input v-model="f.name" class="form-control" placeholder="Họ tên" /></div><div class="col-md-6"><input v-model="f.phone" class="form-control" placeholder="Số điện thoại" /></div><div class="col-12"><input v-model="f.address" class="form-control" placeholder="Địa chỉ nhận hàng" /></div><div class="col-12"><input v-model="f.note" class="form-control" placeholder="Ghi chú (tùy chọn)" /></div></div></div>
      <div class="cardx p-4 mb-3"><h5>Vận chuyển</h5><label v-for="s in store.shipping" :key="s.code" class="d-flex justify-content-between border rounded-3 p-3 mb-2" :class="{ 'border-warning bg-warning-subtle': f.shipping === s.code }"><span><input type="radio" class="form-check-input me-2" :value="s.code" v-model="f.shipping" />{{ s.name }} <span class="text-muted small">({{ s.eta }})</span></span><b>{{ money(s.fee) }}</b></label></div>
      <div class="cardx p-4"><h5>Thanh toán</h5>
        <label class="d-flex border rounded-3 p-3 mb-2" :class="{ 'border-warning bg-warning-subtle': f.payment === 'cod' }"><input type="radio" class="form-check-input me-2" value="cod" v-model="f.payment" /><span>💵 Thanh toán khi nhận hàng (COD)</span></label>
        <label class="d-flex border rounded-3 p-3" :class="{ 'border-warning bg-warning-subtle': f.payment === 'qr' }"><input type="radio" class="form-check-input me-2" value="qr" v-model="f.payment" /><span>📱 Chuyển khoản QR (VietQR) – mã QR hiện sau khi đặt hàng</span></label></div>
    </div><div class="col-lg-5"><div class="cardx p-4">
      <h5>Đơn hàng</h5><div v-for="l in cartLines()" :key="l.v.sku" class="d-flex justify-content-between small py-1"><span>{{ l.p.name }} ({{ l.v.size }}/{{ l.v.color }}) ×{{ l.qty }}</span><span>{{ money(l.p.price * l.qty) }}</span></div><hr />
      <div class="input-group mb-1"><input v-model="code" class="form-control text-uppercase" placeholder="Mã giảm giá" /><button class="btn btn-outline-primary" @click="apply">Áp dụng</button></div><div class="small text-muted mb-2">Thử: WELCOME10, FREESHIP30</div>
      <div class="d-flex justify-content-between"><span>Tạm tính</span><span>{{ money(cartTotal()) }}</span></div>
      <div v-if="vc" class="d-flex justify-content-between text-success"><span>Giảm ({{ vc.code }})</span><span>−{{ money(vc.discount) }}</span></div>
      <div class="d-flex justify-content-between"><span>Vận chuyển</span><span>{{ money(fee) }}</span></div>
      <div class="d-flex justify-content-between fs-4 fw-bold mt-2"><span>Tổng</span><span class="text-danger">{{ money(total) }}</span></div>
      <button class="btn btn-primary btn-lg w-100 mt-3" :disabled="busy" @click="place">{{ busy ? 'Đang đặt...' : 'Đặt hàng' }}</button></div></div></div>
  </div>
</template>
