"use client"

import type React from "react"
import { useState, useEffect } from "react"
import {
  ShoppingBag,
  Save,
  Plus,
  Trash2,
  AlertCircle,
  Bot,
  Upload,
  Package,
  CheckCircle,
  RefreshCw,
  Send,
  Ban,
} from "lucide-react"
import type { FeaturedProduct, ShopProduct } from "@/lib/db"

interface BotWelcomeSettings {
  welcomeImage: string
  welcomeMessage: string
}

interface BotUser {
  userId: string
  username?: string
  firstName?: string
  role: "Admin" | "User"
  status: "Active" | "Blocked"
  currentState: string
}

export default function AdminPage() {
  const [secret, setSecret] = useState("")
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [updateText, setUpdateText] = useState("")
  const [featuredProducts, setFeaturedProducts] = useState<FeaturedProduct[]>([])
  const [shopProducts, setShopProducts] = useState<ShopProduct[]>([])
  const [botWelcomeSettings, setBotWelcomeSettings] = useState<BotWelcomeSettings>({
    welcomeImage: "",
    welcomeMessage: "",
  })
  const [botUsers, setBotUsers] = useState<BotUser[]>([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState("")
  const [uploadingImage, setUploadingImage] = useState(false)
  const [postingProduct, setPostingProduct] = useState<string | null>(null)
  const [uploadingProductImage, setUploadingProductImage] = useState<string | null>(null)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [resettingUser, setResettingUser] = useState<string | null>(null)
  const [blockingUser, setBlockingUser] = useState<string | null>(null)
  const [loadingUsers, setLoadingUsers] = useState(false)

  useEffect(() => {
    if (isAuthenticated) {
      fetchData()
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (message && !message.includes("Error")) {
      const timer = setTimeout(() => {
        setMessage("")
      }, 3000)
      return () => clearTimeout(timer)
    }
  }, [message])

  const fetchData = async () => {
    try {
      const [updateRes, productsRes, botWelcomeRes, shopProductsRes] = await Promise.all([
        fetch("/api/get-update"),
        fetch("/api/get-featured-products"),
        fetch("/api/get-bot-welcome"),
        fetch("/api/get-products"),
      ])

      const updateData = await updateRes.json()
      const productsData = await productsRes.json()
      const botWelcomeData = await botWelcomeRes.json()
      const shopProductsData = await shopProductsRes.json()

      if (updateData.text) setUpdateText(updateData.text)
      if (productsData.products) setFeaturedProducts(productsData.products)
      if (shopProductsData.products) setShopProducts(shopProductsData.products)
      if (botWelcomeData) {
        setBotWelcomeSettings({
          welcomeImage: botWelcomeData.welcomeImage || "",
          welcomeMessage: botWelcomeData.welcomeMessage || "",
        })
      }
      setHasUnsavedChanges(false)
    } catch (error) {
      console.error("Failed to fetch data:", error)
    }
  }

  const fetchBotUsers = async () => {
    setLoadingUsers(true)
    try {
      const res = await fetch("/api/get-all-bot-users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret }),
      })

      const data = await res.json()

      if (data.success) {
        setBotUsers(data.users || [])
      } else {
        setMessage(`Error: ${data.error}`)
      }
    } catch (error) {
      setMessage(`Error: ${error instanceof Error ? error.message : "Failed to load users"}`)
    } finally {
      setLoadingUsers(false)
    }
  }

  const handleResetUser = async (userId: string) => {
    setResettingUser(userId)
    setMessage("")

    try {
      const res = await fetch("/api/reset-bot-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret, userId }),
      })

      const data = await res.json()

      if (data.success) {
        setMessage(`User ${userId} reset successfully!`)
        // Refresh the user list
        await fetchBotUsers()
      } else {
        setMessage(`Error: ${data.error}`)
      }
    } catch (error) {
      setMessage(`Error: ${error instanceof Error ? error.message : "Failed to reset user"}`)
    } finally {
      setResettingUser(null)
    }
  }

  const handleBlockUser = async (userId: string) => {
    setBlockingUser(userId)
    setMessage("")

    try {
      const res = await fetch("/api/block-bot-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret, userId }),
      })

      const data = await res.json()

      if (data.success) {
        setMessage(`User ${userId} blocked successfully!`)
        await fetchBotUsers()
      } else {
        setMessage(`Error: ${data.error}`)
      }
    } catch (error) {
      setMessage(`Error: ${error instanceof Error ? error.message : "Failed to block user"}`)
    } finally {
      setBlockingUser(null)
    }
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage("")

    try {
      const res = await fetch("/api/verify-admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret }),
      })

      const data = await res.json()

      if (data.success) {
        setIsAuthenticated(true)
        setMessage("")
      } else {
        setMessage("Invalid admin secret")
        setSecret("")
      }
    } catch (error) {
      setMessage("Authentication failed")
      setSecret("")
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    setLoading(true)
    setMessage("")

    try {
      const res = await fetch("/api/update-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret, updateText, featuredProducts, botWelcomeSettings, shopProducts }),
      })

      const data = await res.json()

      if (data.success) {
        setMessage("Settings saved successfully!")
        setHasUnsavedChanges(false)
        // Refresh data without reloading the page
        await fetchData()
      } else {
        setMessage(`Error: ${data.error}`)
      }
    } catch (error) {
      setMessage(`Error: ${error instanceof Error ? error.message : "Unknown error"}`)
    } finally {
      setLoading(false)
    }
  }

  const addProduct = () => {
    setFeaturedProducts([...featuredProducts, { id: Date.now().toString(), name: "", price: "", tag: "", image: "" }])
    setHasUnsavedChanges(true)
    setMessage("Product added. Don't forget to click 'Save All Changes'!")
  }

  const removeProduct = (id: string) => {
    setFeaturedProducts(featuredProducts.filter((p) => p.id !== id))
    setHasUnsavedChanges(true)
  }

  const updateProduct = (id: string, field: keyof FeaturedProduct, value: string) => {
    setFeaturedProducts(featuredProducts.map((p) => (p.id === id ? { ...p, [field]: value } : p)))
    setHasUnsavedChanges(true)
  }

  const addShopProduct = () => {
    const newProduct: ShopProduct = {
      id: Date.now().toString(),
      name: "",
      description: "",
      price: "",
      image: "",
      link: "",
      postedToChannel: false,
    }
    setShopProducts([...shopProducts, newProduct])
    setHasUnsavedChanges(true)
    setMessage("New product created! Fill in the details and click 'Save All Changes' to save it.")
  }

  const removeShopProduct = (id: string) => {
    setShopProducts(shopProducts.filter((p) => p.id !== id))
    setHasUnsavedChanges(true)
  }

  const updateShopProduct = (id: string, field: keyof ShopProduct, value: string) => {
    setShopProducts(shopProducts.map((p) => (p.id === id ? { ...p, [field]: value } : p)))
    setHasUnsavedChanges(true)
  }

  const handlePostToChannel = async (product: ShopProduct) => {
    if (!product.name || !product.price) {
      setMessage("Error: Product name and price are required")
      return
    }

    setPostingProduct(product.id)
    setMessage("")

    try {
      const res = await fetch("/api/post-product-to-channel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret, product }),
      })

      const data = await res.json()

      if (data.success) {
        setMessage(`Product "${product.name}" posted to channel successfully!`)
        // Update the product's postedToChannel flag
        setShopProducts(shopProducts.map((p) => (p.id === product.id ? { ...p, postedToChannel: true } : p)))
        // Save the updated products
        await handleSave()
      } else {
        setMessage(`Error: ${data.error}`)
      }
    } catch (error) {
      setMessage(`Error: ${error instanceof Error ? error.message : "Failed to post product"}`)
    } finally {
      setPostingProduct(null)
    }
  }

  const handleProductImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, productId: string) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith("image/")) {
      setMessage("Error: Please select an image file")
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setMessage("Error: Image size must be under 10MB")
      return
    }

    setUploadingProductImage(productId)
    setMessage("")

    try {
      const formData = new FormData()
      formData.append("image", file)
      formData.append("secret", secret)

      const res = await fetch("/api/upload-image", {
        method: "POST",
        body: formData,
      })

      const data = await res.json()

      if (data.success && data.imageUrl) {
        updateShopProduct(productId, "image", data.imageUrl)
        setMessage("Product image uploaded successfully! Don't forget to save changes.")
      } else {
        setMessage(`Error: ${data.error || "Upload failed"}`)
      }
    } catch (error) {
      setMessage(`Error: ${error instanceof Error ? error.message : "Upload failed"}`)
    } finally {
      setUploadingProductImage(null)
      // Reset the input
      e.target.value = ""
    }
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith("image/")) {
      setMessage("Error: Please select an image file")
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setMessage("Error: Image size must be under 10MB")
      return
    }

    setUploadingImage(true)
    setMessage("")

    try {
      const formData = new FormData()
      formData.append("image", file)
      formData.append("secret", secret)

      const res = await fetch("/api/upload-image", {
        method: "POST",
        body: formData,
      })

      const data = await res.json()

      if (data.success && data.imageUrl) {
        setBotWelcomeSettings({ ...botWelcomeSettings, welcomeImage: data.imageUrl })
        setHasUnsavedChanges(true)
        setMessage("Image uploaded successfully! Don't forget to save changes.")
      } else {
        setMessage(`Error: ${data.error || "Upload failed"}`)
      }
    } catch (error) {
      setMessage(`Error: ${error instanceof Error ? error.message : "Upload failed"}`)
    } finally {
      setUploadingImage(false)
      // Reset the input
      e.target.value = ""
    }
  }

  if (!isAuthenticated) {
    return (
      <main className="min-h-screen bg-[#050508] text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.1] rounded-2xl p-8">
            <div className="flex items-center justify-center mb-6">
              <ShoppingBag className="w-12 h-12 text-white/70" />
            </div>
            <h1 className="text-2xl font-bold text-center mb-6">Admin Login</h1>

            {message && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-400" />
                <p className="text-sm text-red-200">{message}</p>
              </div>
            )}

            <form onSubmit={handleLogin}>
              <input
                type="password"
                placeholder="Enter admin secret"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                className="w-full px-4 py-3 bg-white/[0.05] border border-white/[0.1] rounded-lg text-white placeholder:text-white/40 focus:outline-none focus:border-white/[0.3] mb-4"
              />
              <button
                type="submit"
                disabled={loading || !secret}
                className="w-full px-4 py-3 bg-white text-black font-medium rounded-lg hover:bg-white/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Verifying..." : "Login"}
              </button>
            </form>

            <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <p className="text-xs text-blue-200 text-center">Use the ADMIN_SECRET from your environment variables</p>
            </div>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-[#050508] text-white p-4 sm:p-6 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold mb-2 font-nova-cut">Admin Dashboard</h1>
          <p className="text-white/50">Manage your website content</p>
        </div>

        {message && (
          <div
            className={`mb-6 p-4 rounded-lg flex items-center gap-3 ${
              message.includes("Error")
                ? "bg-red-500/10 border border-red-500/20"
                : "bg-green-500/10 border border-green-500/20"
            }`}
          >
            {message.includes("Error") ? (
              <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
            ) : (
              <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
            )}
            <p className="text-sm">{message}</p>
          </div>
        )}

        {hasUnsavedChanges && (
          <div className="mb-6 p-4 rounded-lg flex items-center gap-3 bg-yellow-500/10 border border-yellow-500/20">
            <AlertCircle className="w-5 h-5 text-yellow-400 flex-shrink-0" />
            <p className="text-sm text-yellow-200">You have unsaved changes. Click "Save All Changes" to save them.</p>
          </div>
        )}

        <div className="space-y-6">
          <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.1] rounded-2xl p-6">
            <h2 className="text-xl font-semibold mb-4 font-nova-cut">Update Ticker Message</h2>
            <input
              type="text"
              value={updateText}
              onChange={(e) => {
                setUpdateText(e.target.value)
                setHasUnsavedChanges(true)
              }}
              placeholder="Enter update message..."
              className="w-full px-4 py-3 bg-white/[0.05] border border-white/[0.1] rounded-lg text-white placeholder:text-white/40 focus:outline-none focus:border-white/[0.3]"
            />
          </div>

          <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.1] rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <Bot className="w-6 h-6 text-white/70" />
              <h2 className="text-xl font-semibold font-nova-cut">Bot Welcome Settings</h2>
            </div>
            <p className="text-white/50 text-sm mb-4">
              Configure the welcome message shown when users start the Telegram bot
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm text-white/70 mb-2">Welcome Image</label>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <label
                      htmlFor="image-upload"
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-white/[0.05] border border-white/[0.1] rounded-lg cursor-pointer hover:bg-white/[0.08] transition-colors ${
                        uploadingImage ? "opacity-50 cursor-not-allowed" : ""
                      }`}
                    >
                      <Upload className="w-4 h-4" />
                      <span className="text-sm">{uploadingImage ? "Uploading..." : "Upload Image"}</span>
                    </label>
                    <input
                      id="image-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      disabled={uploadingImage}
                      className="hidden"
                    />
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                      <span className="text-white/40 text-sm">or use URL:</span>
                    </div>
                    <input
                      type="text"
                      value={botWelcomeSettings.welcomeImage}
                      onChange={(e) => {
                        setBotWelcomeSettings({ ...botWelcomeSettings, welcomeImage: e.target.value })
                        setHasUnsavedChanges(true)
                      }}
                      placeholder="https://example.com/image.jpg"
                      className="w-full pl-24 pr-4 py-3 bg-white/[0.05] border border-white/[0.1] rounded-lg text-white placeholder:text-white/40 focus:outline-none focus:border-white/[0.3]"
                    />
                  </div>
                </div>
                <p className="text-xs text-white/40 mt-1">
                  Upload an image or enter a URL. Leave empty for text-only welcome message.
                </p>
              </div>

              {botWelcomeSettings.welcomeImage && (
                <div className="p-3 bg-white/[0.05] rounded-lg">
                  <p className="text-xs text-white/50 mb-2">Preview:</p>
                  <img
                    src={botWelcomeSettings.welcomeImage || "/placeholder.svg"}
                    alt="Welcome preview"
                    className="max-h-40 rounded-lg object-cover"
                    onError={(e) => {
                      ;(e.target as HTMLImageElement).style.display = "none"
                    }}
                  />
                </div>
              )}

              <div>
                <label className="block text-sm text-white/70 mb-2">Welcome Message</label>
                <textarea
                  value={botWelcomeSettings.welcomeMessage}
                  onChange={(e) => {
                    setBotWelcomeSettings({ ...botWelcomeSettings, welcomeMessage: e.target.value })
                    setHasUnsavedChanges(true)
                  }}
                  placeholder="Welcome to our shop! Browse products and make purchases..."
                  rows={4}
                  className="w-full px-4 py-3 bg-white/[0.05] border border-white/[0.1] rounded-lg text-white placeholder:text-white/40 focus:outline-none focus:border-white/[0.3] resize-none"
                />
              </div>
            </div>
          </div>

          <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.1] rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold font-nova-cut">Featured Products</h2>
              <button
                onClick={addProduct}
                className="flex items-center gap-2 px-4 py-2 bg-white/[0.1] border border-white/[0.1] rounded-lg hover:bg-white/[0.15] transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Product
              </button>
            </div>
            <p className="text-white/50 text-sm mb-4">These products appear in the carousel on the homepage</p>

            {featuredProducts.length === 0 && (
              <div className="p-8 text-center border border-dashed border-white/[0.1] rounded-lg mb-4">
                <ShoppingBag className="w-12 h-12 text-white/20 mx-auto mb-4" />
                <p className="text-white/40 mb-2">No featured products yet</p>
                <p className="text-white/30 text-sm">Click "Add Product" above to add your first featured product</p>
              </div>
            )}

            <div className="space-y-4">
              {featuredProducts.map((product, index) => (
                <div key={product.id} className="p-4 bg-white/[0.05] border border-white/[0.1] rounded-lg space-y-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-white/50">Product {index + 1}</span>
                    <button
                      onClick={() => removeProduct(product.id)}
                      className="p-2 hover:bg-white/[0.1] rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4 text-red-400" />
                    </button>
                  </div>

                  <input
                    type="text"
                    value={product.name}
                    onChange={(e) => updateProduct(product.id, "name", e.target.value)}
                    placeholder="Product Name (e.g. 'Premium Pack v1')"
                    className="w-full px-3 py-2 bg-white/[0.05] border border-white/[0.1] rounded-lg text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/[0.3]"
                  />

                  <input
                    type="text"
                    value={product.price}
                    onChange={(e) => updateProduct(product.id, "price", e.target.value)}
                    placeholder="Price (e.g. '$29.99')"
                    className="w-full px-3 py-2 bg-white/[0.05] border border-white/[0.1] rounded-lg text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/[0.3]"
                  />

                  <input
                    type="text"
                    value={product.tag}
                    onChange={(e) => updateProduct(product.id, "tag", e.target.value)}
                    placeholder="Tag (e.g. 'Best Seller')"
                    className="w-full px-3 py-2 bg-white/[0.05] border border-white/[0.1] rounded-lg text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/[0.3]"
                  />

                  <input
                    type="text"
                    value={product.image}
                    onChange={(e) => updateProduct(product.id, "image", e.target.value)}
                    placeholder="Image URL"
                    className="w-full px-3 py-2 bg-white/[0.05] border border-white/[0.1] rounded-lg text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/[0.3]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.1] rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <Package className="w-6 h-6 text-white/70" />
                <h2 className="text-xl font-semibold font-nova-cut">Shop Products</h2>
              </div>
              <button
                onClick={addShopProduct}
                className="flex items-center gap-2 px-4 py-2 bg-white/[0.1] border border-white/[0.1] rounded-lg hover:bg-white/[0.15] transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Product
              </button>
            </div>
            <p className="text-white/50 text-sm mb-4">
              These products appear on the /products page. Click "Post" to share on your Telegram channel.
            </p>

            {shopProducts.length === 0 && (
              <div className="p-8 text-center border border-dashed border-white/[0.1] rounded-lg">
                <Package className="w-12 h-12 text-white/20 mx-auto mb-4" />
                <p className="text-white/40 mb-2">No products yet</p>
                <p className="text-white/30 text-sm">Click "Add Product" above to add your first product</p>
              </div>
            )}

            <div className="space-y-4">
              {shopProducts.map((product, index) => (
                <div key={product.id} className="p-4 bg-white/[0.05] border border-white/[0.1] rounded-lg space-y-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-white/50">Product {index + 1}</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handlePostToChannel(product)}
                        disabled={postingProduct === product.id || !product.name || !product.price}
                        className="flex items-center gap-2 px-3 py-1.5 bg-blue-500/20 border border-blue-500/30 rounded-lg hover:bg-blue-500/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {postingProduct === product.id ? "Posting..." : "Post"}
                      </button>
                      <button
                        onClick={() => removeShopProduct(product.id)}
                        className="p-2 hover:bg-white/[0.1] rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={product.name}
                    onChange={(e) => updateShopProduct(product.id, "name", e.target.value)}
                    placeholder="Product Name"
                    className="w-full px-3 py-2 bg-white/[0.05] border border-white/[0.1] rounded-lg text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/[0.3]"
                  />

                  <textarea
                    value={product.description}
                    onChange={(e) => updateShopProduct(product.id, "description", e.target.value)}
                    placeholder="Product description..."
                    rows={2}
                    className="w-full px-3 py-2 bg-white/[0.05] border border-white/[0.1] rounded-lg text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/[0.3] resize-none"
                  />

                  <input
                    type="text"
                    value={product.price}
                    onChange={(e) => updateShopProduct(product.id, "price", e.target.value)}
                    placeholder="Price (e.g., 29.99)"
                    className="w-full px-3 py-2 bg-white/[0.05] border border-white/[0.1] rounded-lg text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/[0.3]"
                  />

                  <div>
                    <label className="block text-xs text-white/70 mb-2">Product Image</label>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <label
                          htmlFor={`product-image-${product.id}`}
                          className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-white/[0.05] border border-white/[0.1] rounded-lg cursor-pointer hover:bg-white/[0.08] transition-colors text-sm ${
                            uploadingProductImage === product.id ? "opacity-50 cursor-not-allowed" : ""
                          }`}
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span className="text-xs">
                            {uploadingProductImage === product.id ? "Uploading..." : "Upload Image"}
                          </span>
                        </label>
                        <input
                          id={`product-image-${product.id}`}
                          type="file"
                          accept="image/jpeg,image/png,image/gif,image/webp"
                          onChange={(e) => handleProductImageUpload(e, product.id)}
                          disabled={uploadingProductImage === product.id}
                          className="hidden"
                        />
                      </div>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                          <span className="text-white/40 text-xs">or URL:</span>
                        </div>
                        <input
                          type="text"
                          value={product.image}
                          onChange={(e) => updateShopProduct(product.id, "image", e.target.value)}
                          placeholder="https://example.com/image.jpg"
                          className="w-full pl-16 pr-3 py-2 bg-white/[0.05] border border-white/[0.1] rounded-lg text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/[0.3]"
                        />
                      </div>
                    </div>
                    {product.image && (
                      <div className="mt-2 p-2 bg-white/[0.05] rounded-lg">
                        <img
                          src={product.image || "/placeholder.svg"}
                          alt="Product preview"
                          className="max-h-24 rounded object-cover"
                          onError={(e) => {
                            ;(e.target as HTMLImageElement).style.display = "none"
                          }}
                        />
                      </div>
                    )}
                  </div>

                  <input
                    type="text"
                    value={product.link}
                    onChange={(e) => updateShopProduct(product.id, "link", e.target.value)}
                    placeholder="Product Link (opens when card is clicked)"
                    className="w-full px-3 py-2 bg-white/[0.05] border border-white/[0.1] rounded-lg text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/[0.3]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.1] rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <Bot className="w-6 h-6 text-white/70" />
              <h2 className="text-xl font-semibold font-nova-cut">Bot User Management</h2>
            </div>
            <p className="text-white/50 text-sm mb-4">
              View and reset bot users who may be stuck in a conversation state
            </p>

            <button
              onClick={fetchBotUsers}
              disabled={loadingUsers}
              className="flex items-center gap-2 px-4 py-2 bg-white/[0.1] border border-white/[0.1] rounded-lg hover:bg-white/[0.15] transition-colors mb-4 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loadingUsers ? "animate-spin" : ""}`} />
              {loadingUsers ? "Loading..." : "Load Bot Users"}
            </button>

            {botUsers.length > 0 && (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {botUsers.map((user) => (
                  <div
                    key={user.userId}
                    className="p-3 bg-white/[0.05] border border-white/[0.1] rounded-lg flex items-center justify-between"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium">
                          {user.firstName || user.username || `User ${user.userId}`}
                        </span>
                        <span
                          className={`text-xs px-2 py-0.5 rounded ${
                            user.role === "Admin" ? "bg-purple-500/20 text-purple-300" : "bg-blue-500/20 text-blue-300"
                          }`}
                        >
                          {user.role}
                        </span>
                        <span
                          className={`text-xs px-2 py-0.5 rounded ${
                            user.status === "Active" ? "bg-green-500/20 text-green-300" : "bg-red-500/20 text-red-300"
                          }`}
                        >
                          {user.status}
                        </span>
                      </div>
                      <div className="text-xs text-white/50">
                        State: <span className="text-white/70">{user.currentState}</span>
                      </div>
                      <div className="text-xs text-white/40">ID: {user.userId}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleResetUser(user.userId)}
                        disabled={resettingUser === user.userId || user.currentState === "Idle"}
                        className="flex items-center gap-2 px-3 py-1.5 bg-orange-500/20 border border-orange-500/30 rounded-lg hover:bg-orange-500/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                        title={
                          user.currentState === "Idle" ? "User is already in idle state" : "Reset user to idle state"
                        }
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${resettingUser === user.userId ? "animate-spin" : ""}`} />
                        {resettingUser === user.userId ? "Resetting..." : "Reset"}
                      </button>
                      <button
                        onClick={() => handleBlockUser(user.userId)}
                        disabled={blockingUser === user.userId || user.status === "Blocked" || user.role === "Admin"}
                        className="flex items-center gap-2 px-3 py-1.5 bg-red-500/20 border border-red-500/30 rounded-lg hover:bg-red-500/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                        title={
                          user.role === "Admin"
                            ? "Cannot block admin users"
                            : user.status === "Blocked"
                              ? "User is already blocked"
                              : "Block this user"
                        }
                      >
                        <Ban className={`w-3.5 h-3.5 ${blockingUser === user.userId ? "animate-pulse" : ""}`} />
                        {blockingUser === user.userId ? "Blocking..." : "Block"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {botUsers.length === 0 && !loadingUsers && (
              <div className="p-6 text-center border border-dashed border-white/[0.1] rounded-lg">
                <Bot className="w-12 h-12 text-white/20 mx-auto mb-3" />
                <p className="text-white/40 text-sm">Click "Load Bot Users" to view bot users</p>
              </div>
            )}
          </div>

          <button
            onClick={handleSave}
            disabled={loading}
            className={`w-full flex items-center justify-center gap-2 px-6 py-4 font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              hasUnsavedChanges
                ? "bg-green-500 text-black hover:bg-green-400 animate-pulse"
                : "bg-white text-black hover:bg-white/90"
            }`}
          >
            <Save className="w-5 h-5" />
            {loading ? "Saving..." : hasUnsavedChanges ? "Save All Changes (Unsaved)" : "Save All Changes"}
          </button>
        </div>
      </div>
    </main>
  )
}
