<script setup>
import { computed } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { store, logout, cartCount, tier, isAdmin } from './store.mjs'
const route = useRoute(), router = useRouter()
const inAdmin = computed(() => route.path.startsWith('/admin'))
// [đường dẫn, icon, tên, chỉ Admin?]
const NAV = [
  ['/admin', 'bi-grid-1x2-fill', 'Tổng quan'], ['/admin/products', 'bi-bag-heart-fill', 'Sản phẩm'], ['/admin/categories', 'bi-tags-fill', 'Danh mục'],
  ['/admin/orders', 'bi-receipt', 'Đơn hàng'], ['/admin/customers', 'bi-people-fill', 'Khách hàng'],
  ['/admin/vouchers', 'bi-ticket-perforated-fill', 'Voucher', true], ['/admin/staff', 'bi-shield-lock-fill', 'Tài khoản QT', true]
]
const items = computed(() => NAV.filter(n => !n[3] || isAdmin()))
const out = async () => { await logout(); router.push('/') }
const search = e => { router.push({ path: '/shop', query: { q: e.target.value } }) }
</script>

<template>
  <!-- ===== KHU QUẢN TRỊ ===== -->
  <div v-if="inAdmin" class="shell">
    <aside class="side">
      <div class="brand"><img src="/src/assets/logo.svg" alt="" width="30" height="30" /><span>Cosplay<b>Verse</b></span></div>
      <nav class="side-nav"><RouterLink v-for="n in items" :key="n[0]" :to="n[0]" class="nav-item"><i :class="['bi', n[1]]"></i><span>{{ n[2] }}</span></RouterLink></nav>
      <div class="side-foot">
        <div class="fw-semibold text-white text-truncate">{{ store.user?.name }}</div>
        <div class="small text-white-50 mb-2">{{ isAdmin() ? 'Quản trị viên' : 'Nhân viên bán hàng' }}</div>
        <RouterLink to="/" class="btn btn-sm btn-outline-light w-100 mb-1">Về cửa hàng</RouterLink>
        <button class="btn btn-sm btn-primary w-100" @click="out">Đăng xuất</button>
      </div>
    </aside>
    <main class="main"><RouterView /></main>
  </div>

  <!-- ===== CỬA HÀNG ===== -->
  <div v-else class="d-flex flex-column min-vh-100">
    <header class="topbar sticky-top">
      <div class="container d-flex align-items-center gap-3 py-2">
        <RouterLink to="/" class="logo text-decoration-none d-flex align-items-center gap-2"><img src="/src/assets/logo.svg" alt="" width="32" height="32" />Cosplay<b>Verse</b></RouterLink>
        <nav class="d-none d-md-flex gap-3 ms-3"><RouterLink to="/" class="tl">Trang chủ</RouterLink><RouterLink to="/shop" class="tl">Cửa hàng</RouterLink></nav>
        <div class="input-group ms-auto d-none d-md-flex" style="max-width:300px">
          <span class="input-group-text bg-white border-end-0"><i class="bi bi-search"></i></span>
          <input class="form-control border-start-0" placeholder="Tìm sản phẩm..." @keyup.enter="search" />
        </div>
        <RouterLink to="/cart" class="btn btn-light border position-relative ms-auto ms-md-0" title="Giỏ hàng">
          <i class="bi bi-bag"></i>
          <span v-if="cartCount()" class="badge rounded-pill bg-danger position-absolute top-0 start-100 translate-middle">{{ cartCount() }}</span>
        </RouterLink>
        <div v-if="store.user" class="dropdown">
          <button class="btn btn-light border dropdown-toggle" data-bs-toggle="dropdown"><i class="bi bi-person-circle me-1"></i>{{ store.user.name.split(' ').pop() }}</button>
          <ul class="dropdown-menu dropdown-menu-end">
            <li class="dropdown-header">{{ tier(store.user.points) }} · {{ store.user.points }} điểm</li>
            <li><RouterLink class="dropdown-item" to="/account">Tài khoản & đơn hàng</RouterLink></li>
            <li v-if="['admin', 'staff'].includes(store.user.role)"><RouterLink class="dropdown-item" to="/admin">Trang quản trị</RouterLink></li>
            <li><hr class="dropdown-divider" /></li>
            <li><a class="dropdown-item text-danger" href="#" @click.prevent="out">Đăng xuất</a></li>
          </ul>
        </div>
        <RouterLink v-else to="/login" class="btn btn-primary">Đăng nhập</RouterLink>
      </div>
      <!-- Thanh tìm kiếm + menu cho điện thoại -->
      <div class="container pb-2 d-md-none d-flex gap-2">
        <RouterLink to="/" class="btn btn-sm btn-light border">Trang chủ</RouterLink>
        <RouterLink to="/shop" class="btn btn-sm btn-light border">Cửa hàng</RouterLink>
        <input class="form-control form-control-sm" placeholder="Tìm sản phẩm..." @keyup.enter="search" />
      </div>
    </header>
    <main class="flex-grow-1"><RouterView /></main>
    <footer class="foot mt-5">
      <div class="container py-4 d-flex justify-content-between flex-wrap gap-2">
        <div><b>🎭 CosplayVerse</b><div class="small text-white-50">Áo quần · Tóc giả · Phụ kiện cosplay – Đà Nẵng</div></div>
        <div class="small text-white-50">Thanh toán COD / QR · Giao hàng toàn quốc · Tích điểm đổi ưu đãi</div>
      </div>
    </footer>
  </div>

  <div v-if="store.toast" class="toastx" :class="'t-' + store.toast.type" role="status">{{ store.toast.msg }}</div>
</template>
