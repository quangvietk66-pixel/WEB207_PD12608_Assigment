<script setup>
import { store, money, cartLines, cartTotal, toast } from '../store.mjs'
const set = (l, n) => {
  if (n < 1) return
  if (n > l.v.stock) return toast('Vượt tồn kho (' + l.v.stock + ')', 'danger')
  store.cart.find(c => c.sku === l.v.sku).qty = n
}
const del = sku => (store.cart = store.cart.filter(c => c.sku !== sku))
const clear = () => { if (confirm('Xóa toàn bộ giỏ hàng?')) store.cart = [] }
</script>

<template>
  <div class="container pt-4">
    <div class="d-flex justify-content-between align-items-center mb-3"><h2 class="fw-bold mb-0">Giỏ hàng</h2><button v-if="cartLines().length" class="btn btn-sm btn-light border text-danger" @click="clear"><i class="bi bi-trash me-1"></i>Xóa tất cả</button></div>
    <div v-if="!cartLines().length" class="cardx p-5 text-center"><div class="fs-1">🛒</div><p class="text-muted">Giỏ hàng đang trống</p><RouterLink to="/shop" class="btn btn-primary">Tiếp tục mua sắm</RouterLink></div>
    <div v-else class="row g-4">
      <div class="col-lg-8"><div class="cardx">
        <div v-for="l in cartLines()" :key="l.v.sku" class="d-flex gap-3 p-3 border-bottom align-items-center flex-wrap">
          <img :src="l.p.image" :alt="l.p.name" class="cart-img" />
          <div class="flex-grow-1" style="min-width:150px">
            <RouterLink :to="'/product/' + l.p.id" class="fw-semibold text-decoration-none text-dark">{{ l.p.name }}</RouterLink>
            <div class="small text-muted">Size {{ l.v.size }} · {{ l.v.color }}</div>
            <div class="text-danger fw-semibold">{{ money(l.p.price) }}</div>
          </div>
          <div class="input-group input-group-sm" style="width:116px"><button class="btn btn-light border" @click="set(l, l.qty - 1)">−</button><input class="form-control text-center" :value="l.qty" readonly /><button class="btn btn-light border" @click="set(l, l.qty + 1)">+</button></div>
          <div class="fw-bold" style="width:110px;text-align:right">{{ money(l.p.price * l.qty) }}</div>
          <button class="btn btn-sm text-danger" title="Xóa" @click="del(l.v.sku)"><i class="bi bi-trash"></i></button>
        </div>
      </div></div>
      <div class="col-lg-4"><div class="cardx p-4">
        <div class="d-flex justify-content-between fs-5 mb-3"><span>Tạm tính</span><b>{{ money(cartTotal()) }}</b></div>
        <div class="small text-muted mb-3">Phí vận chuyển, mã giảm giá và điểm thưởng được tính ở bước thanh toán.</div>
        <RouterLink to="/checkout" class="btn btn-primary w-100 btn-lg">Tiến hành thanh toán</RouterLink>
      </div></div>
    </div>
  </div>
</template>
