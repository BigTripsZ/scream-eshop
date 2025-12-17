import { type NextRequest, NextResponse } from "next/server"
import {
  setUpdate,
  setFeaturedProducts,
  setBotWelcomeSettings,
  setShopProducts,
  type FeaturedProduct,
  type BotWelcomeSettings,
  type ShopProduct,
} from "@/lib/db"

const ADMIN_SECRET = process.env.ADMIN_SECRET || "your-secret-key"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { secret, updateText, featuredProducts, botWelcomeSettings, shopProducts } = body

    if (secret !== ADMIN_SECRET) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    if (updateText !== undefined) {
      await setUpdate(updateText)
    }

    if (featuredProducts !== undefined) {
      await setFeaturedProducts(featuredProducts as FeaturedProduct[])
    }

    if (botWelcomeSettings !== undefined) {
      await setBotWelcomeSettings(botWelcomeSettings as BotWelcomeSettings)
    }

    if (shopProducts !== undefined) {
      await setShopProducts(shopProducts as ShopProduct[])
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error updating settings:", error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    )
  }
}
