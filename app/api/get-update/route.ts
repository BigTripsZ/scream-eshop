import { type NextRequest, NextResponse } from "next/server"
import { getUpdate } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const update = await getUpdate()

    return NextResponse.json(
      {
        text: update || "Welcome to Scream eShop™",
        success: true,
      },
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-cache, no-store, must-revalidate",
        },
      },
    )
  } catch (error) {
    console.error("[v0] Error fetching update:", error)
    return NextResponse.json(
      {
        text: "Welcome to Scream eShop™",
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      {
        status: 200, // Return 200 to prevent HTML error pages
        headers: {
          "Content-Type": "application/json",
        },
      },
    )
  }
}
