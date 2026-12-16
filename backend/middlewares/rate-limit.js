// 限制同一個 IP 的請求頻率，避免被大量灌請求（Railway 依用量計費、R2 依儲存量計費）
// 超過上限會回 429，前端會顯示 message
import { rateLimit } from 'express-rate-limit'
import { timingSafeEqual } from 'crypto'
import 'dotenv/config.js'

// 請求經過 Cloudflare 轉送（frontend/worker/index.js）時，
// 後端看到的 IP 都是 Cloudflare 的，要改用轉送程式附上的 x-client-ip。
// 只有帶著正確 PROXY_SECRET 的請求才採信，避免有人自己偽造 IP 繞過限制。
const PROXY_SECRET = process.env.PROXY_SECRET || ''

const sameSecret = (value) => {
  if (!PROXY_SECRET || typeof value !== 'string') return false
  const a = Buffer.from(value)
  const b = Buffer.from(PROXY_SECRET)
  return a.length === b.length && timingSafeEqual(a, b)
}

export const clientIp = (req) => {
  const forwarded = req.get('x-client-ip')
  if (forwarded && sameSecret(req.get('x-proxy-secret'))) return forwarded
  return req.ip
}

const make = (windowMs, limit, message) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    keyGenerator: clientIp,
    message: { status: 'error', message },
  })

// 所有 API：每分鐘 300 次（一般瀏覽用不到這麼多）
export const apiLimiter = make(60 * 1000, 300, '請求太頻繁，請稍後再試')

// 會上傳檔案的 API（下單、上傳頭像）：每 10 分鐘 10 次
export const uploadLimiter = make(
  10 * 60 * 1000,
  10,
  '上傳太頻繁，請 10 分鐘後再試'
)

// 登入、註冊、寄驗證碼：每 15 分鐘 20 次（防止猜密碼、被拿來大量寄信）
export const authLimiter = make(
  15 * 60 * 1000,
  20,
  '嘗試次數太多，請 15 分鐘後再試'
)
