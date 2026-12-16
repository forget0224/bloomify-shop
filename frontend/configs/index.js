export const PORT = 6005
export const DEV = true

// express 的位置
// 正式環境在 Cloudflare 設定 NEXT_PUBLIC_BACKEND_URL（例如 https://api.bloomify.example.com）
// 注意：NEXT_PUBLIC_ 變數是在 build 時寫入，修改後要重新部署
export const BACKEND_URL = (
  process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3005'
).replace(/\/+$/, '')
export const apiBaseUrl = `${BACKEND_URL}/api`
export const avatarBaseUrl = `${BACKEND_URL}/avatar`
