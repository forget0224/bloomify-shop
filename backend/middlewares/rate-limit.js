// 限制同一個 IP 的請求頻率，避免被大量灌請求（Railway 依用量計費、R2 依儲存量計費）
// 超過上限會回 429，前端會顯示 message
import { rateLimit } from 'express-rate-limit'

const make = (windowMs, limit, message) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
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
