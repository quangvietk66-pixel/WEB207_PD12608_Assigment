<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { store, money, addCart, toast } from '../store.mjs'
import ProductCard from '../components/ProductCard.vue'

const route = useRoute(), router = useRouter()
const p = computed(() => store.products.find(x => x.id === +route.params.id))
const size = ref(''), color = ref(''), qty = ref(1)
watch(p, () => { size.value = color.value = ''; qty.value = 1 }, { immediate: true })

const sizes = computed(() => [...new Set(p.value.variants.map(v => v.size))])
const colors = computed(() => [...new Map(p.value.variants.map(v => [v.color, v.color_hex]))])
const has = (s, c) => p.value.variants.some(v => (!s || v.size === s) && (!c || v.color === c) && v.stock > 0)
const cur = computed(() => p.value.variants.find(v => v.size === size.value && v.color === color.value))
const cat = computed(() => store.cats.find(c => c.id === p.value.category_id))
const related = computed(() => store.products.filter(x => x.category_id === p.value.category_id && x.id !== p.value.id).slice(0, 4))
const off = computed(() => (p.value.old_price ? Math.round((1 - p.value.price / p.value.old_price) * 100) : 0))

function add(go) {
  if (!cur.value) return toast('Vui lòng chọn size và màu', 'danger')
  if (!(qty.value >= 1)) qty.value = 1
  if (addCart(cur.value.sku, Math.floor(qty.value)) && go) router.push('/cart')
}
</script>

<template>
  <div v-if="!p" class="container py-5 text-center">Sản phẩm không tồn tại hoặc đã ngừng bán. <RouterLink to="/shop">Về cửa hàng</RouterLink></div>
  <div v-else class="container pt-4">
    <nav class="small text-muted mb-3"><RouterLink to="/">Trang chủ</RouterLink> / <RouterLink to="/shop">Cửa hàng</RouterLink> / <RouterLink v-if="cat" :to="{ path: '/shop', query: { cat: cat.id } }">{{ cat.name }}</RouterLink> / {{ p.name }}</nav>
    <div class="row g-4">
      <div class="col-md-5"><div class="cardx overflow-hidden"><img :src="p.image" :alt="p.name" class="w-100" /></div></div>
      <div class="col-md-7">
        <span v-if="p.badge" class="badge bg-warning text-dark mb-2">{{ p.badge }}</span>
        <h2 class="fw-bold">{{ p.name }}</h2>
        <div class="fs-3 mb-2"><b class="text-danger">{{ money(p.price) }}</b> <s v-if="p.old_price" class="text-muted fs-6 ms-2">{{ money(p.old_price) }}</s> <span v-if="off > 0" class="badge bg-danger ms-1 fs-6">-{{ off }}%</span></div>
        <p class="text-muted">{{ p.description }}</p>
        <div class="small mb-3"><b>Chất liệu:</b> {{ p.material || 'Đang cập nhật' }} · <b>Đã bán:</b> {{ p.sold_count }}</div>

        <div class="fw-semibold mb-1">Size</div>
        <div class="d-flex gap-2 mb-3 flex-wrap"><button v-for="s in sizes" :key="s" class="opt" :class="{ on: size === s }" :disabled="!has(s, color)" @click="size = s">{{ s }}</button></div>
        <div class="fw-semibold mb-1">Màu: <span class="fw-normal text-muted">{{ color }}</span></div>
        <div class="d-flex gap-2 mb-3 flex-wrap"><button v-for="c in colors" :key="c[0]" class="sw" :class="{ on: color === c[0] }" :style="{ background: c[1] }" :disabled="!has(size, c[0])" :title="c[0]" @click="color = c[0]"></button></div>
        <div class="small mb-3" v-if="cur"><span :class="cur.stock > 5 ? 'text-success' : 'text-danger'">{{ cur.stock > 0 ? 'Còn ' + cur.stock + ' sản phẩm' : 'Hết hàng' }}</span> · SKU {{ cur.sku }}</div>

        <div class="d-flex gap-2 align-items-center flex-wrap">
          <input v-model.number="qty" type="number" min="1" :max="cur ? cur.stock : 99" class="form-control" style="width:80px" />
          <button class="btn btn-outline-primary" :disabled="cur && !cur.stock" @click="add(false)"><i class="bi bi-bag-plus me-1"></i>Thêm vào giỏ</button>
          <button class="btn btn-primary" :disabled="cur && !cur.stock" @click="add(true)">Mua ngay</button>
        </div>

        <div v-if="cat && cat.size_chart.rows.length" class="cardx mt-4 p-3">
          <b>Bảng size – {{ cat.name }}</b>
          <div class="table-responsive mt-2"><table class="table table-sm mb-0 text-center">
            <thead><tr><th v-for="h in cat.size_chart.headers" :key="h">{{ h }}</th></tr></thead>
            <tbody><tr v-for="r in cat.size_chart.rows" :key="r[0]"><td v-for="(c, i) in r" :key="i">{{ c }}</td></tr></tbody>
          </table></div>
        </div>
      </div>
    </div>
    <template v-if="related.length"><div class="sec-title">Sản phẩm liên quan</div><div class="row g-3"><div v-for="r in related" :key="r.id" class="col-6 col-md-3"><ProductCard :p="r" /></div></div></template>
  </div>
</template>
