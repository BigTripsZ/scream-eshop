import { NextResponse } from "next/server"
import { getBotWelcomeSettings } from "@/lib/db"

export async function GET() {
  try {
    const settings = await getBotWelcomeSettings()
    return NextResponse.json(settings)
  } catch (error) {
    console.error("Error fetching bot welcome settings:", error)
    return NextResponse.json({ welcomeImage: "", welcomeMessage: "Welcome to Scream eShop!" }, { status: 500 })
  }
}
