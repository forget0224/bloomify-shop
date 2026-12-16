// 雲端的 MySQL 8/9 預設開啟 ONLY_FULL_GROUP_BY，本地 XAMPP 的 MariaDB 沒有。
// 專案裡的 GROUP BY 查詢是照本地行為寫的，所以每條新連線都先關掉這個模式，
// 其他 sql_mode（例如 STRICT_TRANS_TABLES）維持資料庫原本的設定。
export const DISABLE_ONLY_FULL_GROUP_BY =
  "SET SESSION sql_mode = TRIM(BOTH ',' FROM REPLACE(REPLACE(@@SESSION.sql_mode, 'ONLY_FULL_GROUP_BY', ''), ',,', ','))"
