// Bộ định tuyến tối giản: route('GET', '/api/x/:id', ...middleware, controller)
const table = []

function route(method, pattern, ...handlers) {
  const opts = typeof handlers[0] === 'object' ? handlers.shift() : {} // tùy chọn: { limit: số byte tối đa của body }
  table.push({ method, opts, handlers, re: new RegExp('^' + pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '/?$') })
}

function find(method, pathname) {
  for (const r of table) {
    if (r.method !== method) continue
    const m = r.re.exec(pathname)
    if (m) return { route: r, params: m.groups || {} }
  }
  return null
}
module.exports = { route, find, table }
