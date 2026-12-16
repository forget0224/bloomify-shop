// 上傳檔案的存放位置
// - 有設定 R2_* 環境變數：存到 Cloudflare R2（正式環境，重新部署也不會遺失）
// - 沒有設定：照舊存在本機 public/ 資料夾（本機開發）
// 資料庫裡記錄的路徑維持不變（例如 /uploads/xxx.png），
// 後端收到這些路徑的請求時，若本機沒有該檔案，會轉址到 R2 的公開網址。
import fs from 'fs'
import path from 'path'
import 'dotenv/config.js'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'

const {
  R2_ACCOUNT_ID,
  R2_ACCESS_KEY_ID,
  R2_SECRET_ACCESS_KEY,
  R2_BUCKET,
  R2_PUBLIC_URL,
} = process.env

export const r2Enabled = Boolean(
  R2_ACCOUNT_ID &&
    R2_ACCESS_KEY_ID &&
    R2_SECRET_ACCESS_KEY &&
    R2_BUCKET &&
    R2_PUBLIC_URL
)

const s3 = r2Enabled
  ? new S3Client({
      region: 'auto',
      endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: R2_ACCESS_KEY_ID,
        secretAccessKey: R2_SECRET_ACCESS_KEY,
      },
    })
  : null

// 會轉址到 R2 的路徑前綴（皆為 public/ 底下的上傳資料夾）
export const uploadPrefixes = ['uploads', 'avatar', 'member/avatar']

/**
 * 儲存上傳檔案
 * @param {string} key 相對於 public/ 的路徑，例如 'uploads/abc.png'
 * @param {Buffer} buffer 檔案內容
 * @param {string} [contentType] MIME 類型
 * @returns {Promise<string>} 以 / 開頭的路徑，例如 '/uploads/abc.png'
 */
export async function saveUpload(key, buffer, contentType) {
  const cleanKey = key.replace(/\\/g, '/').replace(/^\/+/, '')

  if (r2Enabled) {
    await s3.send(
      new PutObjectCommand({
        Bucket: R2_BUCKET,
        Key: cleanKey,
        Body: buffer,
        ContentType: contentType,
      })
    )
  } else {
    const serverPath = path.join('public', cleanKey)
    await fs.promises.mkdir(path.dirname(serverPath), { recursive: true })
    await fs.promises.writeFile(serverPath, buffer)
  }

  return `/${cleanKey}`
}

/**
 * multer 自訂儲存引擎：用法同 multer.diskStorage，但檔案透過 saveUpload 存放
 * （有 R2 設定就存 R2，否則存本機 public/）
 * @param {string} dir 相對於 public/ 的資料夾，例如 'avatar'
 * @param {(req, file) => string} filename 決定檔名
 */
export function uploadStorage(dir, filename) {
  return {
    _handleFile(req, file, cb) {
      const chunks = []
      file.stream.on('data', (c) => chunks.push(c))
      file.stream.on('error', cb)
      file.stream.on('end', async () => {
        // 超過 limits.fileSize 時串流會被截斷，multer 會回傳錯誤；這裡不要存下不完整的檔案
        if (file.stream.truncated) {
          const err = new Error('File too large')
          err.code = 'LIMIT_FILE_SIZE'
          return cb(err)
        }
        try {
          // 只取檔名本身，避免 ../ 這類路徑跳出上傳資料夾
          const name = path.basename(filename(req, file))
          if (!name || name.startsWith('.')) throw new Error('檔名不合法')
          const buffer = Buffer.concat(chunks)
          const url = await saveUpload(`${dir}/${name}`, buffer, file.mimetype)
          cb(null, { filename: name, path: url, size: buffer.length })
        } catch (err) {
          cb(err)
        }
      })
    },
    _removeFile(req, file, cb) {
      cb(null)
    },
  }
}

/**
 * 上傳圖片的 multer 選項：只收 JPG、PNG、WebP，單檔最多 3 MB，一次一個檔案
 * 用法：multer({ storage, ...imageUploadOptions })
 */
export const imageUploadOptions = {
  limits: { fileSize: 3 * 1024 * 1024, files: 1 },
  fileFilter(req, file, cb) {
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      return cb(null, true)
    }
    const err = new Error('只接受 JPG、PNG、WebP 圖片')
    err.status = 400
    cb(err)
  },
}

/**
 * Express middleware：放在 express.static 之後。
 * 本機找不到的上傳檔案，轉址到 R2 公開網址。
 */
export function r2Redirect(req, res, next) {
  if (!r2Enabled || (req.method !== 'GET' && req.method !== 'HEAD')) {
    return next()
  }
  const key = decodeURIComponent(req.path).replace(/^\/+/, '')
  if (key.includes('..')) return next()
  if (!uploadPrefixes.some((p) => key.startsWith(`${p}/`))) return next()

  const base = R2_PUBLIC_URL.replace(/\/+$/, '')
  const encoded = key.split('/').map(encodeURIComponent).join('/')
  return res.redirect(302, `${base}/${encoded}`)
}
