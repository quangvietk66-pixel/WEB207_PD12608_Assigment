<script setup>
import { store } from '../store.mjs'
import ProductCard from '../components/ProductCard.vue'
const hot = () => [...store.products].sort((a, b) => b.sold_count - a.sold_count).slice(0, 8)
const fresh = () => [...store.products].sort((a, b) => b.id - a.id).slice(0, 4)
const perks = [['🚚', 'Giao hàng toàn quốc', 'GHN, GHTK, Viettel Post'], ['💳', 'Thanh toán linh hoạt', 'COD hoặc QR chuyển khoản'], ['🎁', 'Điểm thưởng & voucher', 'Tích điểm mỗi đơn, đổi thành giảm giá']]
</script>

<template>
  <div class="container pt-4">
    <div class="hero">
      <span class="badge bg-warning text-dark mb-3">Mùa lễ hội cosplay 2026</span>
      <h1>Hóa thân nhân vật yêu thích của bạn</h1>
      <p class="lead opacity-75 mb-4" style="max-width:480px">Set đồ, tóc giả, đạo cụ & phụ kiện chất lượng cao – giao nhanh toàn quốc.</p>
      <div class="d-flex gap-2 flex-wrap"><RouterLink to="/shop" class="btn btn-primary btn-lg">Mua sắm ngay →</RouterLink><RouterLink v-if="!store.user" to="/register" class="btn btn-outline-light btn-lg">Tạo tài khoản nhận ưu đãi</RouterLink></div>
    </div>

    <div class="row g-3 mt-2">
      <div v-for="c in store.cats" :key="c.id" class="col-6 col-md">
        <RouterLink :to="{ path: '/shop', query: { cat: c.id } }" class="cat-tile"><div class="em">{{ c.icon }}</div><div class="fw-semibold mt-1">{{ c.name }}</div></RouterLink>
      </div>
    </div>

    <div class="sec-title">🔥 Bán chạy nhất</div>
    <div class="row g-3"><div v-for="p in hot()" :key="p.id" class="col-6 col-md-3"><ProductCard :p="p" /></div></div>
    <div class="sec-title">✨ Mới về</div>
    <div class="row g-3"><div v-for="p in fresh()" :key="p.id" class="col-6 col-md-3"><ProductCard :p="p" /></div></div>

    <div class="row g-3 mt-4 text-center">
      <div v-for="f in perks" :key="f[1]" class="col-md-4"><div class="cardx p-4"><div class="fs-1">{{ f[0] }}</div><b>{{ f[1] }}</b><div class="small text-muted">{{ f[2] }}</div></div></div>
    </div>
  </div>
</template>
