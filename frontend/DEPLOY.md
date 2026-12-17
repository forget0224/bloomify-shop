# 前端部署到 Cloudflare Pages

後端、資料庫、R2 的設定見 `../backend/DEPLOY.md`。

## 運作方式

- `next.config.js` 設定 `output: 'export'`，`npm run build` 會輸出純靜態網站到 `out/`。
- `npm run build` 結束後會自動執行 `scripts/postbuild-cloudflare.js`：
  - 把 `shop/[pid].html` 等動態路由頁面複製成 `shop/_pid.html`；
  - 把 `worker/index.js` 複製成 `out/_worker.js`；
  - 產生 `out/_routes.json`，只讓 `/api`、`/uploads`、`/avatar`、`/member/avatar` 經過 `_worker.js`。
- `public/_redirects` 把 `/shop/123`、`/course/7`、`/custom/5` 交給這些頁面，前端再讀網址參數。
- `_worker.js` 把後端路徑轉送到 Railway。其他網址都是靜態檔案，不經過程式
  （經過 `_worker.js` 的請求不會套用 `_redirects`，所以 `_routes.json` 只列後端路徑）。
- 正式版的前端用自己的網址呼叫 `/api/...`（`configs/index.js`），瀏覽器只看到一個網站，Safari / iPhone 也能登入。
  本機 `npm run dev` 時仍然直接連 `http://localhost:3005`。

## 方法 A：連結 GitHub 自動部署（建議）

1. 程式碼在 GitHub 的 `forget0224/bloomify-shop`（前後端同一個 repo）。
2. Cloudflare 後台 → **Workers 和 Pages → 建立 → Pages → 連線到 Git** → 選 `bloomify-shop`。
3. 設定：
   - 專案名稱：`bloomify-shop`（網址是 `bloomify-shop.pages.dev`；`bloomify` 已被其他人用走）
   - 生產分支：`main`
   - 架構預設：無
   - 組建命令：`npm run build`
   - 組建輸出目錄：`out`
   - 根目錄：`frontend`
4. **環境變數**（建置與執行都會用到）：
   - `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` = Google Maps 金鑰（建置時寫進前端）
   - `BACKEND_ORIGIN`（文字）= Railway 後端網址，例如 `https://bloomify-shop-production.up.railway.app`
   - `PROXY_SECRET`（加密）= 和 Railway 後端的 `PROXY_SECRET` 一樣的長亂數
   - 改完變數要到「部署」重新部署一次才會生效。
5. 前端網址填回 Railway 後端的 `FRONTEND_URL`、`BACKEND_URL`、`LINE_PAY_RETURN_HOST` 等網址變數。
6. 打開 `https://<前端網址>/api/`，看到後端的回應就代表轉送正常。

## 方法 B：從自己電腦部署

wrangler 最新版需要 Node.js 22 以上。

```bash
npx wrangler login
npm run deploy   # = npm run build && npx wrangler pages deploy out --project-name bloomify-shop
```

注意：專案要放在 NTFS 格式的磁碟（例如 C 槽）。放在 exFAT 格式的磁碟時，Windows 上 `next build` 會出現
`EISDIR: illegal operation on a directory, readlink` 錯誤。

## 本機預覽正式版

先在另一個終端機啟動後端（`backend/` 執行 `npm run dev`），再：

```bash
npm run build
npx wrangler pages dev out --binding BACKEND_ORIGIN=http://localhost:3005 --binding PROXY_SECRET=local-test
```

打開 `http://localhost:8788`。

## 新增動態路由時

如果新增了 `pages/xxx/[id].js`，要同時：

1. 在 `scripts/postbuild-cloudflare.js` 的 `pages` 加上 `xxx/[id].html`。
2. 在 `public/_redirects` 加上 `/xxx/:id  /xxx/_id  200`，同一層的固定頁面要放在它前面。

## 新增要轉給後端的路徑時

同時改 `worker/index.js` 的 `PROXY_PREFIXES` 和 `scripts/postbuild-cloudflare.js` 的 `_routes.json`。
