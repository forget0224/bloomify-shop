import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import DefaultLayout from '@/components/layout/default-layout'
import { useMediaQuery } from 'react-responsive'
import { IoIosHeartEmpty, IoIosHeart } from 'react-icons/io'
import { MyButton } from '@/components/btn/mybutton'
import { useLoader } from '@/hooks/use-loader'
import Link from 'next/link'
import Loader from '@/components/common/loader'
import { ColorProvider } from '@/hooks/use-color'
import { useFlowerCart } from '@/hooks/use-flowerCart'
import { useAuth } from '@/hooks/use-auth'
import AddFav from '@/components/custom/common/AddFav'
import Head from 'next/head'
import { BACKEND_URL } from '@/configs'
export default function Detail() {
  const auth = useAuth()
  const { isAuth } = auth
  const [activePage, setActivePage] = useState('custom')
  const [isHeart, setIsHeart] = useState(true)
  const { close, open, isLoading } = useLoader()
  const { dispatch, state } = useFlowerCart()
  const [templateId, setTemplateId] = useState('')
  const isDesktop = useMediaQuery({ minWidth: 1024 })
  const handleHeartClick = () => {
    setIsHeart(!isHeart)
  }
  const router = useRouter()
  const [product, setProduct] = useState({
    template_id: '',
    image_url: '',
    template_name: '',
    store_name: '',
    store_id: 0,
    store_address: '',
    template_occ: '',
    total_price: 0,
    discount: 0,
    color: '',
    products: [],
  })

  const getProductById = async (tid) => {
    const url = `${BACKEND_URL}/api/custom/${tid}`

    try {
      const res = await fetch(url)
      if (!res.ok) {
        throw new Error(`Failed to fetch: ${res.status}`)
      }
      const data = await res.json()

      if (data.status === 'success' && data.data) {
        console.log(data.data)
        setProduct(data.data)
      } else {
        console.error('Fetch status not success:', data.message)
      }
      close(3)
    } catch (e) {
      console.error('Error fetching product details:', e)
    }
  }

  useEffect(() => {
    if (router.isReady) {
      const { tid } = router.query
      getProductById(tid)
      setTemplateId(tid)
    }
  }, [router.isReady])

  const handleCustom = () => {
    const currentProducts = state.products
    const newProducts = product.products.map((prod) => ({
      product_id: prod.product_id,
      product_name: prod.category_name,
      product_price: prod.price,
      image_url: prod.product_url,
      color: prod.color,
      positions: prod.positions.map((position) => ({
        left: position.left,
        zIndex: position.zIndex,
        rotate: position.rotate,
        top: position.top,
      })),
    }))

    if (JSON.stringify(currentProducts) !== JSON.stringify(newProducts)) {
      dispatch({
        type: 'ADD_PRODUCTS',
        payload: newProducts,
      })
    }

    dispatch({
      type: 'SET_BOUQUET_INFO',
      payload: {
        template_name: product.template_name,
        image_url: product.image_url,
        store_id: product.store_id,
        store_name: product.store_name,
        store_address: product.store_address,
      },
    })

    router.push('/custom/custom')
  }

  // const handleAddToCart = () => {
  //   dispatch({
  //     type: 'SET_BOUQUET_INFO',
  //     payload: {
  //       template_name: product?.template_name,
  //       image_url: product?.image_url,
  //       store_id: product?.store_id,
  //       store_name: product?.store_name,
  //       store_address: product?.store_address,
  //     },
  //   })

  //   const newProducts = product.products.map((prod) => ({
  //     product_id: prod.product_id,
  //     name: prod.category_name,
  //     product_price: prod.price,
  //     image_url: prod.product_url,
  //     color: prod.color,
  //     top: prod.top,
  //     left: prod.left,
  //     zIndex: prod.zIndex,
  //     angle: prod.rotate,
  //   }))

  //   dispatch({
  //     type: 'CLEAR_PRODUCTS',
  //   })
  //   dispatch({
  //     type: 'ADD_PRODUCTS',
  //     payload: newProducts,
  //   })

  //   router.push('/cart?source=flower')
  // }
  // 輔助函數來格式化產品數據

  const formatProducts = (products) => {
    return products.map((prod) => ({
      product_id: prod.product_id,
      name: prod.category_name, // 注意這裡在兩個函數中是一樣的
      product_price: prod.price,
      image_url: prod.product_url,
      color: prod.color,
      positions: prod.positions
        ? prod.positions.map((position) => ({
            left: position.left,
            zIndex: position.zIndex,
            rotate: position.rotate,
            top: position.top,
          }))
        : undefined, // 確保 positions 可以選擇性地加入
    }))
  }

  const setBouquetInfo = (product) => ({
    type: 'SET_BOUQUET_INFO',
    payload: {
      template_name: product.template_name,
      image_url: product.image_url,
      store_id: product.store_id,
      store_name: product.store_name,
      store_address: product.store_address,
    },
  })
  const handleAddToCart = () => {
    dispatch(setBouquetInfo(product))

    const newProducts = formatProducts(product.products)

    dispatch({ type: 'CLEAR_PRODUCTS' })
    dispatch({
      type: 'ADD_PRODUCTS',
      payload: newProducts,
    })

    router.push('/cart?tab=custom')
  }

  const height = isDesktop ? 'calc(100vh - 212px)' : 'calc(100vh - 64px)'
  const display = (
    <ColorProvider>
      {' '}
      <>
        <Head>
          <title>Bloomify - {product?.template_name}</title>
        </Head>
        <div className="w-screen flex flex-col bg-white items-center justify-center text-tertiary-black gap-2 sm:flex-row sm:mt-0 mt-[64px]">
          <div
            className="w-[300px] sm:w-[1000px] h-screen  flex flex-col sm:flex-row justify-center  items-center gap-5"
            style={{ height: height }}
          >
            <div
              className=" w-[300px] h-[300px] sm:w-[500px]  relative my-5 sm:h-[500px]"
              style={{
                backgroundImage: `url('${product?.image_url}')`,
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'center center',
                backgroundSize: 'contain',
              }}
            ></div>

            <div className="flex flex-col flex-1 w-full gap-3 sm:h-[500px]">
              <div className="flex flex-col px-5 py-6 gap-1">
                <div className="flex flex-row justify-between">
                  <p className="text-xs">{product?.occ}</p>
                  <div className="sm:hidden">
                    <AddFav templateId={templateId} />
                  </div>
                </div>

                <h1 className="sm:text-3xl">{product?.template_name}</h1>
                <p className="text-tertiary-gray-100 text-xs">
                  {product?.store_name}
                </p>
                <p className="text-right sm:hidden">${product?.total_price}</p>
              </div>

              <div className="w-[300px] text-sm h-full sm:h-auto flex-col gap-3 py-6 hidden sm:flex sm:w-full">
                <div className="flex flex-col w-full px-5">
                  <p className="">詳細資訊</p>
                  <p className="">如當日花材不足會以相似款替代</p>
                </div>
                <div className="flex flex-col justify-center px-5 gap-2">
                  {product?.products.map((item, index) => (
                    <div key={index} className="grid grid-cols-4 gap-2 px-5">
                      <p className=" text-left sm:w-[100px]">
                        {item.category_name}
                      </p>
                      <p className="text-center sm:w-[100px] ">{item.color}</p>
                      <p className="text-center sm:w-[100px]">${item.price}</p>
                      <p className="text-right sm:w-[80px]">
                        {item.positions ? item.positions.length : 0}朵
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <hr className="w-full hidden sm:block" />
              <div className="px-5 py-6 hidden sm:block">
                <p className="text-right text-3xl">${product?.total_price}</p>
              </div>
              {/* 按鈕 */}

              <div className="flex flex-row sm:w-full  w-[300px]  gap-6  justify-around items-center sm:px-5 ">
                <div className="hidden sm:flex justify-around items-center w-full">
                  <div
                    className="hidden flex-shrink-0 sm:block w-16"
                    onClick={handleHeartClick}
                  >
                    <AddFav templateId={templateId} />
                  </div>
                  <div className=" flex-1">
                    <MyButton
                      color="secondary200"
                      size="xl"
                      onClick={handleCustom}
                    >
                      客製
                    </MyButton>
                  </div>
                  <div className=" flex-1">
                    <MyButton
                      color="secondary"
                      size="xl"
                      onClick={handleAddToCart}
                    >
                      結帳
                    </MyButton>
                  </div>
                </div>
                <div className="sm:hidden flex w-full  items-center">
                  <div className=" flex-1 text-center">
                    <MyButton
                      color="secondary200"
                      size="md"
                      onClick={handleCustom}
                    >
                      &nbsp;&nbsp;&nbsp;&nbsp;客製&nbsp;&nbsp;&nbsp;&nbsp;
                    </MyButton>
                  </div>
                  <div className=" flex-1 text-center">
                    <MyButton
                      color="secondary"
                      size="md"
                      onClick={handleAddToCart}
                    >
                      &nbsp;&nbsp;&nbsp;&nbsp;結帳&nbsp;&nbsp;&nbsp;&nbsp;
                    </MyButton>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <hr className="w-full sm:hidden" />
          {/* 詳細資訊 */}
          <div className="w-[300px] text-sm min-h-[250px] flex flex-col gap-3 py-6 sm:hidden">
            <div className="flex flex-col ">
              <p className="">詳細資訊</p>
              <p className="">如當日花材不足會以相似款替代</p>
            </div>
            <div className="flex flex-col justify-center px-5 gap-2">
              {/* {product?.products.map((item, index) => (
                <div
                  key={index}
                  className="flex flex-row justify-between items-center flex-grow"
                >
                  <p className="flex-grow w-[60px] ">{item.category_name}</p>
                  <p className="flex-grow w-[50px]  ">{item.color}</p>
                  <p className="text-center flex-grow">${item.price}</p>
                  <p className="flex-grow w-[30px] text-center">
                    {item.positions ? item.positions.length : 0}朵
                  </p>
                </div>
              ))} */}
              {product?.products.map((item, index) => (
                <div key={index} className="grid grid-cols-4 gap-2 ">
                  <p className=" text-left w-[80px]">{item.category_name}</p>
                  <p className="text-right w-[60px] ">{item.color}</p>
                  <p className="text-right ">${item.price}</p>
                  <p className="text-right ">
                    {item.positions ? item.positions.length : 0}朵
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </>
    </ColorProvider>
  )
  return (
    <DefaultLayout activePage={activePage}>
      {isLoading ? <Loader /> : display}
    </DefaultLayout>
  )
}
