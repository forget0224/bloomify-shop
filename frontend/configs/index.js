export const PORT = 6005
export const DEV = true

// express 的位置
// - 本機開發（npm run dev）：預設 http://localhost:3005
// - 正式版（npm run build）：預設空字串，也就是用前端自己的網址呼叫 /api/...，
//   再由 Cloudflare 的 worker/index.js 轉給 Railway 後端（瀏覽器只看到一個網站，登入 cookie 不會被擋）
// 要直接連到別的後端網址時，可設定 NEXT_PUBLIC_BACKEND_URL（build 時寫入，修改後要重新部署）
const fallback =
  process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3005'
export const BACKEND_URL = (
  process.env.NEXT_PUBLIC_BACKEND_URL ?? fallback
).replace(/\/+$/, '')
export const apiBaseUrl = `${BACKEND_URL}/api`
export const avatarBaseUrl = `${BACKEND_URL}/avatar`
