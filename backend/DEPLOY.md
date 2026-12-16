# Bloomify 部署說明（Cloudflare + Railway）

| 部分 | 放在哪 | 專案 |
|---|---|---|
| 前端 Next.js（靜態輸出） | Cloudflare Workers 靜態資源 | `frontend/` |
| 上傳的圖片 | Cloudflare R2 | （後端寫入） |
| 後端 Express | Railway | `backend/` |
| 資料庫 MySQL | Railway MySQL | 匯入 SQL 檔 |

### 沒有自己的網域：由 Cloudflare 轉送後端請求

```
訪客瀏覽器 ──> https://bloomify.<你的帳號>.workers.dev （Cloudflare，唯一對外網址）
                 ├─ 網頁、JS、圖片      → 直接由 Cloudflare 提供
                 └─ /api、/uploads、/avatar、/member/avatar
                                         → frontend/worker/index.js 轉送
                                         → https://xxx.up.railway.app （Railway 後端）
```

前端和後端在不同網址時，Safari / iPhone 會擋掉登入 cookie。
所以訪客只連前端的網址，後端請求由 Cloudflare 轉給 Railway，瀏覽器只看到一個網站，所有瀏覽器都能登入。
轉送程式會附上訪客真正的 IP 和 `PROXY_SECRET`，讓後端的請求頻率限制以訪客為單位計算。

以後買了網域，這個架構照用，只要在 Cloudflare 加上自訂網域，再把下面的 `FRONTEND_URL`、`BACKEND_URL` 改成新網址。

---

## 0. 先處理外洩的密鑰

舊的 `Bloomify-node` repo 的 `.env.sample` 有真實的 Gmail 應用程式密碼、LINE、LINE Pay、綠界金鑰，舊的前端 repo 也有 Google Maps 金鑰。
舊 repo 已改成 private，新的 `bloomify-shop` 是乾淨的紀錄；但這些密碼公開過一段時間，仍然要換掉：

1. 到 Google 帳戶 → 安全性 → 應用程式密碼，撤銷舊的那組，產生新的。
2. LINE Login / LINE Pay 的 Channel Secret 到 LINE Developers 後台重新產生。
3. 綠界目前是公開測試帳號，可以不用處理。

---

## 1. 資料庫（Railway MySQL）

1. 到 Railway 建立新專案 → **Add Service → Database → MySQL**。
2. 從本機 XAMPP / phpMyAdmin 匯出最新的 `bloomify` 資料庫（`../database/bloomify.sql` 是 2024-04-16 的版本，可能不是最新）。
3. 在 MySQL 服務的 **Connect** 分頁取得公開連線資訊，用 MySQL Workbench、DBeaver 或指令匯入：

   ```bash
   mysql -h <主機> -P <埠號> -u root -p railway < bloomify.sql
   ```

   （Railway 預設資料庫名稱是 `railway`，後面的 `DB_DATABASE` 就填 `railway`。）

## 2. 圖片儲存（Cloudflare R2）

1. Cloudflare 後台 → **R2** → 建立 bucket，例如 `bloomify-uploads`。
2. bucket 設定 → **Public access** → 開啟 **r2.dev** 公開網址（沒有網域時用這個；有流量限制，作品集等級夠用），記下網址當作 `R2_PUBLIC_URL`。
3. R2 → **Manage API tokens** → 建立權限為 **Object Read & Write**、限定這個 bucket 的 token，記下 Access Key ID、Secret Access Key 和 Account ID。

上傳的檔案會存到 R2，資料庫裡仍記錄 `/uploads/xxx.png` 這種路徑；
後端收到這些路徑時，本機沒有檔案就轉址到 R2（見 `utils/storage.js`）。

## 3. 後端（Railway）

1. Railway 專案 → **Add Service → GitHub Repo** → 選 `forget0224/bloomify-shop`，分支 `main`。
2. 服務的 **Settings → Source → Root Directory** 填 `backend`（repo 裡同時有前後端，要告訴 Railway 後端在哪個資料夾）。
3. Railway 會自動執行 `npm install` 與 `npm start`。
4. **Settings → Networking → Generate Domain** 產生網址，例如 `https://bloomify-shop-production.up.railway.app`。
   這個網址只給 Cloudflare 轉送程式用（填在前端的 `BACKEND_ORIGIN`），不用給訪客。
5. **Variables** 設定以下變數：

