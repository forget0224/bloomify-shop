/** @type {import('next').NextConfig} */
const path = require('path')

const nextConfig = {
  // 輸出成純靜態網站（out/ 資料夾），部署到 Cloudflare Workers 靜態資源
  // 動態路由（/shop/[pid] 等）的轉址規則在 public/_redirects
  output: 'export',
  reactStrictMode: false,
  sassOptions: {
    includePaths: [path.join(__dirname, 'styles')],
  },
  images: {
    // 靜態輸出不支援 Next.js 圖片最佳化伺服器
    unoptimized: true,
    domains: ['via.placeholder.com', 'localhost'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
      },
    ],
  },
  webpack(config) {
    config.module.rules.push({
      test: /\.svg$/,
      issuer: { and: [/\.(js|ts)x?$/] },
      use: ['@svgr/webpack'],
    })
    return config
  },
  // 避免 CORS 問題的 API 代理設定，取消註釋以啟用
  // async rewrites() {
  //   return [
  //     {
  //       source: '/api/:path*',
  //       destination: 'http://localhost:3005/:path*', // Proxy to Backend
  //     },
  //   ];
  // },
}

module.exports = nextConfig
