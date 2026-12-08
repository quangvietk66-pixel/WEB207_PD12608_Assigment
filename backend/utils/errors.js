class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status }
}
// bad('Thông báo', 404) -> ném lỗi, server trả JSON { message }
const bad = (message, status = 400) => { throw new HttpError(status, message) }
module.exports = { HttpError, bad }
