<script setup>
import { ref, onMounted, watch } from 'vue'
import { api, run, money } from '../../store.mjs'
import Chart from '../../components/Chart.vue'
const d = ref(null), group = ref('day'), from = ref(new Date(Date.now() - 29 * 864e5).toISOString().slice(0, 10)), to = ref(new Date().toISOString().slice(0, 10))
const load = async () => (d.value = await run(() => api(`admin/stats?group=${group.value}&from=${from.value}&to=${to.value}`)))
onMounted(load); watch([group, from, to], load)
</script>
<template>
  <div v-if="d"><div class="page-head"><div><h1>Tổng quan</h1><div class="text-muted small">Doanh thu & sản phẩm bán chạy</div></div>
    <div class="d-flex gap-2 flex-wrap"><select v-model="group" class="form-select w-auto"><option value="day">Theo ngày</option><option value="week">Theo tuần</option><option value="month">Theo tháng</option><option value="quarter">Theo quý</option></select><input type="date" v-model="from" class="form-control w-auto" /><input type="date" v-model="to" class="form-control w-auto" /></div></div>
    <div class="row g-3 mb-3"><div v-for="c in [['bi-currency-dollar', 'Doanh thu', money(d.totals.revenue)], ['bi-bag', 'Đơn hàng', d.totals.orders], ['bi-hourglass-split', 'Chờ xác nhận', d.totals.pending], ['bi-people', 'Khách hàng', d.totals.customers]]" :key="c[1]" class="col-6 col-lg-3"><div class="cardx stat"><div class="lbl"><i :class="['bi', c[0]]"></i>{{ c[1] }}</div><div class="val">{{ c[2] }}</div></div></div></div>
    <div class="row g-3 mb-3"><div class="col-lg-7"><div class="cardx stat"><div class="lbl">Doanh thu (triệu ₫)</div><Chart type="line" :labels="d.series.map(s => s.key.slice(-5))" :data="d.series.map(s => +(s.revenue / 1e6).toFixed(2))" /></div></div>
      <div class="col-lg-5"><div class="cardx stat"><div class="lbl">Số đơn hàng</div><Chart type="bar" :labels="d.series.map(s => s.key.slice(-5))" :data="d.series.map(s => s.orders)" color="#3b82f6" /></div></div></div>
    <div class="cardx"><div class="p-3 fw-bold border-bottom">🔥 Sản phẩm bán chạy <span v-if="d.totals.lowStock" class="pill s0 ms-2">{{ d.totals.lowStock }} biến thể sắp hết hàng</span></div>
      <div v-for="(t, i) in d.top" :key="t.name" class="d-flex align-items-center gap-3 p-3 border-bottom"><div class="rank" :class="'r' + (i + 1)">{{ i + 1 }}</div><img :src="t.image" style="width:44px;height:44px;border-radius:10px;object-fit:cover" /><div class="flex-grow-1 fw-semibold">{{ t.name }}</div><div class="small">Đã bán <b>{{ t.qty }}</b></div><div class="fw-semibold" style="width:120px;text-align:right">{{ money(t.revenue) }}</div></div></div></div>
</template>
