import { type NextRequest, NextResponse } from "next/server"
import { put } from "@vercel/blob"

export async function POST(req: NextRequest) {
  console.log("[v0] Upload image request received")

  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      console.error("[v0] BLOB_READ_WRITE_TOKEN not configured")
      return NextResponse.json(
        {
          success: false,
          error:
            "Image storage not configured. Please add BLOB_READ_WRITE_TOKEN in the Vars section and ensure Vercel Blob integration is connected.",
        },
        { status: 500 },
      )
    }

    const formData = await req.formData()
    const secret = formData.get("secret") as string
    const imageFile = formData.get("image") as File

    console.log("[v0] Upload params - secret provided:", !!secret, "file:", imageFile?.name)

    // Verify admin secret
    if (secret !== process.env.ADMIN_SECRET) {
      console.error("[v0] Unauthorized upload attempt")
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    if (!imageFile) {
      return NextResponse.json({ success: false, error: "No image provided" }, { status: 400 })
    }

    const validTypes = ["image/jpeg", "image/png", "image/gif", "image/webp", "image/jpg"]
    if (!validTypes.includes(imageFile.type)) {
      return NextResponse.json(
        { success: false, error: `Invalid image type: ${imageFile.type}. Allowed: JPEG, PNG, GIF, WebP` },
        { status: 400 },
      )
    }

    if (imageFile.size > 10 * 1024 * 1024) {
      return NextResponse.json({ success: false, error: "Image size must be under 10MB" }, { status: 400 })
    }

    const extension = imageFile.name.split(".").pop()?.toLowerCase() || "jpg"
    const sanitizedName = imageFile.name
      .replace(/\.[^/.]+$/, "")
      .replace(/[^a-zA-Z0-9]/g, "_")
      .substring(0, 50)
    const filename = `product-images/${Date.now()}-${sanitizedName}.${extension}`

    console.log("[v0] Uploading to Vercel Blob:", filename)

    // Upload to Vercel Blob
    const blob = await put(filename, imageFile, {
      access: "public",
    })

    console.log("[v0] Upload successful:", blob.url)
    return NextResponse.json({ success: true, imageUrl: blob.url })
  } catch (error) {
    console.error("[v0] Image upload error:", error)
    const errorMessage = error instanceof Error ? error.message : "Upload failed"

    if (errorMessage.includes("BLOB") || errorMessage.includes("token")) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Image storage not configured properly. Please check BLOB_READ_WRITE_TOKEN in Vars and ensure Vercel Blob integration is connected.",
        },
        { status: 500 },
      )
    }
    return NextResponse.json({ success: false, error: errorMessage }, { status: 500 })
  }
}
