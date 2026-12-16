# 前端部署到 Cloudflare

後端、資料庫、R2 的設定見 `../backend/DEPLOY.md`。

## 運作方式

- `next.config.js` 設定 `output: 'export'`，`npm run build` 會輸出純靜態網站到 `out/`。
- `npm run build` 結束後會自動執行 `scripts/postbuild-cloudflare.js`，
  把 `shop/[pid].html` 等動態路由頁面複製成 `shop/_pid.html`。
- `public/_redirects` 把 `/shop/123`、`/course/7`、`/custom/5` 交給這些頁面，前端再讀網址參數。
- `wrangler.jsonc` 設定 Cloudflare Workers 提供 `out/` 的靜態檔案；
  `/api`、`/uploads`、`/avatar`、`/member/avatar` 則交給 `worker/index.js` 轉送到 Railway 後端。
- 正式版的前端用自己的網址呼叫 `/api/...`（`configs/index.js`），瀏覽器只看到一個網站，Safari / iPhone 也能登入。
  本機 `npm run dev` 時仍然直接連 `http://localhost:3005`。

## 方法 A：連結 GitHub 自動部署（建議）

1. 程式碼在 GitHub 的 `forget0224/bloomify-shop`（前後端同一個 repo）。
2. Cloudflare 後台 → **Workers & Pages → Create → Import a repository** → 選 `bloomify-shop`。
3. 設定：
   - Build command：`npm run build`
   - Deploy command：`npx wrangler deploy`
   - Production branch：`main`
   - Root directory（或 Path）：`frontend`
4. **Build variables**（build 時用）加入：
   - `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` = Google Maps 金鑰
5. 部署完成後到 Worker 的 **Settings → Variables and Secrets**（執行時用）加入：
   - `BACKEND_ORIGIN`（文字）= Railway 後端網址，例如 `https://bloomify-shop-production.up.railway.app`
   - `PROXY_SECRET`（Secret）= 和 Railway 後端的 `PROXY_SECRET` 一樣的長亂數
6. 前端網址是 `https://bloomify.<你的帳號>.workers.dev`，填回 Railway 後端的 `FRONTEND_URL` 和 `BACKEND_URL`。
7. 打開 `https://<前端網址>/api/`，看到後端的回應就代表轉送正常。

## 方法 B：從自己電腦部署

wrangler 最新版需要 Node.js 22 以上。

```bash
npm run build
npx wrangler login
npx wrangler deploy
```

注意：專案要放在 NTFS 格式的磁碟（例如 C 槽）。放在 exFAT 格式的磁碟時，Windows 上 `next build` 會出現
`EISDIR: illegal operation on a directory, readlink` 錯誤。

## 本機預覽正式版

先在另一個終端機啟動後端（`backend/` 執行 `npm run dev`），再：

```bash
npm run build
npx wrangler dev --var BACKEND_ORIGIN:http://localhost:3005 --var PROXY_SECRET:local-test
```

打開 `http://localhost:8787`。

## 新增動態路由時

如果新增了 `pages/xxx/[id].js`，要同時：

1. 在 `scripts/postbuild-cloudflare.js` 的 `pages` 加上 `xxx/[id].html`。
2. 在 `public/_redirects` 加上 `/xxx/:id  /xxx/_id  200`，同一層的固定頁面要放在它前面。
