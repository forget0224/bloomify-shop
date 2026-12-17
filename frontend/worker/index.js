// Cloudflare Pages 的 _worker.js：把後端相關的請求轉送到 Railway
// （npm run build 結束時由 scripts/postbuild-cloudflare.js 複製到 out/_worker.js）
//
// 為什麼需要：沒有自己的網域時，前端在 xxx.pages.dev、後端在 xxx.up.railway.app，
// 瀏覽器會把它們當成兩個網站，Safari / iPhone 會擋掉登入用的 cookie。
// 讓所有請求都走前端的網址，再由這裡轉給後端，瀏覽器就只看到一個網站。
//
// 只有 out/_routes.json 列出的路徑會進到這裡（見 postbuild-cloudflare.js），
// 其他網頁、圖片、JS 都直接由 Cloudflare 靜態資源提供，不經過這段程式。
//
// 需要在 Cloudflare Pages 後台設定（設定 → 變數和機密，正式環境）：
//   BACKEND_ORIGIN  後端網址，例如 https://bloomify-shop-production.up.railway.app（文字）
//   PROXY_SECRET    一串長亂數，要和 Railway 後端的 PROXY_SECRET 一樣（Secret）

// 和 _routes.json 對應的路徑
const PROXY_PREFIXES = ['/api', '/uploads/', '/avatar/', '/member/avatar/']

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const isBackend = PROXY_PREFIXES.some(
      (p) =>
        url.pathname === p ||
        url.pathname.startsWith(p.endsWith('/') ? p : p + '/')
    )
    if (!isBackend) return env.ASSETS.fetch(request)

    if (!env.BACKEND_ORIGIN) {
      return Response.json(
        { status: 'error', message: '尚未設定 BACKEND_ORIGIN' },
        { status: 500 }
      )
    }

    const target = new URL(url.pathname + url.search, env.BACKEND_ORIGIN)
    const headers = new Headers(request.headers)
    headers.delete('host')
    // 告訴後端訪客真正的 IP（請求頻率限制用），並附上密碼證明是這裡轉送的
    headers.set('x-client-ip', request.headers.get('cf-connecting-ip') || '')
    headers.set('x-proxy-secret', env.PROXY_SECRET || '')

    const hasBody = !['GET', 'HEAD'].includes(request.method)
    const res = await fetch(target, {
      method: request.method,
      headers,
      body: hasBody ? request.body : undefined,
      // 後端的轉址（例如圖片轉到 R2）直接交給瀏覽器處理
      redirect: 'manual',
    })
    // 原樣回傳狀態碼與標頭（包含登入用的 Set-Cookie）
    return new Response(res.body, res)
  },
}
