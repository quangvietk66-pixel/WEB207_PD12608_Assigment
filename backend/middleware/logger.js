// Ghi log gọn cho mỗi request API: METHOD /duong-dan  trạng-thái  thời-gian
function log(ctx, status, ms) {
  const who = ctx.user ? ctx.user.username : 'khách'
  console.log(`${new Date().toLocaleTimeString('vi-VN')}  ${ctx.method.padEnd(6)} ${ctx.url.pathname}  ${status}  ${ms}ms  (${who})`)
}
module.exports = { log }
