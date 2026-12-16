# Bloomify 花店

| 資料夾 | 內容 | GitHub |
|---|---|---|
| `frontend/` | 前端 Next.js | [forget0224/next-react-nextUI](https://github.com/forget0224/next-react-nextUI) |
| `backend/` | 後端 Express + MySQL | [forget0224/Bloomify-node](https://github.com/forget0224/Bloomify-node) |
| `database/` | 資料庫匯出檔（SQL / JSON） | （沒有 git） |

`frontend/` 和 `backend/` 各自是獨立的 git repo，分別 commit、push。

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
