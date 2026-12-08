<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import { store, api, run, money, fdate, ST } from '../store.mjs'
const route = useRoute(), o = ref(null)
const load = async () => (o.value = await run(() => api('my/orders/' + route.params.id)))
onMounted(load)
const cancel = async () => { if (confirm('Hủy đơn hàng này?')) { const r = await run(() => api(`my/orders/${o.value.id}/cancel`, 'POST'), 'Đã hủy đơn'); if (r) o.value = r } }
const qr = computed(() => { const b = store.bank; return `https://img.vietqr.io/image/${b.id}-${b.acc}-compact2.png?amount=${o.value.total}&addInfo=${o.value.code}&accountName=${encodeURIComponent(b.name)}` })
const ship = () => store.shipping.find(s => s.code === o.value.shipping)?.name
</script>
<template>
  <div v-if="o" class="container pt-4"><RouterLink to="/account" class="small">← Đơn hàng của tôi</RouterLink>
    <div class="d-flex justify-content-between align-items-center my-3 flex-wrap gap-2"><h3 class="fw-bold mb-0">Đơn #{{ o.code }} <span class="pill ms-2" :class="ST[o.status][1]">{{ ST[o.status][0] }}</span></h3><button v-if="o.status === 'pending'" class="btn btn-outline-danger" @click="cancel">Hủy đơn</button></div>
    <div class="row g-4"><div class="col-lg-7">
      <div class="cardx mb-3"><div v-for="i in o.items" :key="i.sku" class="d-flex gap-3 p-3 border-bottom align-items-center"><img :src="i.image" style="width:64px;height:64px;object-fit:cover;border-radius:10px" /><div class="flex-grow-1"><b>{{ i.name }}</b><div class="small text-muted">Size {{ i.size }} · {{ i.color }} · ×{{ i.qty }}</div></div><b>{{ money(i.price * i.qty) }}</b></div>
        <div class="p-3"><div class="d-flex justify-content-between"><span>Tạm tính</span><span>{{ money(o.subtotal) }}</span></div><div v-if="o.discount" class="d-flex justify-content-between text-success"><span>Giảm ({{ o.voucher }})</span><span>−{{ money(o.discount) }}</span></div><div class="d-flex justify-content-between"><span>Vận chuyển ({{ ship() }})</span><span>{{ money(o.shippingFee) }}</span></div><div class="d-flex justify-content-between fs-5 fw-bold mt-1"><span>Tổng</span><span class="text-danger">{{ money(o.total) }}</span></div></div></div>
      <div class="cardx p-3 small"><b>Giao tới:</b> {{ o.name }} · {{ o.phone }}<br />{{ o.address }}<br /><b>Thanh toán:</b> {{ o.payment === 'cod' ? 'COD' : 'Chuyển khoản QR' }} – <b :class="o.paid ? 'text-success' : 'text-warning'">{{ o.paid ? 'Đã thanh toán' : 'Chưa thanh toán' }}</b></div></div>
    <div class="col-lg-5"><div v-if="o.payment === 'qr' && !o.paid && !['cancelled', 'returned'].includes(o.status)" class="cardx p-3 mb-3 text-center"><b>Quét mã để chuyển khoản</b><img :src="qr" class="w-100 my-2" style="max-width:300px" /><div class="small">Số tiền: <b>{{ money(o.total) }}</b><br />Nội dung: <b>{{ o.code }}</b><br />{{ store.bank.id }} · {{ store.bank.acc }} · {{ store.bank.name }}</div><div class="small text-muted mt-2">Shop sẽ xác nhận sau khi nhận được tiền.</div></div>
      <div class="cardx p-3"><b>Theo dõi đơn hàng</b><div class="mt-3"><div v-for="(e, i) in [...o.events].reverse()" :key="i" class="tl-step"><div class="tl-dot"></div><div><b>{{ ST[e.status][0] }}</b><div class="small text-muted">{{ fdate(e.at) }}<span v-if="e.note"> · {{ e.note }}</span></div></div></div></div></div></div></div>
  </div>
</template>
