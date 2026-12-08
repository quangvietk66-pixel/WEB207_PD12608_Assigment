<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { store, money, cartLines, cartTotal, api, run, toast, refreshUser, loadCatalog } from '../store.mjs'

const router = useRouter()
const me = computed(() => store.user)
const f = ref({ name: me.value.name, phone: me.value.phone, address: me.value.address, note: '', shipping: store.shipping[0]?.code, payment: 'cod' })
const code = ref(''), vc = ref(null), busy = ref(false), vouchers = ref([]), usePts = ref(0)
onMounted(async () => (vouchers.value = (await run(() => api('vouchers/available'))) || []))

// ---- Tính tiền (server tính lại khi đặt hàng, đây chỉ là hiển thị) ----
const sub = computed(() => cartTotal())
const fee = computed(() => store.shipping.find(s => s.code === f.value.shipping)?.fee || 0)
const afterVoucher = computed(() => sub.value - (vc.value?.discount || 0))
const maxPts = computed(() => Math.max(0, Math.min(me.value.points, Math.floor((afterVoucher.value * store.points.maxPercent) / 100 / store.points.valueVnd))))
const pts = computed(() => Math.min(Math.max(0, Math.floor(+usePts.value || 0)), maxPts.value))
const ptsDiscount = computed(() => pts.value * store.points.valueVnd)
const total = computed(() => afterVoucher.value - ptsDiscount.value + fee.value)
const earn = computed(() => Math.floor(total.value / store.points.earnPerVnd))

// ---- Voucher ----
const eligible = v => sub.value >= v.min_order && me.value.points >= v.min_points
const why = v => (sub.value < v.min_order ? 'Đơn từ ' + money(v.min_order) : me.value.points < v.min_points ? 'Cần ' + v.min_points + ' điểm' : '')
const label = v => (v.type === 'percent' ? 'Giảm ' + v.value + '%' : 'Giảm ' + money(v.value))
async function apply(c) {
  if (c) code.value = c
  vc.value = null
  const r = await run(() => api('vouchers/check', 'POST', { code: code.value, subtotal: sub.value }))
  if (r) { vc.value = r; usePts.value = Math.min(usePts.value, maxPts.value); toast('Đã áp dụng mã ' + r.code) }
}
const removeVoucher = () => { vc.value = null; code.value = '' }

async function place() {
  const x = f.value
  if (x.name.trim().length < 2 || !/^0\d{9}$/.test(x.phone || '') || (x.address || '').trim().length < 5) return toast('Vui lòng nhập đúng họ tên, SĐT (10 số) và địa chỉ nhận hàng', 'danger')
  busy.value = true
  const o = await run(() => api('orders', 'POST', { ...x, voucher: vc.value?.code, pointsUsed: pts.value, items: store.cart }))
  busy.value = false
  if (!o) return loadCatalog() // lỗi (vd hết hàng) -> cập nhật lại tồn kho
  store.cart = []
  await Promise.all([refreshUser(), loadCatalog()])
  toast('Đặt hàng thành công 🎉')
  router.push('/account/orders/' + o.id)
}
</script>

