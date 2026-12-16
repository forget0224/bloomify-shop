import mysql from 'mysql2/promise.js'
import { DISABLE_ONLY_FULL_GROUP_BY } from '#configs/sql-mode.js'

// 將process.env 物件解構，賦予{DB_HOST,DB_USER,DB_PASS,DB_NAME}變數值
// 不要把這些值印到 log：正式環境的 log 會保存在部署平台上
const { DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_DATABASE } = process.env

// 這裡使用 mysql.createPool 創建了一個 MySQL 連接池
const db = await mysql.createPool({
  host: DB_HOST,
  port: Number(DB_PORT) || 3306,
  user: DB_USERNAME,
  password: DB_PASSWORD,
  database: DB_DATABASE,
  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0,
})

// 每條新連線都關掉 ONLY_FULL_GROUP_BY（原因見 configs/sql-mode.js）
db.pool.on('connection', (connection) => {
  connection.query(DISABLE_ONLY_FULL_GROUP_BY)
})

export default db
