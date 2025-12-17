import { NextResponse } from "next/server"
import { getShopProducts } from "@/lib/db"

export async function GET() {
  try {
    const products = await getShopProducts()
    return NextResponse.json({ products })
  } catch (error) {
    console.error("Error fetching shop products:", error)
    return NextResponse.json({ products: [] })
  }
}
