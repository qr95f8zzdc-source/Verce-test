import { NextResponse } from "next/server"
import { storage } from "@/lib/storage"

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const presentation = storage.getPresentation(id)

    if (!presentation) {
      return NextResponse.json({ error: "Presentation not found" }, { status: 404 })
    }

    return NextResponse.json(presentation)
  } catch (error) {
    console.error("Error fetching presentation:", error)
    return NextResponse.json({ error: "Failed to fetch presentation" }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params

    // Check if presentation exists
    const presentation = storage.getPresentation(id)
    if (!presentation) {
      return NextResponse.json({ error: "Presentation not found" }, { status: 404 })
    }

    // Delete the presentation and all related data
    storage.deletePresentation(id)

    return NextResponse.json({ success: true, message: "Presentation deleted successfully" })
  } catch (error) {
    console.error("Error deleting presentation:", error)
    return NextResponse.json({ error: "Failed to delete presentation" }, { status: 500 })
  }
}
