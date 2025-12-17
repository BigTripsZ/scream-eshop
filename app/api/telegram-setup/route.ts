// Telegram Bot Setup Endpoint
// Sets the webhook URL for the Telegram bot

import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { webhookUrl } = await request.json()

    const botToken = process.env.TELEGRAM_BOT_TOKEN

    if (!botToken) {
      return NextResponse.json(
        {
          ok: false,
          error: "TELEGRAM_BOT_TOKEN not configured",
          description: "Please add TELEGRAM_BOT_TOKEN to your environment variables in the Vars section.",
        },
        { status: 500 },
      )
    }

    if (botToken.includes("123456789") || botToken.length < 40) {
      return NextResponse.json(
        {
          ok: false,
          error: "Invalid bot token",
          description:
            "The TELEGRAM_BOT_TOKEN appears to be a placeholder. Please set your real bot token from @BotFather.",
        },
        { status: 500 },
      )
    }

    let response
    if (!webhookUrl || webhookUrl === "") {
      // Delete webhook (disconnect)
      response = await fetch(`https://api.telegram.org/bot${botToken}/deleteWebhook`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      })
    } else {
      // Set webhook
      response = await fetch(`https://api.telegram.org/bot${botToken}/setWebhook`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: webhookUrl }),
      })
    }

    const result = await response.json()

    if (!result.ok) {
      let description = result.description || "Unknown error"
      if (result.error_code === 401) {
        description = "Invalid bot token. Please check your TELEGRAM_BOT_TOKEN in the Vars section."
      }
      return NextResponse.json({ ...result, description })
    }

    return NextResponse.json(result)
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: String(error),
        description: "Failed to connect to Telegram API. Check your internet connection and bot token.",
      },
      { status: 500 },
    )
  }
}

export async function GET() {
  try {
    const botToken = process.env.TELEGRAM_BOT_TOKEN

    if (!botToken) {
      return NextResponse.json(
        {
          ok: false,
          error: "TELEGRAM_BOT_TOKEN not configured",
          description: "Please add TELEGRAM_BOT_TOKEN to your environment variables in the Vars section.",
        },
        { status: 500 },
      )
    }

    if (botToken.includes("123456789") || botToken.length < 40) {
      return NextResponse.json(
        {
          ok: false,
          error: "Invalid bot token",
          description:
            "The TELEGRAM_BOT_TOKEN appears to be a placeholder. Please set your real bot token from @BotFather.",
        },
        { status: 500 },
      )
    }

    // Get webhook info
    const response = await fetch(`https://api.telegram.org/bot${botToken}/getWebhookInfo`)
    const result = await response.json()

    if (!result.ok) {
      let description = result.description || "Unknown error"
      if (result.error_code === 401) {
        description = "Invalid bot token. Please check your TELEGRAM_BOT_TOKEN in the Vars section."
      }
      return NextResponse.json({ ...result, description })
    }

    return NextResponse.json(result)
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: String(error),
        description: "Failed to connect to Telegram API. Check your internet connection and bot token.",
      },
      { status: 500 },
    )
  }
}
