import { NextResponse } from "next/server"
import { storage } from "@/lib/storage"

export async function GET() {
  try {
    console.log("[v0] API: Fetching presentations")
    const presentations = await storage.getPresentations()
    console.log("[v0] API: Got presentations:", presentations?.length || 0)

    if (!Array.isArray(presentations)) {
      console.error("[v0] API: presentations is not an array:", typeof presentations)
      return NextResponse.json([])
    }

    const formatted = await Promise.all(
      presentations.map(async (p) => ({
        ...p,
        slide_count: (await storage.getSlides(p.id)).length,
      })),
    )

    console.log("[v0] API: Returning", formatted.length, "presentations")
    return NextResponse.json(formatted)
  } catch (error) {
    console.error("[v0] API: Error fetching presentations:", error)
    console.error("[v0] API: Error details:", error instanceof Error ? error.message : String(error))
    return NextResponse.json([])
  }
}

export async function POST(request: Request) {
  try {
    const { title } = await request.json()
    const presentation = await storage.createPresentation(title)
    return NextResponse.json(presentation)
  } catch (error) {
    console.error("Error creating presentation:", error)
    return NextResponse.json({ error: "Failed to create presentation" }, { status: 500 })
  }
}
