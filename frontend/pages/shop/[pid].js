import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import Head from 'next/head'
import {
  Breadcrumbs,
  BreadcrumbItem,
  Image,
  Tabs,
  Tab,
  Card,
  Button,
  Input,
  useDisclosure,
} from '@nextui-org/react'
import { FaStar, FaShareAlt } from 'react-icons/fa'
import toast, { Toaster } from 'react-hot-toast'
import { FaMinus, FaPlus } from 'react-icons/fa6'
import DefaultLayout from '@/components/layout/default-layout'
import ShareModal from '@/components/common/modal-share'
import Subtitle from '@/components/common/subtitle'
import { MyButton } from '@/components/btn/mybutton'
import ReviewTabPage from '@/components/shop/review-tab-page'
import Loader from '@/components/common/loader'
import HeartButton from '@/components/shop/btn-heart'
import { useLoader } from '@/hooks/use-loader'
import { useAuth } from '@/hooks/use-auth'
import Swal from 'sweetalert2'
import { useCart } from '@/context/shop-cart-context'
import { BACKEND_URL } from '@/configs'

export default function Detail() {
  const [activePage, setActivePage] = useState('shop')
  const { cartItems, setCartItems } = useCart()
  const { auth } = useAuth()
  const { isAuth } = auth
  const router = useRouter()
  const { close, open, isLoading } = useLoader()
  // 商品所有資料
  const [product, setProduct] = useState({
    images: [],
    reviews: [],
  })
  // 購物車商品數量用
  const [quantity, setQuantity] = useState(1)
  // 星星tab
  const [stars, setStars] = useState([])

  // 獲取商品所有資料
  useEffect(() => {
    open()
    async function fetchData() {
      if (!router.isReady) return
      try {
        // 取得單筆商品資料
        const { pid } = router.query

        const productResponse = await fetch(
          `${BACKEND_URL}/api/products/${pid}`
        )
        const productData = await productResponse.json()
        if (productData.status === 'success' && productData.data.product) {
          setProduct(processProduct(productData.data.product))
        }
        // 取得星等資料
        const starsResponse = await fetch(
          `${BACKEND_URL}/api/share-star`
        )
        //獲得評論
        const starsData = await starsResponse.json()
        if (
          starsData.status === 'success' &&
          Array.isArray(starsData.data.stars)
        ) {
          setStars(starsData.data.stars)

          // console.log('Reviews loaded:', product.reviews)
        }
        console.log('test')
        close(3)
      } catch (error) {
        console.log('catch erro ', error)
        // console.error('Error fetching product:', error)
      }
    }
    fetchData()
  }, [router.isReady])

  // images start
  function processProduct(product) {
    const folderMappings = [
      { category: '鮮花', directory: '/assets/shop/products/flowers/' },
      { category: '花盆栽', directory: '/assets/shop/products/flower-pots/' },
      { category: '葉材', directory: '/assets/shop/products/foliage/' },
      { category: '植盆栽', directory: '/assets/shop/products/plant-pots/' },
      { category: '器具', directory: '/assets/shop/products/tools/' },
      { category: '材料', directory: '/assets/shop/products/materials/' },
    ]

    const categoryMapping = folderMappings.find(
      (mapping) => mapping.category === product.category.name
    )
    const basePath = categoryMapping
      ? categoryMapping.directory
      : '/assets/shop/products/default_fallback_image.jpg'

    const mainImage =
      product.images?.find((img) => img.is_thumbnail)?.url ||
      product.images?.[0]?.url ||
      'default_fallback_image.jpg'

    return {
      ...product,
      basePath,
      mainImage: `${basePath}${mainImage}`,
    }
  }
  function handleThumbnailClick(imageUrl) {
    setProduct((prevState) => ({
      ...prevState,
      mainImage: `${prevState.basePath}${imageUrl}`,
    }))
  }
  // images end

  const notify = () => toast.success('已成功加入購物車')
  const handleCartClick = (product) => {
    if (!isAuth) {
      Swal.fire({
        title: '未登入',
        text: '請先登入才能添加商品到購物車。',
        icon: 'info',
        iconColor: '#68A392',
        confirmButtonColor: '#68A392',
        customClass: {
          popup: 'rounded-xl',
          confirmButton: 'w-[100px]',
        },
      })
    } else {
      notify()
      addToCart(product)
    }
  }

  // 將星等化為星星
  const renderStars = (rating) => {
    return Array.from({ length: 5 }).map((_, index) => (
      <FaStar
        key={index}
        className={index < rating ? 'text-secondary-100' : 'text-secondary-200'}
      />
    ))
  }

  // 分享 Modal 變數
  const {
    isOpen: isShareOpen,
    onOpen: onShareOpen,
    onOpenChange: onShareOpenChange,
  } = useDisclosure()

  // 加入購物車
  const addToCart = () => {
    if (!isAuth) {
      Swal.fire({
        title: '未登入',
        text: '請先登入才能添加商品到購物車。',
        icon: 'info',
        iconColor: '#68A392',
        confirmButtonColor: '#68A392',
        customClass: {
          popup: 'rounded-xl',
          confirmButton: 'w-[100px]',
        },
      })
    } else {
      // Assuming cartItems and setCartItems are available via context or state
      const updatedCartItems = {
        ...cartItems,
        [product.id]: { ...product, quantity: quantity },
      }
      setCartItems(updatedCartItems)
      router.push('/cart?tab=shop')
    }
  }

  const filterReviewsByStar = (reviews, starId) => {
    return reviews.filter((review) =>
      starId === 1 ? true : review.share_star_id === starId
    )
  }

  // 計算器
  const handleIncrement = () => {
    setQuantity(quantity + 1)
  }
  const handleDecrement = () => {
    if (quantity > 1) {
      setQuantity(quantity - 1)
    }
  }
  const handleQuantityChange = (event) => {
    const newQuantity = parseInt(event.target.value)
    if (!isNaN(newQuantity) && newQuantity >= 1) {
      setQuantity(newQuantity)
    } else if (event.target.value === '') {
      setQuantity(1)
    }
  }

  const display = (
    <>
      <DefaultLayout
        activePage={activePage}
        className="flex flex-col justify-center items-center"
      >
        <Head>
          <title>{product.name}</title>
        </Head>
        {/* 置中 & 背景色 */}
        <main className="flex flex-col justify-center items-center bg-white mt-[64px]">
          {/* 主要容器 */}
          <div className="bg-white container justify-center flex flex-col items-start columns-12 static px-5 md:px-0">
            {/* 麵包屑 */}
            <div className="bg-white flex flex-col flex-wrap gap-4 py-6 w-full">
              <div>
                <Breadcrumbs>
                  <BreadcrumbItem href="/">首頁</BreadcrumbItem>
                  <BreadcrumbItem href="/shop">線上商城</BreadcrumbItem>
                  <BreadcrumbItem color="primary">
                    {product.name}
                  </BreadcrumbItem>
                </Breadcrumbs>
              </div>
            </div>
            <div className="w-full sm:flex sm:justify-center">
              {/* imgs start */}
              <div className="hidden sm:w-full sm:block sm:flex">
                <div className="space-y-2">
                  <div
                    className="flex items-center w-12 h-12 sm:w-15 sm:h-15 md: w-24 h-24 gap-2"
                    style={{
                      cursor: 'pointer',
                      position: 'relative',
                      flexDirection: 'column',
                    }}
                  >
                    {product.images.map((image, index) => (
                      <Image
                        key={index}
                        isZoomed
                        src={`${product.basePath}${image.url}`}
                        alt={`Thumbnail ${product.name}`}
                        fill
                        className="w-full object-cover"
                        onClick={() => handleThumbnailClick(image.url)}
                      />
                    ))}
                  </div>
                </div>
                <div className="ml-2 mr-8">
                  {product.mainImage && (
                    <Image
                      src={product.mainImage}
                      alt="Main Image"
                      style={{
                        maxWidth: 'auto',
                        height: 'auto',
                        width: '100%',
                      }}
                    />
                  )}
                </div>
              </div>
              {/* imgs  end*/}
              {/* RWD imgs start */}
              <div className="sm:hidden">
                <div>
                  {product.mainImage && (
                    <Image
                      width={500}
                      height={500}
                      src={product.mainImage}
                      alt="Main Image"
                      style={{ maxWidth: '100%', height: 'auto' }}
                    />
                  )}
                </div>
                <div className="flex gap-2 my-2">
                  {product.images.map((image, index) => (
                    <Image
                      key={index}
                      src={`${product.basePath}${image.url}`}
                      alt={`Thumbnail ${product.name}`}
                      style={{
                        width: '70px',
                        height: '70px',
                        cursor: 'pointer',
                        objectFit: 'cover',
                        display: 'block',
                        margin: 'auto',
                      }}
                      onClick={() => handleThumbnailClick(image.url)}
                    />
                  ))}
                </div>
              </div>
              {/* RWD imgs  end*/}
              {/* info start*/}
              <div className="w-full space-y-4 sm:space-y-8">
                <div className="space-y-2">
                  <p className="text-4xl text-tertiary-black font-bold">
                    {product.name}
                  </p>
                  <div className="flex justify-between">
                    <div className="flex items-center space-x-1 rtl:space-x-reverse text-xl">
                      {Array.from({ length: 5 }, (_, index) => (
                        <FaStar
                          key={index}
                          className={
                            index < product.overall_review
                              ? 'text-secondary-100'
                              : 'text-secondary-200'
                          }
                        />
                      ))}
                      <div>
                        <p className="text-tertiary-black ml-2">
                          {product.overall_review}
                        </p>
                      </div>
                    </div>
                    <div className="flex justify-center items-center space-x-2">
                      {auth.isAuth && (
                        <div className="flex justify-center items-center">
                          <HeartButton
                            productId={product.id}
                            opacity="text-opacity-40"
                          />
                        </div>
                      )}
                      <div
                        onClick={onShareOpen}
                        className="flex flex-row items-center h-6 w-6 justify-center text-secondary-100 hover:text-[#FFAC9A]"
                      >
                        <FaShareAlt className="w-5 h-5 cursor-pointer" />
                      </div>
                    </div>
                  </div>
                  <div>
                    {product.tags &&
                      product.tags.map((tag) => (
                        <span
                          key={product.id}
                          className="bg-primary text-secondary-300 text-base me-2 px-2.5 py-0.5 rounded dark:bg-green-900 dark:text-green-300"
                        >
                          {tag.name}
                        </span>
                      ))}
                  </div>
                </div>

                <div className="flex justify-start text-xl">
                  <table className="w-full">
                    <tbody className="w-full">
                      <tr className="">
                        <td className="text-nowrap">商品定價</td>
                        <td>NT${product.price}</td>
                      </tr>
                      <tr className="h-5"></tr>
                      <tr>
                        <td className="text-nowrap">商品庫存</td>
                        <td>{product.stock}支</td>
                      </tr>
                      <tr className="h-5"></tr>
                      <tr>
                        <td className="text-nowrap pr-2">累積購買數</td>
                        <td>{product.purchase_count}支</td>
                      </tr>
                      <tr className="h-5"></tr>
                      <tr>
                        <td className="text-nowrap">購買數量</td>
                        <td>
                          <div className="flex gap-4 items-center">
                            <Button
                              isIconOnly
                              variant="faded"
                              style={{
                                backgroundColor:
                                  quantity <= 1 ? '#cccccc' : '#DBEDDF',
                                color: quantity <= 1 ? '#666666' : 'black',
                              }}
                              className="bg-primary-300 border-transparent"
                              onClick={handleDecrement}
                              disabled={quantity <= 1}
                            >
                              <FaMinus />
                            </Button>
                            <Input
                              type="text"
                              value={quantity}
                              onChange={handleQuantityChange}
                              // min="1"
                              className="w-full rounded-md p-1 text-center"
                              style={{ textAlign: 'center' }}
                            />
                            <Button
                              isIconOnly
                              variant="faded"
                              className="bg-primary-300 border-transparent"
                              onClick={handleIncrement}
                            >
                              <FaPlus />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="flex gap-2 flex-col sm:flex-row sm:gap-4">
                  <div className="sm:flex-1">
                    <MyButton
                      color="primary"
                      size="xl"
                      isOutline
                      className="w-full"
                      onClick={() => handleCartClick(product)}
                    >
                      加入購物車
                    </MyButton>
                  </div>
                  <Toaster />
                  <div className="sm:flex-1">
                    <MyButton
                      color="primary"
                      size="xl"
                      className="w-full"
                      onClick={() => addToCart(product)}
                    >
                      立即購買
                    </MyButton>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex w-full flex-col my-16">
              <Tabs
                aria-label="Options"
                color="primary"
                variant="underlined"
                classNames={{
                  tabList:
                    'gap-6 w-full relative rounded-none p-0 border-b border-divider',
                  cursor: 'w-full bg-[#68A392]',
                  tab: 'max-w-fit px-0 h-12',
                  tabContent: 'group-data-[selected=true]:text-[#68A392]',
                }}
              >
                <Tab
                  key="information"
                  title={
                    <div className="flex items-center text-base space-x-2">
                      商品訊息
                    </div>
                  }
                >
                  <Card className="p-8 space-y-6">
                    <p className="flex flex-col gap-3 text-xl">
                      {product.name}
                    </p>
                    <p className="flex flex-col gap-3">{product.info}</p>
                  </Card>
                </Tab>
                <Tab
                  key="store"
                  title={
                    <div className="flex items-center text-base space-x-2">
                      販售店家
                    </div>
                  }
                >
                  {product.stores && (
                    <Card
                      className="p-8 space-y-6"
                      key={product.stores.store_id}
                    >
                      <p className="flex flex-col gap-3 text-xl">
                        {product.stores.store_name}
                      </p>
                      <p className="flex flex-col gap-3">
                        {product.stores.store_info}
                      </p>
                    </Card>
                  )}
                </Tab>
                <Tab
                  key="size"
                  title={
                    <div className="flex items-center text-base space-x-2">
                      商品尺寸
                    </div>
                  }
                >
                  <Card className="p-8 space-y-6">
                    <p className="flex flex-col gap-3">{product.size}</p>
                  </Card>
                </Tab>
                <Tab
                  key="note"
                  title={
                    <div className="flex items-center text-base space-x-2">
                      注意事項
                    </div>
                  }
                >
                  <Card className="p-8 space-y-6">
                    <p className="flex flex-col gap-3">{product.note}</p>
                  </Card>
                </Tab>
              </Tabs>
            </div>

            {/* 商品評價 */}
            <div className="space-y-2 container">
              <Subtitle text="商品評價" />
              <div className="flex flex-row gap-2">
                <span className="text-2xl">{product.overall_review}</span>
                <span className="text-2xl">/</span>
                <span className="text-2xl">5</span>
                <div className="flex flex-row items-center text-secondary-100">
                  {renderStars(product.overall_review)}
                </div>
              </div>
              <div className="flex w-full flex-col bg-transparent">
                <Tabs
                  aria-label="Dynamic tabs"
                  items={stars}
                  classNames={{
                    tabList: 'bg-transparent',
                    tabContent: 'group-data-[selected=true]:text-[#68A392]',
                  }}
                >
                  {(star) => {
                    const filteredReviews = filterReviewsByStar(
                      product.reviews,
                      star.id
                    )

                    return (
                      <Tab
                        key={star.id}
                        title={
                          <div className="flex items-center text-base space-x-2">
                            {star.name}
                          </div>
                        }
                      >
                        <ReviewTabPage
                          reviews={filteredReviews}
                          renderStars={renderStars}
                        />
                      </Tab>
                    )
                  }}
                </Tabs>
              </div>
            </div>
          </div>
        </main>
        {/* 分享 Modal */}
        <>
          <ShareModal
            isShareOpen={isShareOpen}
            onShareOpenChange={onShareOpenChange}
          />
        </>
      </DefaultLayout>
    </>
  )
  return (
    <>
      <Head>
        <title>線上商城</title>
      </Head>
      {isLoading ? <Loader /> : display}
    </>
  )
}
