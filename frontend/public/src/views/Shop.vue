<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { store } from '../store.mjs'
import ProductCard from '../components/ProductCard.vue'
import Pager from '../components/Pager.vue'

const route = useRoute()
const q = ref(route.query.q || ''), cat = ref(+route.query.cat || 0), sizes = ref([]), color = ref(''), min = ref(''), max = ref('')
const stock = ref(false), sort = ref(''), page = ref(1), per = ref(8), showFilter = ref(false)
watch(() => route.query, r => { q.value = r.q || ''; cat.value = +r.cat || 0 })

const allSizes = computed(() => [...new Set(store.products.flatMap(p => p.variants.map(v => v.size)))])
const allColors = computed(() => [...new Set(store.products.flatMap(p => p.variants.map(v => v.color)))])
const list = computed(() => {
  let r = store.products.filter(p => {
    if (cat.value && p.category_id !== cat.value) return false
    if (q.value && !(p.name + ' ' + p.description).toLowerCase().includes(q.value.toLowerCase())) return false
    if (min.value && p.price < +min.value) return false
    if (max.value && p.price > +max.value) return false
    // size & màu phải khớp trong CÙNG một biến thể
    return p.variants.some(v => (!sizes.value.length || sizes.value.includes(v.size)) && (!color.value || v.color === color.value) && (!stock.value || v.stock > 0))
  })
  if (sort.value === 'new') r = [...r].sort((a, b) => b.id - a.id)
  else if (sort.value) r = [...r].sort((a, b) => (sort.value === 'asc' ? a.price - b.price : sort.value === 'desc' ? b.price - a.price : b.sold_count - a.sold_count))
  return r
})
watch([q, cat, sizes, color, min, max, stock, sort, per], () => (page.value = 1), { deep: true })
const pages = computed(() => Math.max(1, Math.ceil(list.value.length / per.value)))
const rows = computed(() => list.value.slice((page.value - 1) * per.value, page.value * per.value))
const reset = () => { q.value = ''; cat.value = 0; sizes.value = []; color.value = ''; min.value = max.value = ''; stock.value = false }
const toggle = s => (sizes.value = sizes.value.includes(s) ? sizes.value.filter(x => x !== s) : [...sizes.value, s])
</script>

<template>
  <div class="container pt-4">
    <div class="row g-4">
      <aside class="col-lg-3">
        <button class="btn btn-light border w-100 d-lg-none mb-2" @click="showFilter = !showFilter"><i class="bi bi-funnel me-1"></i>Bộ lọc</button>
        <div class="cardx p-3" :class="{ 'd-none d-lg-block': !showFilter }">
          <div class="d-flex justify-content-between mb-2"><b>Bộ lọc</b><a href="#" class="small" @click.prevent="reset">Xóa lọc</a></div>
          <input v-model="q" class="form-control mb-3" placeholder="Từ khóa..." />
          <div class="fw-semibold small mb-1">Danh mục</div>
          <div class="form-check"><input type="radio" class="form-check-input" :value="0" v-model="cat" id="c0" /><label for="c0" class="form-check-label">Tất cả</label></div>
          <div v-for="c in store.cats" :key="c.id" class="form-check"><input type="radio" class="form-check-input" :value="c.id" v-model="cat" :id="'c' + c.id" /><label :for="'c' + c.id" class="form-check-label">{{ c.icon }} {{ c.name }}</label></div>
          <div class="fw-semibold small mt-3 mb-1">Size</div>
          <div class="d-flex gap-1 flex-wrap"><button v-for="s in allSizes" :key="s" class="opt py-1 px-2" :class="{ on: sizes.includes(s) }" @click="toggle(s)">{{ s }}</button></div>
          <div class="fw-semibold small mt-3 mb-1">Màu sắc</div>
          <select v-model="color" class="form-select"><option value="">Tất cả màu</option><option v-for="c in allColors" :key="c">{{ c }}</option></select>
          <div class="fw-semibold small mt-3 mb-1">Khoảng giá (₫)</div>
          <div class="d-flex gap-2"><input v-model="min" type="number" min="0" class="form-control" placeholder="Từ" /><input v-model="max" type="number" min="0" class="form-control" placeholder="Đến" /></div>
          <div class="form-check mt-3"><input type="checkbox" class="form-check-input" v-model="stock" id="st" /><label for="st" class="form-check-label">Chỉ còn hàng</label></div>
        </div>
      </aside>
      <section class="col-lg-9">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <span class="text-muted">{{ list.length }} sản phẩm</span>
          <select v-model="sort" class="form-select w-auto"><option value="">Mặc định</option><option value="new">Mới nhất</option><option value="best">Bán chạy</option><option value="asc">Giá tăng dần</option><option value="desc">Giá giảm dần</option></select>
        </div>
        <div v-if="!rows.length" class="cardx p-5 text-center text-muted">Không tìm thấy sản phẩm phù hợp 😢<div class="mt-2"><a href="#" @click.prevent="reset">Xóa bộ lọc</a></div></div>
        <div class="row g-3"><div v-for="p in rows" :key="p.id" class="col-6 col-md-4 col-xl-3"><ProductCard :p="p" /></div></div>
        <div class="cardx mt-3"><Pager v-model:page="page" v-model:per="per" :pages="pages" :total="list.length" /></div>
      </section>
    </div>
  </div>
</template>
