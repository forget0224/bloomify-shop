import React from 'react'
import dynamic from 'next/dynamic'
import animationData from './animation_success.json'

// lottie-web 一載入就會操作 document，只能在瀏覽器執行。
// Node 21 以上有全域 navigator，lottie 會誤判成瀏覽器，讓 next build 失敗，
// 所以關掉伺服器端渲染，只在瀏覽器載入動畫。
const Lottie = dynamic(() => import('react-lottie'), { ssr: false })

const SuccessAnimation = () => {
  const defaultOptions = {
    loop: false,
    autoplay: true,
    animationData: animationData,
    rendererSettings: {
      preserveAspectRatio: 'xMidYMid slice',
    },
  }

  return (
    <div>
      <Lottie options={defaultOptions} height={120} width={120} />
    </div>
  )
}

export default SuccessAnimation
