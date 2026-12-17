// next build（output: 'export'）之後執行，準備給 Cloudflare Pages 的檔案
const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const outDir = path.join(root, 'out')

// 1. 動態路由會產生 out/shop/[pid].html 這種含中括號的檔名，
//    Cloudflare 對這種檔名會一直轉址，所以複製一份成 _pid.html，
//    再由 public/_redirects 把 /shop/123 交給 /shop/_pid。
const pages = ['shop/[pid].html', 'course/[cid].html', 'custom/[tid].html']

for (const page of pages) {
  const src = path.join(outDir, page)
  if (!fs.existsSync(src)) {
    console.error(`找不到 ${page}，請確認 next build 是否成功`)
    process.exit(1)
  }
  const dest = src.replace(/\[(\w+)\]\.html$/, '_$1.html')
  fs.copyFileSync(src, dest)
  console.log(`${page} -> ${path.relative(outDir, dest).replace(/\\/g, '/')}`)
}

// 2. 把轉送後端的程式放進輸出資料夾，Cloudflare Pages 會用 _worker.js 處理請求
fs.copyFileSync(
  path.join(root, 'worker', 'index.js'),
  path.join(outDir, '_worker.js')
)
console.log('worker/index.js -> _worker.js')

// 3. 只有這些路徑交給 _worker.js，其他網址直接提供靜態檔案。
//    經過 _worker.js 的請求不會套用 _redirects，所以範圍要限縮在後端路徑。
//    要和 worker/index.js 的 PROXY_PREFIXES 一致。
const routes = {
  version: 1,
  include: ['/api', '/api/*', '/uploads/*', '/avatar/*', '/member/avatar/*'],
  exclude: [],
}
fs.writeFileSync(
  path.join(outDir, '_routes.json'),
  JSON.stringify(routes, null, 2) + '\n'
)
console.log('_routes.json 已建立')
