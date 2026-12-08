<script setup>
import { money } from '../store.mjs'
const props = defineProps({ p: Object })
const colors = () => [...new Map(props.p.variants.map(v => [v.color_hex, v])).values()]
const out = () => props.p.variants.every(v => v.stock <= 0)
</script>
<template>
  <RouterLink :to="'/product/' + p.id" class="pc text-decoration-none">
    <div class="pc-img"><img :src="p.image" :alt="p.name" /><span v-if="p.badge" class="badge-x">{{ p.badge }}</span><span v-if="out()" class="soldout">Hết hàng</span></div>
    <div class="pc-body"><div class="pc-name">{{ p.name }}</div>
      <div><b class="text-danger">{{ money(p.price) }}</b> <s v-if="p.old_price" class="text-muted small ms-1">{{ money(p.old_price) }}</s></div>
      <div class="d-flex gap-1 mt-2"><span v-for="c in colors()" :key="c.color_hex" class="dot" :style="{ background: c.color_hex }"></span></div></div>
  </RouterLink>
</template>
