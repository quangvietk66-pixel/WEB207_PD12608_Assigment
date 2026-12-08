<script setup>
const props = defineProps({ page: Number, per: Number, pages: Number, total: Number })
const emit = defineEmits(['update:page', 'update:per'])
</script>
<template>
  <div class="d-flex justify-content-between align-items-center p-3 flex-wrap gap-2">
    <span class="text-muted small">{{ total }} mục</span>
    <ul class="pagination pagination-sm mb-0">
      <li class="page-item" :class="{ disabled: page === 1 }"><a class="page-link" href="#" @click.prevent="emit('update:page', page - 1)"><i class="bi bi-chevron-left"></i></a></li>
      <li v-for="p in pages" :key="p" class="page-item" :class="{ active: p === page }"><a class="page-link" href="#" @click.prevent="emit('update:page', p)">{{ p }}</a></li>
      <li class="page-item" :class="{ disabled: page === pages }"><a class="page-link" href="#" @click.prevent="emit('update:page', page + 1)"><i class="bi bi-chevron-right"></i></a></li>
    </ul>
    <select :value="per" @change="emit('update:per', +$event.target.value)" class="form-select form-select-sm w-auto"><option :value="8">8 / trang</option><option :value="10">10 / trang</option><option :value="20">20 / trang</option></select>
  </div>
</template>
