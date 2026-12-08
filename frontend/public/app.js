// Khởi động ứng dụng Vue: nạp các file .vue trực tiếp từ /src (không cần build, không cần npm install)
const fail = msg => { document.getElementById('app').innerHTML = '<div class="p-4"><h5 class="text-danger">Không thể khởi động website</h5><pre class="text-danger small">' + msg + '</pre></div>' }

if (typeof Vue === 'undefined' || typeof VueRouter === 'undefined' || typeof bootstrap === 'undefined' || typeof Chart === 'undefined' || !window['vue3-sfc-loader']) {
  fail('Không tải được thư viện từ CDN (Vue, Bootstrap...). Hãy kiểm tra kết nối Internet rồi tải lại trang (Ctrl+F5).')
} else {
  const options = {
    moduleCache: { vue: Vue, 'vue-router': VueRouter, bootstrap, 'chart.js': { Chart, registerables: [] } },
    async getFile(url) {
      const res = await fetch(url)
      if (!res.ok) throw new Error(res.statusText + ' ' + url)
      return { getContentData: bin => (bin ? res.arrayBuffer() : res.text()) }
    },
    addStyle(css) { const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s) }
  }
  const load = p => window['vue3-sfc-loader'].loadModule(p, options)

  ;(async () => {
    try {
      const { store, init } = await load('/src/store.mjs')
      await init()
      const names = ['Home', 'Shop', 'Product', 'Cart', 'Checkout', 'Auth', 'Account', 'OrderDetail', 'NotFound',
        'admin/Dashboard', 'admin/Products', 'admin/Categories', 'admin/Orders', 'admin/Customers', 'admin/Vouchers', 'admin/Staff']
      const [App, ...V] = await Promise.all(['App', ...names.map(n => 'views/' + n)].map(n => load(`/src/${n}.vue`)))
      const [Home, Shop, Product, Cart, Checkout, Auth, Account, OrderDetail, NotFound, ADash, AProd, ACat, AOrd, ACus, AVou, AStaff] = V

      // meta.auth: cần đăng nhập · meta.staff: Admin + Nhân viên · meta.admin: chỉ Admin
      const router = VueRouter.createRouter({
        history: VueRouter.createWebHashHistory(),
        scrollBehavior: () => ({ top: 0 }),
        routes: [
          { path: '/', component: Home, meta: { title: 'Trang chủ' } },
          { path: '/shop', component: Shop, meta: { title: 'Cửa hàng' } },
          { path: '/product/:id', component: Product, meta: { title: 'Sản phẩm' } },
          { path: '/cart', component: Cart, meta: { title: 'Giỏ hàng' } },
          { path: '/checkout', component: Checkout, meta: { auth: 1, title: 'Thanh toán' } },
          { path: '/login', component: Auth, meta: { title: 'Đăng nhập' } },
          { path: '/register', component: Auth, meta: { title: 'Đăng ký' } },
          { path: '/account', component: Account, meta: { auth: 1, title: 'Tài khoản' } },
          { path: '/account/orders/:id', component: OrderDetail, meta: { auth: 1, title: 'Chi tiết đơn hàng' } },
          { path: '/admin', component: ADash, meta: { staff: 1, title: 'Tổng quan' } },
          { path: '/admin/products', component: AProd, meta: { staff: 1, title: 'Quản lý sản phẩm' } },
          { path: '/admin/categories', component: ACat, meta: { staff: 1, title: 'Danh mục' } },
          { path: '/admin/orders', component: AOrd, meta: { staff: 1, title: 'Quản lý đơn hàng' } },
          { path: '/admin/customers', component: ACus, meta: { staff: 1, title: 'Khách hàng' } },
          { path: '/admin/vouchers', component: AVou, meta: { staff: 1, admin: 1, title: 'Voucher' } },
          { path: '/admin/staff', component: AStaff, meta: { staff: 1, admin: 1, title: 'Tài khoản quản trị' } },
          { path: '/:pathMatch(.*)*', component: NotFound, meta: { title: 'Không tìm thấy trang' } }
        ]
      })
      router.beforeEach(to => {
        const u = store.user
        if ((to.meta.auth || to.meta.staff) && !u) return { path: '/login', query: { next: to.fullPath } }
        if (to.meta.staff && !['admin', 'staff'].includes(u.role)) return '/'
        if (to.meta.admin && u.role !== 'admin') return '/admin'
      })
      router.afterEach(to => { document.title = (to.meta.title ? to.meta.title + ' · ' : '') + 'CosplayVerse' })

      Vue.createApp(App).use(router).mount('#app')
    } catch (e) {
      fail(e.message)
      console.error(e)
    }
  })()
}