<template>
  <div class="container pt-4">
    <h2 class="fw-bold mb-3">Thanh toán</h2>
    <div v-if="!cartLines().length" class="cardx p-5 text-center">Giỏ hàng trống. <RouterLink to="/shop">Mua sắm</RouterLink></div>
    <div v-else class="row g-4">
      <div class="col-lg-7">
        <div class="cardx p-4 mb-3">
          <h5>Thông tin nhận hàng</h5>
          <div class="row g-2">
            <div class="col-md-6"><input v-model="f.name" class="form-control" placeholder="Họ tên" /></div>
            <div class="col-md-6"><input v-model="f.phone" class="form-control" placeholder="Số điện thoại (10 số)" inputmode="numeric" /></div>
            <div class="col-12"><input v-model="f.address" class="form-control" placeholder="Địa chỉ nhận hàng" /></div>
            <div class="col-12"><input v-model="f.note" class="form-control" placeholder="Ghi chú (tùy chọn)" /></div>
          </div>
        </div>
        <div class="cardx p-4 mb-3">
          <h5>Vận chuyển</h5>
          <label v-for="s in store.shipping" :key="s.code" class="choice d-flex justify-content-between" :class="{ on: f.shipping === s.code }">
            <span><input type="radio" class="form-check-input me-2" :value="s.code" v-model="f.shipping" />{{ s.name }} <span class="text-muted small">({{ s.eta }})</span></span><b>{{ money(s.fee) }}</b>
          </label>
        </div>
        <div class="cardx p-4">
          <h5>Thanh toán</h5>
          <label class="choice d-flex" :class="{ on: f.payment === 'cod' }"><input type="radio" class="form-check-input me-2" value="cod" v-model="f.payment" /><span>💵 Thanh toán khi nhận hàng (COD)</span></label>
          <label class="choice d-flex" :class="{ on: f.payment === 'qr' }"><input type="radio" class="form-check-input me-2" value="qr" v-model="f.payment" /><span>📱 Chuyển khoản QR (VietQR) – mã QR hiện sau khi đặt hàng</span></label>
        </div>
      </div>

      <div class="col-lg-5"><div class="cardx p-4">
        <h5>Đơn hàng</h5>
        <div v-for="l in cartLines()" :key="l.v.sku" class="d-flex justify-content-between small py-1"><span>{{ l.p.name }} ({{ l.v.size }}/{{ l.v.color }}) ×{{ l.qty }}</span><span>{{ money(l.p.price * l.qty) }}</span></div>
        <hr />

        <div class="fw-semibold small mb-1">Mã giảm giá</div>
        <div v-if="vc" class="d-flex justify-content-between align-items-center alert alert-success py-2 mb-2"><span><i class="bi bi-ticket-perforated me-1"></i><b>{{ vc.code }}</b> – giảm {{ money(vc.discount) }}</span><button class="btn btn-sm btn-link text-danger p-0" @click="removeVoucher">Bỏ</button></div>
        <template v-else>
          <div class="input-group mb-2"><input v-model="code" class="form-control text-uppercase" placeholder="Nhập mã" @keyup.enter="apply()" /><button class="btn btn-outline-primary" @click="apply()">Áp dụng</button></div>
          <div class="d-flex gap-2 flex-wrap mb-2">
            <button v-for="v in vouchers" :key="v.code" class="vchip" :disabled="!eligible(v)" :title="v.description" @click="apply(v.code)"><b>{{ v.code }}</b> · {{ label(v) }}<small v-if="!eligible(v)" class="d-block">{{ why(v) }}</small></button>
          </div>
        </template>

        <div v-if="me.points > 0" class="mt-3">
          <div class="fw-semibold small mb-1">Điểm thưởng <span class="text-muted fw-normal">(bạn có {{ me.points }} điểm · 1 điểm = {{ money(store.points.valueVnd) }})</span></div>
          <div class="input-group input-group-sm">
            <input v-model.number="usePts" type="number" min="0" :max="maxPts" class="form-control" placeholder="Số điểm muốn dùng" />
            <button class="btn btn-outline-secondary" @click="usePts = maxPts">Tối đa ({{ maxPts }})</button>
            <button class="btn btn-outline-secondary" @click="usePts = 0">Bỏ</button>
          </div>
          <div class="small text-muted mt-1">Dùng tối đa {{ store.points.maxPercent }}% giá trị đơn hàng.</div>
        </div>
        <hr />

        <div class="d-flex justify-content-between"><span>Tạm tính</span><span>{{ money(sub) }}</span></div>
        <div v-if="vc" class="d-flex justify-content-between text-success"><span>Giảm ({{ vc.code }})</span><span>−{{ money(vc.discount) }}</span></div>
        <div v-if="pts" class="d-flex justify-content-between text-success"><span>Dùng {{ pts }} điểm</span><span>−{{ money(ptsDiscount) }}</span></div>
        <div class="d-flex justify-content-between"><span>Vận chuyển</span><span>{{ money(fee) }}</span></div>
        <div class="d-flex justify-content-between fs-4 fw-bold mt-2"><span>Tổng</span><span class="text-danger">{{ money(total) }}</span></div>
        <div class="small text-muted text-end">Hoàn thành đơn bạn nhận <b>+{{ earn }} điểm</b></div>
        <button class="btn btn-primary btn-lg w-100 mt-3" :disabled="busy" @click="place">{{ busy ? 'Đang đặt...' : 'Đặt hàng' }}</button>
      </div></div>
    </div>
  </div>
</template>
