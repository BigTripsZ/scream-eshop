"use client"

import Link from "next/link"
import Image from "next/image"
import { ShoppingBag, Package, ArrowLeft, ExternalLink } from "lucide-react"
import { useState, useEffect } from "react"
import type { ShopProduct } from "@/lib/db"

export default function ProductsPage() {
  const logoUrl = process.env.NEXT_PUBLIC_LOGO_URL || ""
  const [products, setProducts] = useState<ShopProduct[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch("/api/get-products")
        const data = await res.json()
        if (data.products) {
          setProducts(data.products)
        }
      } catch (error) {
        console.error("Failed to fetch products:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchProducts()
  }, [])

  return (
    <main className="min-h-screen bg-[#050508] text-white overflow-hidden relative">
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[300px] h-[300px] sm:w-[600px] sm:h-[600px] bg-gradient-to-br from-white/[0.03] to-transparent rounded-full blur-[80px] sm:blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[250px] h-[250px] sm:w-[500px] sm:h-[500px] bg-gradient-to-tl from-white/[0.02] to-transparent rounded-full blur-[80px] sm:blur-[100px]" />
      </div>

      <div
        className="fixed inset-0 -z-10 opacity-[0.015]"
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
          backgroundSize: "60px 60px",
        }}
      />

      <header className="fixed top-0 left-0 right-0 z-50 px-4 sm:px-6 py-4 sm:py-5">
        <div className="max-w-6xl mx-auto">
          <div className="px-4 sm:px-6 py-4 sm:py-5 rounded-xl sm:rounded-2xl bg-white/[0.06] backdrop-blur-2xl border border-white/[0.1] shadow-[0_8px_32px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.08)]">
            <div className="flex items-center justify-between">
              <Link href="/" className="flex items-center gap-2 text-white/60 hover:text-white transition-colors">
                <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="text-sm sm:text-base font-medium">Back</span>
              </Link>
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-white/[0.06] backdrop-blur-xl border border-white/[0.08] flex items-center justify-center overflow-hidden">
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
          </div>
        </div>
      </header>

      <section className="px-4 sm:px-6 pt-28 sm:pt-32 md:pt-36 pb-12 sm:pb-16 md:pb-20 relative z-10">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10 sm:mb-14 md:mb-16">
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-3 sm:mb-4 bg-gradient-to-b from-white to-white/60 bg-clip-text text-transparent font-nova-cut">
              All Products
            </h1>
            <p className="text-sm sm:text-base text-white/40 max-w-md mx-auto font-light">
              Browse our complete collection of premium digital products
            </p>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-8 h-8 border-2 border-white/20 border-t-white/60 rounded-full animate-spin" />
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-20">
              <Package className="w-16 h-16 text-white/20 mx-auto mb-4" />
              <p className="text-white/40 text-lg">No products available yet</p>
              <p className="text-white/30 text-sm mt-2">Check back soon for new arrivals</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {products.map((product) => (
                <Link
                  key={product.id}
                  href={product.link || "#"}
                  target={product.link ? "_blank" : undefined}
                  rel={product.link ? "noopener noreferrer" : undefined}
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
                    {product.link && (
                      <div className="absolute top-3 sm:top-4 right-3 sm:right-4 z-20">
                        <span className="p-2 rounded-full bg-white/[0.08] backdrop-blur-xl border border-white/[0.1] flex items-center justify-center">
                          <ExternalLink className="w-3 h-3 sm:w-4 sm:h-4 text-white/70" />
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="p-4 sm:p-5 md:p-6">
                    <div className="flex items-center justify-between mb-2 gap-2">
                      <h3 className="font-semibold text-sm sm:text-base text-white/90 truncate tracking-wide">
                        {product.name}
                      </h3>
                      <span className="text-sm sm:text-base font-medium text-white/50 whitespace-nowrap">
                        {product.price}
                      </span>
                    </div>
                    {product.description && (
                      <p className="text-xs sm:text-sm text-white/35 line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <footer className="px-4 sm:px-6 py-10 sm:py-12 md:py-14 border-t border-white/[0.05] relative z-10">
        <div className="max-w-6xl mx-auto flex flex-col gap-4 sm:gap-6 md:gap-8">
          <div className="flex items-center justify-center gap-2 sm:gap-3">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-white/[0.06] backdrop-blur-xl border border-white/[0.08] flex items-center justify-center overflow-hidden">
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
          <p className="text-xs sm:text-sm text-white/20 text-center">© 2025 Scream eShop™</p>
        </div>
      </footer>
    </main>
  )
}
