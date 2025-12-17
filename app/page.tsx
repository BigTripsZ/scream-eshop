"use client"

import Link from "next/link"
import Image from "next/image"
import { ShoppingBag, Shield, Zap, MessageCircle, Sparkles, Package, ChevronLeft, ChevronRight } from "lucide-react"
import { useState, useEffect } from "react"
import type { FeaturedProduct } from "@/lib/db"

export default function Home() {
  const telegramChannel = process.env.NEXT_PUBLIC_TELEGRAM_CHANNEL || "https://t.me/Scream_eShop"
  const botUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME
  const logoUrl = process.env.NEXT_PUBLIC_LOGO_URL || ""

  const [currentSlide, setCurrentSlide] = useState(0)
  const [updateText, setUpdateText] = useState("Welcome to Scream eShop™")
  const [featuredProducts, setFeaturedProducts] = useState<FeaturedProduct[]>([])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [updateRes, productsRes] = await Promise.all([
          fetch("/api/get-update"),
          fetch("/api/get-featured-products"),
        ])

        const updateData = await updateRes.json()
        const productsData = await productsRes.json()

        if (updateData.text) {
          setUpdateText(updateData.text)
        }

        if (productsData.products) {
          setFeaturedProducts(productsData.products)
        }
      } catch (error) {
        console.error("Failed to fetch data:", error)
      }
    }
    fetchData()
  }, [])

  useEffect(() => {
    if (featuredProducts.length > 0) {
      const interval = setInterval(() => {
        setCurrentSlide((prev) => (prev + 1) % featuredProducts.length)
      }, 5000)
      return () => clearInterval(interval)
    }
  }, [featuredProducts.length])

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % featuredProducts.length)
  }

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + featuredProducts.length) % featuredProducts.length)
  }

  const botWelcomeLink = `https://t.me/${botUsername}?start=welcome`

  return (
    <main className="min-h-screen bg-[#050508] text-white overflow-hidden relative">
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[300px] h-[300px] sm:w-[600px] sm:h-[600px] bg-gradient-to-br from-white/[0.03] to-transparent rounded-full blur-[80px] sm:blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[250px] h-[250px] sm:w-[500px] sm:h-[500px] bg-gradient-to-tl from-white/[0.02] to-transparent rounded-full blur-[80px] sm:blur-[100px]" />
        <div className="absolute top-[40%] left-[50%] w-[200px] h-[200px] sm:w-[300px] sm:h-[300px] bg-white/[0.01] rounded-full blur-[60px] sm:blur-[80px]" />
      </div>

      <div
        className="fixed inset-0 -z-10 opacity-[0.015]"
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
          backgroundSize: "60px 60px",
        }}
      />

      <div className="fixed top-0 left-0 right-0 z-50 px-4 sm:px-6 py-4 sm:py-5">
        <div className="max-w-6xl mx-auto">
          <div className="px-4 sm:px-6 py-4 sm:py-5 rounded-xl sm:rounded-2xl bg-white/[0.06] backdrop-blur-2xl border border-white/[0.1] overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.08)]">
            <div className="flex items-center gap-3 sm:gap-4">
              <span className="flex-shrink-0 text-xs sm:text-base font-semibold text-red-500 uppercase tracking-wider whitespace-nowrap font-nova-cut">
                Updates
              </span>
              <div className="flex-1 overflow-hidden">
                <div className="animate-scroll-continuous whitespace-nowrap text-sm sm:text-base text-white/60 font-medium">
                  {updateText}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <section className="px-4 sm:px-6 pt-28 sm:pt-32 md:pt-36 pb-16 sm:pb-24 md:pb-32 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          <div className="flex flex-col items-center justify-center gap-4 sm:gap-6 mb-8 sm:mb-12 md:mb-16">
            <div className="w-20 h-20 sm:w-24 sm:h-24 md:w-32 md:h-32 rounded-2xl sm:rounded-3xl md:rounded-4xl bg-white/[0.08] backdrop-blur-2xl border border-white/[0.1] flex items-center justify-center shadow-[0_8px_32px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.08)] overflow-hidden">
              {logoUrl ? (
                <Image
                  src={logoUrl || "/placeholder.svg"}
                  alt="Scream eShop Logo"
                  width={128}
                  height={128}
                  className="w-full h-full object-cover"
                />
              ) : (
                <ShoppingBag className="w-10 h-10 sm:w-12 sm:h-12 md:w-16 md:h-16 text-white/90" />
              )}
            </div>
            <h1 className="font-aladdin text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold tracking-[0.05em] text-balance bg-gradient-to-b from-white via-white/90 to-white/50 bg-clip-text text-transparent animate-fade-in-up">
              Scream eShop
              <span className="text-red-500 text-[0.4em] align-super">™</span>
            </h1>
          </div>

          <p className="text-sm sm:text-base md:text-lg lg:text-xl text-white/40 max-w-xl mx-auto text-pretty leading-relaxed font-light">
            High quality, unsaturated eWhore packs and tools by the Scream eShop™
          </p>
        </div>
      </section>

      <section className="px-4 sm:px-6 py-16 sm:py-20 md:py-24 relative z-10">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-center mb-10 sm:mb-12 md:mb-14 gap-4 text-center">
            <div>
              <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight mb-2 sm:mb-3 bg-gradient-to-b from-white to-white/60 bg-clip-text text-transparent">
                Featured
              </h2>
              <p className="text-xs sm:text-sm text-white/35 font-light">Our most popular products</p>
            </div>
          </div>

          {featuredProducts.length > 0 && (
            <div className="relative overflow-x-hidden">
              <div
                className="overflow-hidden rounded-2xl sm:rounded-3xl touch-pan-y"
                onTouchStart={(e) => {
                  const touch = e.touches[0]
                  e.currentTarget.dataset.touchStartX = touch.clientX.toString()
                }}
                onTouchEnd={(e) => {
                  const touchStartX = Number.parseFloat(e.currentTarget.dataset.touchStartX || "0")
                  const touchEndX = e.changedTouches[0].clientX
                  const diff = touchStartX - touchEndX
                  if (Math.abs(diff) > 50) {
                    if (diff > 0) {
                      nextSlide()
                    } else {
                      prevSlide()
                    }
                  }
                }}
              >
                <div
                  className="flex transition-transform duration-500 ease-out"
                  style={{ transform: `translateX(-${currentSlide * 100}%)` }}
                >
                  {featuredProducts.map((product, i) => (
                    <div key={product.id} className="min-w-full px-2 sm:px-3">
                      <Link
                        href="/products"
                        className="group block rounded-2xl sm:rounded-3xl bg-white/[0.02] backdrop-blur-2xl border border-white/[0.05] overflow-hidden hover:bg-white/[0.06] hover:border-white/[0.15] hover:shadow-[0_16px_48px_rgba(255,255,255,0.1)] active:scale-[0.98] transition-all duration-300 shadow-[0_8px_32px_rgba(0,0,0,0.15),inset_0_1px_0_rgba(255,255,255,0.02)]"
                      >
                        <div className="aspect-[4/3] bg-gradient-to-br from-white/[0.02] to-transparent flex items-center justify-center relative overflow-hidden">
                          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-10" />
                          {product.image ? (
                            <Image
                              src={product.image || "/placeholder.svg"}
                              alt={product.name}
                              fill
                              className="object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          ) : (
                            <Package className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 text-white/10 group-hover:scale-110 group-hover:text-white/20 transition-all duration-500" />
                          )}
                          <div className="absolute top-3 sm:top-4 right-3 sm:right-4 z-20">
                            <span className="px-2 sm:px-3 py-1 sm:py-1.5 rounded-full bg-white/[0.08] backdrop-blur-xl border border-white/[0.1] text-xs font-medium text-white/70 shadow-[0_4px_16px_rgba(0,0,0,0.2)]">
                              {product.tag}
                            </span>
                          </div>
                        </div>
                        <div className="p-4 sm:p-5 md:p-6">
                          <div className="flex items-center justify-between mb-2 gap-2">
                            <h3 className="font-semibold text-xs sm:text-sm md:text-base text-white/90 truncate tracking-wide">
                              {product.name}
                            </h3>
                            <span className="text-xs sm:text-sm font-medium text-white/50 whitespace-nowrap">
                              {product.price}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs sm:text-sm text-white/30 group-hover:text-white/50 transition-colors duration-300">
                            <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                            <span>View All Products</span>
                          </div>
                        </div>
                      </Link>
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={prevSlide}
                className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-20 p-1.5 sm:p-2 rounded-full bg-white/[0.1] backdrop-blur-xl border border-white/[0.2] hover:bg-white/[0.15] transition-all duration-300"
                aria-label="Previous slide"
              >
                <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
              </button>

              <button
                onClick={nextSlide}
                className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-20 p-1.5 sm:p-2 rounded-full bg-white/[0.1] backdrop-blur-xl border border-white/[0.2] hover:bg-white/[0.15] transition-all duration-300"
                aria-label="Next slide"
              >
                <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
              </button>

              <div className="flex items-center justify-center gap-2 mt-6 sm:mt-8 px-4">
                {featuredProducts.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentSlide(i)}
                    className={`carousel-indicator rounded-full transition-all duration-300 ${
                      i === currentSlide ? "bg-white w-6 h-2" : "bg-white/30 w-2 h-2 hover:bg-white/50"
                    }`}
                    aria-label={`Go to slide ${i + 1}`}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="px-4 sm:px-6 py-16 sm:py-20 md:py-24 relative z-10">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12 sm:mb-16 md:mb-20">
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight mb-3 sm:mb-4 md:mb-5 bg-gradient-to-b from-white to-white/60 bg-clip-text text-transparent font-nova-cut">
              Why Choose Us
            </h2>
            <p className="text-xs sm:text-sm md:text-base text-white/35 max-w-md mx-auto font-light">
              Premium products with secure cryptocurrency payments
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 md:gap-6">
            <div className="group p-5 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.06] hover:bg-white/[0.05] hover:border-white/[0.1] transition-all duration-500 shadow-[0_8px_32px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.03)]">
              <div className="flex justify-center mb-4 sm:mb-6 md:mb-7">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg sm:rounded-2xl bg-white/[0.06] backdrop-blur-xl border border-white/[0.08] flex items-center justify-center group-hover:scale-110 group-hover:bg-white/[0.1] transition-all duration-500 shadow-[0_8px_24px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.05)]">
                  <Shield className="w-5 h-5 sm:w-6 sm:h-6 text-white/70" />
                </div>
              </div>
              <h3 className="text-base sm:text-lg md:text-xl font-semibold mb-2 sm:mb-3 text-white/90 text-center font-nova-cut">
                Secure Payments
              </h3>
              <p className="text-xs sm:text-sm md:text-base text-white/35 leading-relaxed font-light text-center">
                Accept BTC, USDT, ETH, and LTC. Private and secure transactions.
              </p>
            </div>

            <div className="group p-5 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.06] hover:bg-white/[0.05] hover:border-white/[0.1] transition-all duration-500 shadow-[0_8px_32px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.03)]">
              <div className="flex justify-center mb-4 sm:mb-6 md:mb-7">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg sm:rounded-2xl bg-white/[0.06] backdrop-blur-xl border border-white/[0.08] flex items-center justify-center group-hover:scale-110 group-hover:bg-white/[0.1] transition-all duration-500 shadow-[0_8px_24px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.05)]">
                  <Zap className="w-5 h-5 sm:w-6 sm:h-6 text-white/70" />
                </div>
              </div>
              <h3 className="text-base sm:text-lg md:text-xl font-semibold mb-2 sm:mb-3 text-white/90 text-center font-nova-cut">
                Instant Delivery
              </h3>
              <p className="text-xs sm:text-sm md:text-base text-white/35 leading-relaxed font-light text-center">
                Receive your products immediately after payment verification.
              </p>
            </div>

            <div className="group p-5 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.06] hover:bg-white/[0.05] hover:border-white/[0.1] transition-all duration-500 shadow-[0_8px_32px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.03)]">
              <div className="flex justify-center mb-4 sm:mb-6 md:mb-7">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg sm:rounded-2xl bg-white/[0.06] backdrop-blur-xl border border-white/[0.08] flex items-center justify-center group-hover:scale-110 group-hover:bg-white/[0.1] transition-all duration-500 shadow-[0_8px_24px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.05)]">
                  <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6 text-white/70" />
                </div>
              </div>
              <h3 className="text-base sm:text-lg md:text-xl font-semibold mb-2 sm:mb-3 text-white/90 text-center font-nova-cut">
                24/7 Support
              </h3>
              <p className="text-xs sm:text-sm md:text-base text-white/35 leading-relaxed font-light text-center">
                Our team is always available to assist with any questions.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 sm:px-6 py-16 sm:py-20 md:py-24 relative z-10">
        <div className="max-w-3xl mx-auto">
          <div className="relative p-6 sm:p-10 md:p-14 lg:p-20 rounded-2xl sm:rounded-[2.5rem] bg-white/[0.02] backdrop-blur-2xl border border-white/[0.06] text-center overflow-hidden shadow-[0_16px_64px_rgba(255,255,255,0.12),0_4px_8px_rgba(255,255,255,0.08)]">
            <div className="absolute inset-0 -z-10">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] sm:w-[400px] sm:h-[400px] bg-white/[0.02] rounded-full blur-[80px] sm:blur-[100px]" />
            </div>

            <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-white/[0.05] border border-white/[0.08] mb-6 sm:mb-8">
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white/50" />
              <span className="text-xs sm:text-sm text-white/50 font-medium">Premium Quality</span>
            </div>

            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight mb-3 sm:mb-5 bg-gradient-to-b from-white to-white/60 bg-clip-text text-transparent">
              Ready to Shop?
            </h2>
            <p className="text-xs sm:text-sm md:text-base text-white/35 mb-6 sm:mb-8 md:mb-10 max-w-sm mx-auto font-light leading-relaxed">
              Browse our products and make secure purchases via Telegram.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg sm:rounded-xl bg-white/[0.1] border border-white/[0.2] text-white font-medium text-xs sm:text-sm hover:bg-white/[0.15] hover:scale-[1.02] transition-all duration-300"
              >
                <Package className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                Browse Products
              </Link>
              {botUsername && (
                <Link
                  href={botWelcomeLink}
                  target="_blank"
                  className="inline-flex items-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg sm:rounded-xl bg-white text-black font-medium text-xs sm:text-sm hover:scale-[1.02] transition-all duration-300 shadow-[0_12px_32px_rgba(255,255,255,0.12),0_4px_8px_rgba(255,255,255,0.08)]"
                >
                  <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  Open Telegram Shop
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <footer className="px-4 sm:px-6 py-10 sm:py-12 md:py-14 border-t border-white/[0.05] relative z-10">
        <div className="max-w-6xl mx-auto flex flex-col gap-4 sm:gap-6 md:gap-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-center gap-4">
            <div className="flex items-center justify-center gap-2 sm:gap-3">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-white/[0.06] backdrop-blur-xl border border-white/[0.08] flex items-center justify-center shadow-[0_4px_16px_rgba(0,0,0,0.2)] overflow-hidden">
                {logoUrl ? (
                  <Image
                    src={logoUrl || "/placeholder.svg"}
                    alt="Scream eShop Logo"
                    width={36}
                    height={36}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white/70" />
                )}
              </div>
              <span className="font-aladdin font-semibold text-sm sm:text-base text-white/80">Scream eShop™</span>
            </div>
          </div>
          <div className="flex items-center justify-center gap-6">
            <Link href="/products" className="text-xs sm:text-sm text-white/40 hover:text-white/70 transition-colors">
              Products
            </Link>
            <Link
              href={telegramChannel}
              target="_blank"
              className="text-xs sm:text-sm text-white/40 hover:text-white/70 transition-colors"
            >
              Telegram
            </Link>
          </div>
          <p className="text-xs sm:text-sm text-white/20 text-center">© 2025 Scream eShop™</p>
        </div>
      </footer>
    </main>
  )
}
