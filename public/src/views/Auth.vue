<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { store, login, run, toast } from '../store.mjs'
const route = useRoute(), router = useRouter()
const reg = computed(() => route.path === '/register')
const f = ref({ username: '', password: '', name: '', phone: '', email: '' })
async function submit() {
  await run(() => login({ ...f.value }, reg.value))
  if (store.user) { toast('Xin chào ' + store.user.name); router.push(route.query.next || (['admin', 'staff'].includes(store.user.role) ? '/admin' : '/')) }
}
</script>
<template>
  <div class="authbox cardx p-4"><h3 class="fw-bold text-center mb-1">{{ reg ? 'Tạo tài khoản' : 'Đăng nhập' }}</h3><p class="text-center text-muted small">🎭 CosplayVerse</p>
    <div v-if="reg"><input v-model="f.name" class="form-control mb-2" placeholder="Họ tên" /><input v-model="f.phone" class="form-control mb-2" placeholder="Số điện thoại" /><input v-model="f.email" class="form-control mb-2" placeholder="Email" /></div>
    <input v-model="f.username" class="form-control mb-2" placeholder="Tên đăng nhập" /><input v-model="f.password" type="password" class="form-control mb-3" placeholder="Mật khẩu" @keyup.enter="submit" />
    <button class="btn btn-primary w-100 btn-lg" @click="submit">{{ reg ? 'Đăng ký' : 'Đăng nhập' }}</button>
    <div class="text-center mt-3 small">{{ reg ? 'Đã có tài khoản?' : 'Chưa có tài khoản?' }} <RouterLink :to="{ path: reg ? '/login' : '/register', query: route.query }">{{ reg ? 'Đăng nhập' : 'Đăng ký' }}</RouterLink></div>
    <div v-if="!reg" class="small text-muted text-center mt-3 border-top pt-3">Demo: <b>khachhang</b>/Khach@123 · <b>admin</b>/Admin@123 · <b>nhanvien</b>/Staff@123</div></div>
</template>
