import { type NextRequest, NextResponse } from "next/server"
import { blockUser, getUser } from "@/lib/telegram-bot"

export async function POST(request: NextRequest) {
  try {
    const { secret, userId } = await request.json()

    if (secret !== process.env.ADMIN_SECRET) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    if (!userId) {
      return NextResponse.json({ success: false, error: "User ID is required" }, { status: 400 })
    }

    const user = await getUser(userId)
    if (!user) {
      return NextResponse.json({ success: false, error: "User not found" }, { status: 404 })
    }

    if (user.role === "Admin") {
      return NextResponse.json({ success: false, error: "Cannot block admin users" }, { status: 400 })
    }

    await blockUser(userId)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error blocking user:", error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Failed to block user" },
      { status: 500 },
    )
  }
}
