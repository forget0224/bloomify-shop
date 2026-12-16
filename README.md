# Bloomify 花店

| 資料夾 | 內容 | GitHub |
|---|---|---|
| `frontend/` | 前端 Next.js | 同一個 repo |
| `backend/` | 後端 Express + MySQL | 同一個 repo |
| `database/` | 資料庫匯出檔（含會員資料） | 不上傳，只留在本機 |

GitHub：[forget0224/bloomify-shop](https://github.com/forget0224/bloomify-shop)（公開）。前後端在同一個 repo，在 `Bloomify/` 資料夾執行 git 指令即可。

密鑰（`.env`、`.env.local`）和 `database/` 已列在 `.gitignore`，只留在本機，不會上傳。
舊的 `Bloomify`、`Bloomify-node` repo 已改成 private，裡面的歷史紀錄有外洩過的密碼，不要再改回公開。

## 本機開發

```bash
# 後端（需要先啟動本機 MySQL）
cd backend
npm install
npm run dev

# 前端
cd frontend
npm install
npm run dev
```

## 部署

- 後端、資料庫、圖片儲存：`backend/DEPLOY.md`
- 前端：`frontend/DEPLOY.md`
