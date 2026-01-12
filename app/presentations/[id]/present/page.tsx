"use client"
import PresentationViewerClient from "./presentation-viewer-client"

interface Slide {
  id: string
  slide_number: number
  title: string
  content: string
  notes: string
}

interface Presentation {
  id: string
  title: string
  description: string
}

interface Material {
  id: string
  filename: string
  content: string
}

interface Message {
  role: "user" | "bot"
  content: string
}

export default async function PresentationViewerPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params
  return <PresentationViewerClient id={resolvedParams.id} />
}
