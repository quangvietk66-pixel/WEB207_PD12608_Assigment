<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { store, login, run, toast } from '../store.mjs'

const route = useRoute(), router = useRouter()
const reg = computed(() => route.path === '/register')
const f = ref({ username: '', password: '', name: '', phone: '', email: '' })
const demos = [['khachhang', 'Khach@123', 'Khách'], ['nhanvien', 'Staff@123', 'Nhân viên'], ['admin', 'Admin@123', 'Admin']]
const busy = ref(false)

async function submit() {
  busy.value = true
  await run(() => login({ ...f.value }, reg.value))
  busy.value = false
  if (store.user) { toast('Xin chào ' + store.user.name); router.push(route.query.next || (['admin', 'staff'].includes(store.user.role) ? '/admin' : '/')) }
}
const fill = d => { f.value.username = d[0]; f.value.password = d[1] }
</script>

<template>
  <div class="authbox cardx p-4">
    <h3 class="fw-bold text-center mb-1">{{ reg ? 'Tạo tài khoản' : 'Đăng nhập' }}</h3>
    <p class="text-center text-muted small">🎭 CosplayVerse</p>
    <div v-if="reg">
      <input v-model="f.name" class="form-control mb-2" placeholder="Họ tên *" />
      <input v-model="f.phone" class="form-control mb-2" placeholder="Số điện thoại" inputmode="numeric" />
      <input v-model="f.email" class="form-control mb-2" placeholder="Email" type="email" />
    </div>
    <input v-model="f.username" class="form-control mb-2" placeholder="Tên đăng nhập" autocomplete="username" />
    <input v-model="f.password" type="password" class="form-control mb-3" :placeholder="reg ? 'Mật khẩu (≥ 6 ký tự)' : 'Mật khẩu'" autocomplete="current-password" @keyup.enter="submit" />
    <button class="btn btn-primary w-100 btn-lg" :disabled="busy" @click="submit">{{ reg ? 'Đăng ký' : 'Đăng nhập' }}</button>
    <div class="text-center mt-3 small">{{ reg ? 'Đã có tài khoản?' : 'Chưa có tài khoản?' }} <RouterLink :to="{ path: reg ? '/login' : '/register', query: route.query }">{{ reg ? 'Đăng nhập' : 'Đăng ký' }}</RouterLink></div>
    <div v-if="!reg" class="small text-muted text-center mt-3 border-top pt-3">
      Tài khoản demo (bấm để điền sẵn):
      <div class="d-flex gap-2 justify-content-center mt-2"><button v-for="d in demos" :key="d[0]" class="btn btn-sm btn-light border" @click="fill(d)">{{ d[2] }}</button></div>
    </div>
  </div>
</template>
