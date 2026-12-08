<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { store, api, run, money, fdate, ST, copy, toast, refreshUser } from '../store.mjs'

const route = useRoute(), o = ref(null)
let timer
const load = async () => (o.value = await run(() => api('my/orders/' + route.params.id)))
const closed = () => ['cancelled', 'returned'].includes(o.value.status)
const needQr = computed(() => o.value && o.value.payment === 'qr' && !o.value.paid && !closed())

onMounted(async () => {
  await load()
  // Đơn QR chưa thanh toán: cứ 5 giây hỏi lại server (khi shop nhận được tiền, trang tự đổi sang "Đã thanh toán")
  timer = setInterval(async () => {
    if (!needQr.value) return
    try { const n = await api('my/orders/' + route.params.id); if (n.paid) { o.value = n; toast('Shop đã nhận được thanh toán. Cảm ơn bạn! 🎉') } } catch {}
  }, 5000)
})
onBeforeUnmount(() => clearInterval(timer))

async function cancel() {
  if (!confirm('Hủy đơn hàng này?')) return
  const r = await run(() => api(`my/orders/${o.value.id}/cancel`, 'POST'), 'Đã hủy đơn')
  if (r) { o.value = r; refreshUser() }
}
const qr = computed(() => { const b = store.bank; return `https://img.vietqr.io/image/${b.id}-${b.acc}-compact2.png?amount=${o.value.total}&addInfo=${o.value.code}&accountName=${encodeURIComponent(b.name)}` })
const print = () => window.print()
const ship = () => store.shipping.find(s => s.code === o.value.shipping)?.name
</script>

<template>
  <div v-if="o" class="container pt-4">
    <RouterLink to="/account" class="small no-print">← Đơn hàng của tôi</RouterLink>
    <div class="d-flex justify-content-between align-items-center my-3 flex-wrap gap-2">
      <h3 class="fw-bold mb-0">Đơn #{{ o.code }} <span class="pill ms-2" :class="ST[o.status][1]">{{ ST[o.status][0] }}</span></h3>
      <div class="d-flex gap-2 no-print"><button class="btn btn-outline-secondary" @click="print()"><i class="bi bi-printer me-1"></i>In đơn</button><button v-if="o.status === 'pending'" class="btn btn-outline-danger" @click="cancel">Hủy đơn</button></div>
    </div>

    <div v-if="o.payment === 'qr' && o.paid" class="alert alert-success d-flex align-items-center gap-2"><i class="bi bi-check-circle-fill fs-4"></i><div><b>Cửa hàng đã nhận được thanh toán.</b> Cảm ơn bạn! Đơn hàng sẽ được xử lý ngay.</div></div>

    <div class="row g-4">
      <div class="col-lg-7">
        <div class="cardx mb-3">
          <div v-for="i in o.items" :key="i.sku" class="d-flex gap-3 p-3 border-bottom align-items-center"><img :src="i.image" :alt="i.name" class="cart-img" style="width:64px;height:64px" /><div class="flex-grow-1"><b>{{ i.name }}</b><div class="small text-muted">Size {{ i.size }} · {{ i.color }} · ×{{ i.qty }}</div></div><b>{{ money(i.price * i.qty) }}</b></div>
          <div class="p-3">
            <div class="d-flex justify-content-between"><span>Tạm tính</span><span>{{ money(o.subtotal) }}</span></div>
            <div v-if="o.discount" class="d-flex justify-content-between text-success"><span>Giảm ({{ o.voucher }})</span><span>−{{ money(o.discount) }}</span></div>
            <div v-if="o.pointsUsed" class="d-flex justify-content-between text-success"><span>Dùng {{ o.pointsUsed }} điểm</span><span>−{{ money(o.pointsDiscount) }}</span></div>
            <div class="d-flex justify-content-between"><span>Vận chuyển ({{ ship() }})</span><span>{{ money(o.shippingFee) }}</span></div>
            <div class="d-flex justify-content-between fs-5 fw-bold mt-1"><span>Tổng</span><span class="text-danger">{{ money(o.total) }}</span></div>
          </div>
        </div>
        <div class="cardx p-3 small">
          <b>Giao tới:</b> {{ o.name }} · {{ o.phone }}<br />{{ o.address }}<span v-if="o.note"><br /><b>Ghi chú:</b> {{ o.note }}</span><br />
          <b>Thanh toán:</b> {{ o.payment === 'cod' ? 'COD (khi nhận hàng)' : 'Chuyển khoản QR' }} – <b :class="o.paid ? 'text-success' : 'text-warning'">{{ o.paid ? 'Đã thanh toán' : 'Chưa thanh toán' }}</b>
        </div>
      </div>

      <div class="col-lg-5">
        <div v-if="needQr" class="cardx p-3 mb-3 text-center no-print">
          <b>Quét mã để chuyển khoản</b>
          <img :src="qr" alt="Mã QR chuyển khoản" class="w-100 my-2" style="max-width:300px" />
          <div class="small text-start qr-info">
            <div><span>Ngân hàng</span><b>{{ store.bank.id }}</b></div>
            <div><span>Số tài khoản</span><b>{{ store.bank.acc }} <a href="#" @click.prevent="copy(store.bank.acc)"><i class="bi bi-clipboard"></i></a></b></div>
            <div><span>Chủ tài khoản</span><b>{{ store.bank.name }}</b></div>
            <div><span>Số tiền</span><b>{{ money(o.total) }}</b></div>
            <div><span>Nội dung</span><b>{{ o.code }} <a href="#" @click.prevent="copy(o.code)"><i class="bi bi-clipboard"></i></a></b></div>
          </div>
          <div class="small text-muted mt-2"><span class="spinner-grow spinner-grow-sm me-1"></span>Đang chờ thanh toán – trang sẽ tự cập nhật khi shop nhận được tiền. Vui lòng giữ nguyên nội dung chuyển khoản.</div>
        </div>

        <div class="cardx p-3"><b>Theo dõi đơn hàng</b>
          <div class="mt-3"><div v-for="(e, i) in [...o.events].reverse()" :key="i" class="tl-step"><div class="tl-dot"></div><div><b>{{ ST[e.status][0] }}</b><div class="small text-muted">{{ fdate(e.at) }}<span v-if="e.note"> · {{ e.note }}</span></div></div></div></div>
        </div>
      </div>
    </div>
  </div>
</template>
