// next build（output: 'export'）之後執行
// 動態路由會產生 out/shop/[pid].html 這種含中括號的檔名，
// Cloudflare 靜態資源對這種檔名會一直轉址，所以複製一份成 _pid.html，
// 再由 public/_redirects 把 /shop/123 交給 /shop/_pid。
const fs = require('fs')
const path = require('path')

const outDir = path.join(__dirname, '..', 'out')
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
