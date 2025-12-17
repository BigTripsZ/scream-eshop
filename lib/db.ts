import { Redis } from "@upstash/redis"

let redisInstance: Redis | null = null
let connectionFailed = false

function isRedisConfigured(): boolean {
  return !!(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN)
}

function getRedis(): Redis | null {
  if (connectionFailed) {
    return null
  }

  if (!isRedisConfigured()) {
    console.warn("[v0] Redis not configured - missing KV_REST_API_URL or KV_REST_API_TOKEN")
    connectionFailed = true
    return null
  }

  if (!redisInstance) {
    try {
      redisInstance = new Redis({
        url: process.env.KV_REST_API_URL!,
        token: process.env.KV_REST_API_TOKEN!,
      })
    } catch (error) {
      console.error("[v0] Error creating Redis instance:", error instanceof Error ? error.message : error)
      connectionFailed = true
      return null
    }
  }
  return redisInstance
}

// Default data for fallback
const DEFAULT_UPDATE = "Welcome to Scream eShop™"
const DEFAULT_PRODUCTS: FeaturedProduct[] = [
  { id: "1", name: "Premium Pack v1", price: "$29.99", tag: "Best Seller", image: "" },
  { id: "2", name: "Elite Tools Bundle", price: "$49.99", tag: "New", image: "" },
  { id: "3", name: "Starter Kit", price: "$14.99", tag: "Popular", image: "" },
]
const DEFAULT_BOT_SETTINGS: BotWelcomeSettings = {
  welcomeImage: "",
  welcomeMessage:
    "Welcome to Scream eShop!\n\nBrowse our products, get support, and make secure purchases using cryptocurrency.",
}

async function safeRedisGet<T>(key: string, defaultValue: T): Promise<T> {
  try {
    const redis = getRedis()
    if (!redis) {
      console.warn(`[v0] Redis client unavailable for key: ${key}, using default`)
      return defaultValue
    }

    const result = await redis.get<T>(key)
    connectionFailed = false
    return result ?? defaultValue
  } catch (error) {
    console.warn(`[v0] Redis get ${key} failed, using default:`, error instanceof Error ? error.message : String(error))
    connectionFailed = true
    return defaultValue
  }
}

async function safeRedisSet<T>(key: string, value: T): Promise<boolean> {
  try {
    const redis = getRedis()
    if (!redis) {
      console.warn(`[v0] Redis client unavailable, cannot set key: ${key}`)
      return false
    }

    await redis.set(key, value)
    connectionFailed = false
    return true
  } catch (error) {
    console.warn(`[v0] Redis set ${key} failed:`, error instanceof Error ? error.message : String(error))
    connectionFailed = true
    return false
  }
}

// Website update message for ticker
export async function getUpdate(): Promise<string> {
  return await safeRedisGet("website:update", DEFAULT_UPDATE)
}

export async function setUpdate(text: string): Promise<void> {
  await safeRedisSet("website:update", text)
}

export interface FeaturedProduct {
  id: string
  name: string
  price: string
  tag: string
  image: string
}

export async function getFeaturedProducts(): Promise<FeaturedProduct[]> {
  return await safeRedisGet("website:featured_products", DEFAULT_PRODUCTS)
}

export async function setFeaturedProducts(products: FeaturedProduct[]): Promise<void> {
  await safeRedisSet("website:featured_products", products)
}

export interface BotWelcomeSettings {
  welcomeImage: string
  welcomeMessage: string
}

export async function getBotWelcomeSettings(): Promise<BotWelcomeSettings> {
  return await safeRedisGet("bot:welcome_settings", DEFAULT_BOT_SETTINGS)
}

export async function setBotWelcomeSettings(settings: BotWelcomeSettings): Promise<void> {
  await safeRedisSet("bot:welcome_settings", settings)
}

export interface ShopProduct {
  id: string
  name: string
  description: string
  price: string
  image: string
  link: string
  postedToChannel?: boolean
}

const DEFAULT_SHOP_PRODUCTS: ShopProduct[] = []

export async function getShopProducts(): Promise<ShopProduct[]> {
  return await safeRedisGet("website:shop_products", DEFAULT_SHOP_PRODUCTS)
}

export async function setShopProducts(products: ShopProduct[]): Promise<void> {
  await safeRedisSet("website:shop_products", products)
}
