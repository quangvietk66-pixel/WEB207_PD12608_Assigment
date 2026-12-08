const options = {
  moduleCache: { vue: Vue, 'vue-router': VueRouter, bootstrap, 'chart.js': { Chart, registerables: [] } },
  async getFile(url) { const res = await fetch(url); if (!res.ok) throw new Error(res.statusText + ' ' + url); return { getContentData: bin => (bin ? res.arrayBuffer() : res.text()) } },
  addStyle(css) { const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s) }
}
const load = p => window['vue3-sfc-loader'].loadModule(p, options)
;(async () => {
  try {
    const { store, init } = await load('/src/store.mjs'); await init()
    const names = ['Home', 'Shop', 'Product', 'Cart', 'Checkout', 'Auth', 'Account', 'OrderDetail', 'admin/Dashboard', 'admin/Products', 'admin/Orders', 'admin/Customers', 'admin/Vouchers']
    const [App, ...V] = await Promise.all(['App', ...names.map(n => 'views/' + n)].map(n => load(`/src/${n}.vue`)))
    const [Home, Shop, Product, Cart, Checkout, Auth, Account, OrderDetail, ADash, AProd, AOrd, ACus, AVou] = V
    const router = VueRouter.createRouter({ history: VueRouter.createWebHashHistory(), scrollBehavior: () => ({ top: 0 }), routes: [
      { path: '/', component: Home }, { path: '/shop', component: Shop }, { path: '/product/:id', component: Product }, { path: '/cart', component: Cart },
      { path: '/checkout', component: Checkout, meta: { auth: 1 } }, { path: '/login', component: Auth }, { path: '/register', component: Auth },
      { path: '/account', component: Account, meta: { auth: 1 } }, { path: '/account/orders/:id', component: OrderDetail, meta: { auth: 1 } },
      { path: '/admin', component: ADash, meta: { staff: 1 } }, { path: '/admin/products', component: AProd, meta: { staff: 1 } }, { path: '/admin/orders', component: AOrd, meta: { staff: 1 } },
      { path: '/admin/customers', component: ACus, meta: { staff: 1 } }, { path: '/admin/vouchers', component: AVou, meta: { staff: 1, admin: 1 } }] })
    router.beforeEach(to => {
      const u = store.user
      if ((to.meta.auth || to.meta.staff) && !u) return { path: '/login', query: { next: to.fullPath } }
      if (to.meta.staff && !['admin', 'staff'].includes(u.role)) return '/'
      if (to.meta.admin && u.role !== 'admin') return '/admin'
    })
    Vue.createApp(App).use(router).mount('#app')
  } catch (e) { document.getElementById('app').innerHTML = '<pre class="p-4 text-danger">Lỗi tải ứng dụng: ' + e.message + '</pre>'; console.error(e) }
})()
