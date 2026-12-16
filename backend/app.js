import * as fs from 'fs'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import createError from 'http-errors'
import express from 'express'
import logger from 'morgan'
import path from 'path'
import session from 'express-session'
import bodyParser from 'body-parser'
// 使用檔案的session store，存在sessions資料夾
import sessionFileStore from 'session-file-store'
const FileStore = sessionFileStore(session)

// 修正 ESM 中的 __dirname 與 windows os 中的 ESM dynamic import
import { fileURLToPath, pathToFileURL } from 'url'
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// 讓console.log呈現檔案與行號，與字串訊息呈現顏色用
import { extendLog } from '#utils/tool.js'
import 'colors'
extendLog()

// 部署設定（網址、CORS、cookie）與上傳檔案存放
import { corsOrigins, cookieOptions, SESSION_SECRET } from '#configs/server.js'
import { r2Redirect } from '#utils/storage.js'
import {
  apiLimiter,
  uploadLimiter,
  authLimiter,
} from '#middlewares/rate-limit.js'

// 建立 Express 應用程式
const app = express()

// 部署在 Railway 等平台的反向代理之後，secure cookie 需要信任代理
app.set('trust proxy', 1)

// cors設定，參數為必要，注意不要只寫`app.use(cors())`
// 允許的網址在 configs/server.js，正式環境用 FRONTEND_URL / CORS_ORIGINS 設定
app.use(
  cors({
    origin: corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
  })
)

// 視圖引擎設定
app.set('views', path.join(__dirname, 'views'))
app.set('view engine', 'pug')

// 記錄HTTP要求
app.use(logger('dev'))
// 剖析 POST 與 PUT 要求的JSON格式資料
// app.use(express.json())
// app.use(express.urlencoded({ extended: false }))
// 請求頻率限制（設定在 middlewares/rate-limit.js），要放在解析請求內容之前
app.use('/api', apiLimiter)
app.use(
  [
    '/api/custom/submit-order',
    '/api/users/upload-avatar',
    '/api/share-members/upload-avatar',
  ],
  uploadLimiter
)
app.use(
  [
    '/api/auth/login',
    '/api/share-members/login',
    '/api/share-members/register',
    '/api/share-google-login',
    '/api/reset-password/otp',
  ],
  authLimiter
)

// 請求內容上限 10 MB（客製花束下單會帶兩張圖片，單張上限 3 MB）
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ limit: '10mb', extended: true }))

// 剖折 Cookie 標頭與增加至 req.cookies
app.use(cookieParser())
// 在 public 的目錄，提供影像、CSS 等靜態檔案
app.use(express.static(path.join(__dirname, 'public')))
// 本機沒有的上傳檔案（存在 R2）轉址過去
app.use(r2Redirect)
app.use(bodyParser.json({ limit: '10mb' }))
// fileStore的選項 session-cookie使用
const fileStoreOptions = { logFn: function () {} }
app.use(
  session({
    store: new FileStore(fileStoreOptions), // 使用檔案記錄session
    name: 'SESSION_ID', // cookie名稱，儲存在瀏覽器裡
    secret: SESSION_SECRET, // 安全字串，正式環境用 SESSION_SECRET 環境變數設定
    cookie: {
      maxAge: 30 * 86400000, // 30 * (24 * 60 * 60 * 1000) = 30 * 86400000 => session保存30天
      // 前後端在不同網站時，cookie 需要 SameSite=None + Secure 才會被送出
      ...cookieOptions,
    },
    resave: false,
    saveUninitialized: false,
  })
)

// 載入routes中的各路由檔案，並套用api路由 START
const apiPath = '/api' // 預設路由
const routePath = path.join(__dirname, 'routes')
const filenames = await fs.promises.readdir(routePath)

for (const filename of filenames) {
  const slug = filename.split('.')[0]
  let item
  try {
    item = await import(pathToFileURL(path.join(routePath, filename)))
  } catch (error) {
    // 某個功能缺少設定（例如還沒填 LINE 的 channel id）時，只停用那一組路由，
    // 不讓整個後端啟動失敗；補上環境變數並重新部署後就會恢復
    console.warn(`[routes] 略過 /api/${slug}：${error.message}`)
    continue
  }
  app.use(`${apiPath}/${slug === 'index' ? '' : slug}`, item.default)
}
// 載入routes中的各路由檔案，並套用api路由 END

// 捕抓404錯誤處理
app.use(function (req, res, next) {
  next(createError(404))
})

// 錯誤處理函式
app.use(function (err, req, res, next) {
  // 上傳檔案超過大小（multer）或請求內容太大（express.json）
  if (err.code === 'LIMIT_FILE_SIZE') {
    err.status = 413
    err.message = '檔案太大，單檔最多 3 MB'
  } else if (err.type === 'entity.too.large') {
    err.message = '上傳的內容太大'
  }

  // set locals, only providing error in development
  res.locals.message = err.message
  res.locals.error = req.app.get('env') === 'development' ? err : {}

  res.status(err.status || 500).send({
    error: {
      message: err.message,
      status: err.status || 500,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    },
  })
})

export default app
