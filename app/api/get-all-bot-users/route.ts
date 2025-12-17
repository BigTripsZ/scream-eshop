import { NextResponse } from "next/server"
import { getRedis } from "@/lib/telegram-bot"
import type { TelegramUser } from "@/lib/telegram-bot"

// API route to get all bot users (for admin dashboard)
export async function POST(request: Request) {
  try {
    const { secret } = await request.json()

    // Verify admin secret
    if (!secret || secret !== process.env.ADMIN_SECRET) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    const redis = getRedis()
    if (!redis) {
      return NextResponse.json({ success: false, error: "Database not available" }, { status: 500 })
    }

    // Scan for all user keys
    const keys = await redis.keys("telegram:user:*")
    const users: TelegramUser[] = []

    for (const key of keys) {
      try {
        const user = await redis.get<TelegramUser>(key)
        if (user) {
          users.push(user)
        }
      } catch (err) {
        console.error("[v0] Error fetching user:", key, err)
      }
    }

    return NextResponse.json({
      success: true,
      users,
    })
  } catch (error) {
    console.error("[v0] Error getting users:", error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    )
  }
}
