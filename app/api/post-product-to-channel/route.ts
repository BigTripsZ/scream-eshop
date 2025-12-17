import { type NextRequest, NextResponse } from "next/server"
import type { ShopProduct } from "@/lib/db"

export async function POST(req: NextRequest) {
  console.log("[v0] Post product to channel request received")

  try {
    const { secret, product } = (await req.json()) as { secret: string; product: ShopProduct }

    // Verify admin secret
    if (secret !== process.env.ADMIN_SECRET) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    if (!product.name || !product.price) {
      return NextResponse.json({ success: false, error: "Product name and price are required" }, { status: 400 })
    }

    const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN
    const TELEGRAM_CHANNEL_ID = process.env.TELEGRAM_eSHOP_CHANNEL

    console.log("[v0] Channel ID:", TELEGRAM_CHANNEL_ID, "Bot token configured:", !!TELEGRAM_BOT_TOKEN)

    if (!TELEGRAM_BOT_TOKEN) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Telegram bot token not configured. Add TELEGRAM_BOT_TOKEN to environment variables in the Vars section.",
        },
        { status: 500 },
      )
    }

    if (TELEGRAM_BOT_TOKEN.includes("123456789") || TELEGRAM_BOT_TOKEN.length < 40) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Invalid bot token. The TELEGRAM_BOT_TOKEN appears to be a placeholder. Get your real token from @BotFather.",
        },
        { status: 500 },
      )
    }

    if (!TELEGRAM_CHANNEL_ID) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Telegram channel not configured. Add TELEGRAM_eSHOP_CHANNEL to environment variables (e.g., @YourChannelName or -100xxxxxxxxxx).",
        },
        { status: 500 },
      )
    }

    const TELEGRAM_API_URL = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}`

    let messageText = `*${product.name}* ⌘\n\n`

    if (product.description && product.description.trim()) {
      messageText += `\`\`\`\n${product.description}\n\`\`\`\n\n`
    }

    messageText += `*$${product.price}*`

    const inlineKeyboard: { inline_keyboard: Array<Array<{ text: string; url: string }>> } = {
      inline_keyboard: [],
    }

    if (product.link && product.link.trim()) {
      inlineKeyboard.inline_keyboard.push([
        {
          text: "BUY",
          url: product.link,
        },
      ])
    }

    // Send to Telegram channel
    let response
    console.log("[v0] Sending to channel:", TELEGRAM_CHANNEL_ID, "with image:", !!product.image)

    if (product.image && product.image.trim()) {
      // Send as photo with caption
      response = await fetch(`${TELEGRAM_API_URL}/sendPhoto`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: TELEGRAM_CHANNEL_ID,
          photo: product.image,
          caption: messageText,
          parse_mode: "Markdown",
          reply_markup: inlineKeyboard.inline_keyboard.length > 0 ? inlineKeyboard : undefined,
        }),
      })
    } else {
      // Send as text message
      response = await fetch(`${TELEGRAM_API_URL}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: TELEGRAM_CHANNEL_ID,
          text: messageText,
          parse_mode: "Markdown",
          reply_markup: inlineKeyboard.inline_keyboard.length > 0 ? inlineKeyboard : undefined,
        }),
      })
    }

    const result = await response.json()
    console.log("[v0] Telegram API response:", result)

    if (!result.ok) {
      console.error("[v0] Telegram API error:", result)
      let errorMessage = result.description || "Failed to post to channel"

      if (result.error_code === 401) {
        errorMessage = "Invalid bot token. Please check your TELEGRAM_BOT_TOKEN in the Vars section."
      } else if (result.description?.includes("chat not found")) {
        errorMessage =
          "Channel not found. Make sure TELEGRAM_eSHOP_CHANNEL is set correctly (e.g., @YourChannelName or -100xxxxxxxxxx) and the bot is added as admin to the channel."
      } else if (result.description?.includes("bot is not a member")) {
        errorMessage = "Bot is not a member of the channel. Add your bot as an administrator to the channel."
      } else if (result.description?.includes("not enough rights")) {
        errorMessage =
          "Bot doesn't have permission to post. Make sure the bot is an admin with 'Post Messages' permission."
      }
      return NextResponse.json({ success: false, error: errorMessage }, { status: 500 })
    }

    return NextResponse.json({ success: true, message: "Product posted to channel successfully" })
  } catch (error) {
    console.error("[v0] Post product error:", error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Failed to post product" },
      { status: 500 },
    )
  }
}
