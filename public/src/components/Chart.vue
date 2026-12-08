<script setup>
import { ref, onMounted, watch, onBeforeUnmount } from 'vue'
import { Chart, registerables } from 'chart.js'
Chart.register(...registerables)
const props = defineProps({ type: String, labels: Array, data: Array, color: { type: String, default: '#ff5a1f' } })
const cv = ref(null); let ch
function build() {
  ch?.destroy()
  const ctx = cv.value.getContext('2d')
  const g = ctx.createLinearGradient(0, 0, 0, 200); g.addColorStop(0, props.color + '55'); g.addColorStop(1, props.color + '05')
  ch = new Chart(ctx, { type: props.type, data: { labels: props.labels, datasets: [{ data: props.data, borderColor: props.color, backgroundColor: props.type === 'line' ? g : props.color + 'cc', fill: true, tension: 0.4, borderRadius: 6, pointRadius: 0, borderWidth: 2.5 }] }, options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { display: false }, ticks: { maxTicksLimit: 8 } }, y: { beginAtZero: true, border: { display: false }, grid: { color: '#eef0f5' } } } } })
}
onMounted(build); watch(() => [props.labels, props.data], build); onBeforeUnmount(() => ch?.destroy())
</script>
<template><div style="height:200px"><canvas ref="cv"></canvas></div></template>
