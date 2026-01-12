import { NextResponse } from "next/server"
import { storage } from "@/lib/storage"

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const slides = storage.getSlides(id)
    return NextResponse.json(slides)
  } catch (error) {
    console.error("Error fetching slides:", error)
    return NextResponse.json({ error: "Failed to fetch slides" }, { status: 500 })
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const slideData = await request.json()

    if (slideData.id && !slideData.id.startsWith("temp-")) {
      storage.updateSlide(slideData.id, id, slideData)
      const updatedSlide = storage.getSlide(slideData.id, id)
      return NextResponse.json(updatedSlide)
    } else {
      const { id: tempId, ...insertData } = slideData
      const newSlide = storage.createSlide(id, { ...insertData, presentation_id: id })
      return NextResponse.json(newSlide)
    }
  } catch (error) {
    console.error("Error saving slide:", error)
    return NextResponse.json({ error: "Failed to save slide" }, { status: 500 })
  }
}
