import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { query, orientation = "landscape", perPage = 5, page = 1 } = await request.json()

    const apiKey = process.env.Pexels || localStorage?.getItem("pexels_api_key")

    if (!apiKey) {
      return NextResponse.json({ error: "Pexels API key not configured" }, { status: 500 })
    }

    const response = await fetch(
      `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&orientation=${orientation}&per_page=${perPage}&page=${page}`,
      {
        headers: {
          Authorization: apiKey,
        },
      },
    )

    if (!response.ok) {
      throw new Error(`Pexels API error: ${response.statusText}`)
    }

    const data = await response.json()

    if (data.photos && data.photos.length > 0) {
      return NextResponse.json({
        photos: data.photos.map((photo: any) => ({
          imageUrl: photo.src.large2x,
          photographer: photo.photographer,
          photographerUrl: photo.photographer_url,
          id: photo.id,
        })),
      })
    }

    return NextResponse.json({ error: "No images found" }, { status: 404 })
  } catch (error) {
    console.error("Pexels API error:", error)
    return NextResponse.json({ error: "Failed to fetch image from Pexels" }, { status: 500 })
  }
}
