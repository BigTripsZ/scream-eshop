import { type NextRequest, NextResponse } from "next/server"
import { getFeaturedProducts } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const products = await getFeaturedProducts()

    return NextResponse.json(
      {
        products,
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
    console.error("Error fetching products:", error)
    return NextResponse.json(
      {
        products: [],
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
