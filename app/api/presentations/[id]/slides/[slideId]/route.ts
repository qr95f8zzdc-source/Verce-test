import { NextResponse } from "next/server"
import { storage } from "@/lib/storage"

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string; slideId: string }> }) {
  try {
    const { id, slideId } = await params

    storage.deleteSlide(slideId, id)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting slide:", error)
    return NextResponse.json({ error: "Failed to delete slide" }, { status: 500 })
  }
}
