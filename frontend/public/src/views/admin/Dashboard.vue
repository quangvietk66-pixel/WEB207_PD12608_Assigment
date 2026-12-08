<script setup>
import { ref, onMounted, watch } from 'vue'
import { api, run, money, fdate, ST, localDate, isAdmin } from '../../store.mjs'
import Chart from '../../components/Chart.vue'

const d = ref(null), group = ref('day')
const from = ref(localDate(new Date(Date.now() - 29 * 864e5))), to = ref(localDate())
const load = async () => (d.value = await run(() => api(`admin/stats?group=${group.value}&from=${from.value}&to=${to.value}`)))
onMounted(load)
watch([group, from, to], load)
const label = s => s.key.slice(-5)
</script>

<template>
  <div v-if="d">
    <div class="page-head">
      <div><h1>Tổng quan</h1><div class="text-muted small">Doanh thu, đơn hàng và sản phẩm bán chạy (không tính đơn đã hủy / đổi trả)</div></div>
      <div class="d-flex gap-2 flex-wrap">
        <select v-model="group" class="form-select w-auto"><option value="day">Theo ngày</option><option value="week">Theo tuần</option><option value="month">Theo tháng</option><option value="quarter">Theo quý</option></select>
        <input type="date" v-model="from" class="form-control w-auto" /><input type="date" v-model="to" class="form-control w-auto" />
      </div>
    </div>

    <div class="row g-3 mb-3">
      <div v-for="c in [['bi-currency-dollar', 'Doanh thu', money(d.totals.revenue)], ['bi-bag', 'Đơn hàng', d.totals.orders], ['bi-graph-up', 'Giá trị TB / đơn', money(d.totals.avg)], ['bi-hourglass-split', 'Chờ xác nhận', d.totals.pending], ['bi-people', 'Khách hàng', d.totals.customers]]" :key="c[1]" class="col-6 col-lg">
        <div class="cardx stat"><div class="lbl"><i :class="['bi', c[0]]"></i>{{ c[1] }}</div><div class="val">{{ c[2] }}</div></div>
      </div>
    </div>

    <div class="row g-3 mb-3">
      <div class="col-lg-7"><div class="cardx stat"><div class="lbl">Doanh thu (triệu ₫)</div><Chart type="line" :labels="d.series.map(label)" :data="d.series.map(s => +(s.revenue / 1e6).toFixed(2))" /></div></div>
      <div class="col-lg-5"><div class="cardx stat"><div class="lbl">Số đơn hàng</div><Chart type="bar" :labels="d.series.map(label)" :data="d.series.map(s => s.orders)" color="#3b82f6" /></div></div>
    </div>

    <div class="row g-3 mb-3">
      <div class="col-lg-7"><div class="cardx">
        <div class="p-3 fw-bold border-bottom">🔥 Sản phẩm bán chạy</div>
        <div v-if="!d.top.length" class="p-4 text-center text-muted">Chưa có đơn trong khoảng thời gian này</div>
        <div v-for="(t, i) in d.top" :key="t.name" class="d-flex align-items-center gap-3 p-3 border-bottom">
          <div class="rank" :class="'r' + (i + 1)">{{ i + 1 }}</div><img :src="t.image" :alt="t.name" class="thumb-sm" />
          <div class="flex-grow-1 fw-semibold">{{ t.name }}</div><div class="small">Đã bán <b>{{ t.qty }}</b></div><div class="fw-semibold" style="width:120px;text-align:right">{{ money(t.revenue) }}</div>
        </div>
      </div></div>
      <div class="col-lg-5"><div class="cardx stat"><div class="lbl">Doanh thu theo danh mục</div>
        <Chart v-if="d.byCategory.length" type="doughnut" :labels="d.byCategory.map(c => c.name)" :data="d.byCategory.map(c => c.value)" :height="240" />
        <div v-else class="text-muted text-center py-5">Chưa có dữ liệu</div>
      </div></div>
    </div>

    <div class="row g-3">
      <div class="col-lg-6"><div class="cardx">
        <div class="p-3 fw-bold border-bottom">⚠️ Sắp hết hàng <span v-if="d.totals.lowStock" class="pill s0 ms-1">{{ d.totals.lowStock }} biến thể</span></div>
        <div v-if="!d.lowStock.length" class="p-4 text-center text-muted">Tồn kho ổn định 👍</div>
        <div v-for="l in d.lowStock" :key="l.sku" class="d-flex justify-content-between p-3 border-bottom small"><span><b>{{ l.name }}</b><br /><span class="text-muted">{{ l.size }} / {{ l.color }} · {{ l.sku }}</span></span><span class="pill" :class="l.stock === 0 ? 's4' : 's0'">{{ l.stock === 0 ? 'Hết hàng' : 'Còn ' + l.stock }}</span></div>
        <div class="p-3 text-end"><RouterLink to="/admin/products" class="small">Quản lý tồn kho →</RouterLink></div>
      </div></div>
      <div class="col-lg-6"><div class="cardx">
        <div class="p-3 fw-bold border-bottom">🧾 Đơn hàng mới nhất</div>
        <div v-for="o in d.recent" :key="o.id" class="d-flex justify-content-between align-items-center p-3 border-bottom small"><span><b>#{{ o.code }}</b> · {{ o.name }}<br /><span class="text-muted">{{ fdate(o.createdAt) }}</span></span><span class="text-end"><span class="pill" :class="ST[o.status][1]">{{ ST[o.status][0] }}</span><div class="fw-semibold mt-1">{{ money(o.total) }}</div></span></div>
        <div class="p-3 text-end"><RouterLink to="/admin/orders" class="small">Xem tất cả đơn →</RouterLink></div>
      </div></div>
    </div>
  </div>
</template>
