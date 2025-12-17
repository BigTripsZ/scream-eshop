import { NextResponse } from "next/server"
import { getUser, updateUser } from "@/lib/telegram-bot"

// API route to reset a specific user's bot state (for admin use)
export async function POST(request: Request) {
  try {
    const { secret, userId } = await request.json()

    // Verify admin secret
    if (!secret || secret !== process.env.ADMIN_SECRET) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    if (!userId) {
      return NextResponse.json({ success: false, error: "User ID required" }, { status: 400 })
    }

    // Get the user
    const user = await getUser(userId)

    if (!user) {
      return NextResponse.json({ success: false, error: "User not found" }, { status: 404 })
    }

    // Reset user state to Idle and clear metadata
    await updateUser(userId, {
      currentState: "Idle",
      metadata: {},
    })

    return NextResponse.json({
      success: true,
      message: `User ${userId} has been reset to idle state`,
    })
  } catch (error) {
    console.error("[v0] Error resetting user:", error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    )
  }
}
