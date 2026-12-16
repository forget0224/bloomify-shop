// 部署相關設定：網址、CORS、cookie 都從環境變數讀取
// 本機開發時不設定這些變數，會沿用原本 localhost 的值
import 'dotenv/config.js'

const trimSlash = (url) => url.replace(/\/+$/, '')

export const isProduction = process.env.NODE_ENV === 'production'

// 前端網址（Cloudflare 上的 Next.js），例如 https://bloomify.example.com
export const FRONTEND_URL = trimSlash(
  process.env.FRONTEND_URL || 'http://localhost:3000'
)

// 後端對外網址（Railway），例如 https://api.bloomify.example.com
export const BACKEND_URL = trimSlash(
  process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 3005}`
)

// 允許跨來源請求的網址：預設的本機網址 + FRONTEND_URL + CORS_ORIGINS(逗號分隔)
export const corsOrigins = [
  ...new Set(
    [
      'http://localhost:3000',
      'https://localhost:9000',
      'http://127.0.0.1:3000',
      'https://payment-stage.ecpay.com.tw',
      FRONTEND_URL,
      ...(process.env.CORS_ORIGINS || '').split(','),
    ]
      .map((s) => trimSlash(s.trim()))
      .filter(Boolean)
  ),
]

// cookie 設定
// 前後端在不同網站時（例如 xxx.pages.dev 與 xxx.up.railway.app）需要 SameSite=None + Secure
// 前後端在同一個網域的子網域時（例如 www.example.com 與 api.example.com），可設 COOKIE_SAMESITE=lax
const sameSite =
  process.env.COOKIE_SAMESITE || (isProduction ? 'none' : undefined)

export const cookieOptions = sameSite
  ? {
      httpOnly: true,
      sameSite,
      secure: isProduction || sameSite === 'none',
    }
  : { httpOnly: true }

export const SESSION_SECRET =
  process.env.SESSION_SECRET || 'dev-only-session-secret'

if (isProduction && !process.env.SESSION_SECRET) {
  console.warn('WARN - 正式環境請設定 SESSION_SECRET 環境變數')
}
