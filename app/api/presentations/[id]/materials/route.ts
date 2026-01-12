import { NextResponse } from "next/server"
import { storage } from "@/lib/storage"

async function extractTextFromPPTX(file: File): Promise<string> {
  try {
    const JSZip = (await import("jszip")).default
    const zip = new JSZip()
    const arrayBuffer = await file.arrayBuffer()
    const contents = await zip.loadAsync(arrayBuffer)

    let extractedText = ""
    const slideFiles = Object.keys(contents.files).filter((name) => name.match(/ppt\/slides\/slide\d+\.xml/))

    for (const slideName of slideFiles) {
      const slideContent = await contents.files[slideName].async("text")
      const text = slideContent
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim()
      extractedText += text + "\n\n"
    }

    return extractedText || "Unable to extract text from PowerPoint file"
  } catch (error) {
    console.error("Error extracting PPTX text:", error)
    return "Error processing PowerPoint file"
  }
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const materials = storage.getMaterials(id)
    return NextResponse.json(materials)
  } catch (error) {
    console.error("Error fetching materials:", error)
    return NextResponse.json({ error: "Failed to fetch materials" }, { status: 500 })
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const formData = await request.formData()
    const file = formData.get("file") as File
    const filename = formData.get("filename") as string
    const fileType = formData.get("file_type") as string

    let content = ""

    if (
      fileType === "application/vnd.openxmlformats-officedocument.presentationml.presentation" ||
      filename.endsWith(".pptx")
    ) {
      content = await extractTextFromPPTX(file)
    } else if (fileType === "application/vnd.ms-powerpoint" || filename.endsWith(".ppt")) {
      content = "Legacy .ppt files are not supported. Please convert to .pptx format."
    } else {
      content = await file.text()
    }

    const material = storage.createMaterial(id, {
      presentation_id: id,
      title: filename,
      content: content,
      file_type: fileType,
    })

    return NextResponse.json(material)
  } catch (error) {
    console.error("Error uploading material:", error)
    return NextResponse.json({ error: "Failed to upload material" }, { status: 500 })
  }
}
