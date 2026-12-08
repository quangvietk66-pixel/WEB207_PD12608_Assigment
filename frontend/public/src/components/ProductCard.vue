<script setup>
import { money } from '../store.mjs'
const props = defineProps({ p: Object })
const colors = () => [...new Map(props.p.variants.map(v => [v.color_hex, v])).values()]
const out = () => props.p.variants.every(v => v.stock <= 0)
const off = () => (props.p.old_price ? Math.round((1 - props.p.price / props.p.old_price) * 100) : 0)
</script>

<template>
  <RouterLink :to="'/product/' + p.id" class="pc text-decoration-none">
    <div class="pc-img">
      <img :src="p.image" :alt="p.name" loading="lazy" />
      <span v-if="p.badge" class="badge-x">{{ p.badge }}</span>
      <span v-if="off() > 0" class="badge-off">-{{ off() }}%</span>
      <span v-if="out()" class="soldout">Hết hàng</span>
    </div>
    <div class="pc-body">
      <div class="pc-name">{{ p.name }}</div>
      <div><b class="text-danger">{{ money(p.price) }}</b> <s v-if="p.old_price" class="text-muted small ms-1">{{ money(p.old_price) }}</s></div>
      <div class="d-flex gap-1 mt-2 align-items-center"><span v-for="c in colors()" :key="c.color_hex" class="dot" :style="{ background: c.color_hex }"></span><span v-if="p.sold_count" class="ms-auto small text-muted">Đã bán {{ p.sold_count }}</span></div>
    </div>
  </RouterLink>
</template>