| 變數 | 值 |
|---|---|
| `NODE_ENV` | `production` |
| `FRONTEND_URL` | 前端網址，例如 `https://bloomify.xxx.workers.dev` |
| `BACKEND_URL` | **也填前端網址**（訪客透過前端網址連後端，綠界付款通知、頭像網址都用它） |
| `CORS_ORIGINS` | 留空 |
| `COOKIE_SAMESITE` | `lax` |
| `PROXY_SECRET` | 一串長亂數，和 Cloudflare 的 `PROXY_SECRET` 填一樣的值 |
| `SESSION_SECRET` / `ACCESS_TOKEN_SECRET` / `OTP_SECRET` | 各自填一組長亂數 |
| `DB_HOST` / `DB_PORT` / `DB_USERNAME` / `DB_PASSWORD` / `DB_DATABASE` | 用 Railway 的參照：`${{MySQL.MYSQLHOST}}`、`${{MySQL.MYSQLPORT}}`、`${{MySQL.MYSQLUSER}}`、`${{MySQL.MYSQLPASSWORD}}`、`${{MySQL.MYSQLDATABASE}}` |
| `R2_ACCOUNT_ID` / `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` / `R2_BUCKET` / `R2_PUBLIC_URL` | 第 2 步取得的值 |
| `SMTP_TO_EMAIL` / `SMTP_TO_PASSWORD` | Gmail 與新的應用程式密碼 |
| `LINE_CHANNEL_ID` / `LINE_CHANNEL_SECRET` | LINE Login |
| `LINE_LOGIN_CALLBACK_URL` | `https://bloomify.xxx.workers.dev/test/user/line-login` |
| `SHIP_711_STORE_CALLBACK_URL` | `https://bloomify.xxx.workers.dev/shop/ship-test/callback` |
| `LINE_PAY_CHANNEL_ID` / `LINE_PAY_CHANNEL_SECRET` / `LINE_PAY_VERSION` / `LINE_PAY_SITE` | LINE Pay（沙盒） |
| `LINE_PAY_RETURN_HOST` | 前端網址 |
| `REACT_REDIRECT_CONFIRM_URL` / `REACT_REDIRECT_CANCEL_URL` | 同 `.env.sample` |
| `MERCHANTID` / `HASHKEY` / `HASHIV` | 綠界測試帳號 |

完整清單見 `.env.sample`。設定好後打開 `https://<Railway 網址>/api/` 確認有回應。
前端部署好之後，打開 `https://<前端網址>/api/` 應該得到一樣的回應，代表轉送正常。

## 4. 前端（Cloudflare）

見 `../frontend/DEPLOY.md`。

## 5. 外部服務後台要更新的網址

- **LINE Developers**：LINE Login 的 Callback URL 改成正式前端網址。
- **Firebase**（Google 登入）：Authentication → Settings → Authorized domains 加入前端網域。
- **Google Cloud**：Maps 金鑰的 HTTP referrer 限制加入前端網域。

## 防濫用設定

程式裡已經有的防護（`middlewares/rate-limit.js`、`utils/storage.js`、`app.js`）：

| 項目 | 限制 |
|---|---|
| 客製花束下單 `/api/custom/submit-order` | 要先登入；會員 id 以登入憑證為準 |
| 下單附帶的圖片 | 只收 PNG、JPG、WebP，單張最多 3 MB |
| 上傳頭像 | 只收 JPG、PNG、WebP，單檔最多 3 MB，檔名不能帶路徑 |
| 請求內容 | 最多 10 MB（原本 50 MB） |
| 所有 API | 同一個 IP 每分鐘 300 次 |
| 下單、上傳頭像 | 同一個 IP 每 10 分鐘 10 次 |
| 登入、註冊、Google 登入、寄驗證碼 | 同一個 IP 每 15 分鐘 20 次 |

超過頻率上限會回傳 429。要調整次數，改 `middlewares/rate-limit.js`。
平台那邊另外建議設定：Railway 用量上限（Hard limit）、Cloudflare 用量通知、Google Cloud 預算提醒。

## 已知限制

- session 仍存成檔案（`sessions/`），只用在 LINE 登入流程的暫存狀態。Railway 重新部署時會清空，
  只會影響當下正在進行 LINE 登入的人；不要把後端開成多個副本。
- 後端 `public/` 裡原本的靜態圖片會跟著程式一起部署，不需要搬到 R2。
