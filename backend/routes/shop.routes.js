const { route } = require('./router')
const auth = require('../middleware/auth')
const shop = require('../controllers/shop.controller')
const orders = require('../controllers/orders.controller')
const payments = require('../controllers/payments.controller')

route('GET', '/api/health', shop.health)
route('GET', '/api/catalog', shop.catalog)
route('GET', '/api/vouchers/available', auth.login, shop.availableVouchers)
route('POST', '/api/vouchers/check', auth.login, shop.checkVoucher)

route('POST', '/api/orders', auth.login, orders.create)
route('GET', '/api/my/orders', auth.login, orders.list)
route('GET', '/api/my/orders/:id', auth.login, orders.detail)
route('POST', '/api/my/orders/:id/cancel', auth.login, orders.cancel)

// Webhook ngân hàng (SePay gọi vào, tự xác thực bằng API Key)
route('POST', '/api/webhooks/sepay', payments.sepay)
