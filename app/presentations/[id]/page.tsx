"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Plus, Trash2, ChevronLeft, ChevronRight, Save, Play, FileText } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"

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

export default async function PresentationEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params

  return <PresentationEditor presentationId={resolvedParams.id} />
}

function PresentationEditor({ presentationId }: { presentationId: string }) {
  const router = useRouter()
  const [presentation, setPresentation] = useState<Presentation | null>(null)
  const [slides, setSlides] = useState<Slide[]>([])
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadPresentation()
  }, [presentationId])

  async function loadPresentation() {
    try {
      const [presResponse, slidesResponse] = await Promise.all([
        fetch(`/api/presentations/${presentationId}`),
        fetch(`/api/presentations/${presentationId}/slides`),
      ])

      if (presResponse.ok) {
        const presData = await presResponse.json()
        setPresentation(presData)
      }

      if (slidesResponse.ok) {
        const slidesData = await slidesResponse.json()
        setSlides(slidesData.length > 0 ? slidesData : [createEmptySlide(1)])
      } else {
        setSlides([createEmptySlide(1)])
      }
    } catch (error) {
      console.error("Failed to load presentation:", error)
      setSlides([createEmptySlide(1)])
    } finally {
      setLoading(false)
    }
  }

  function createEmptySlide(slideNumber: number): Slide {
    return {
      id: `temp-${Date.now()}-${slideNumber}`,
      slide_number: slideNumber,
      title: "",
      content: "",
      notes: "",
    }
  }

  async function saveSlide(slide: Slide) {
    setSaving(true)
    try {
      const response = await fetch(`/api/presentations/${presentationId}/slides`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...slide, presentation_id: presentationId }),
      })

      if (response.ok) {
        const savedSlide = await response.json()
        setSlides(slides.map((s) => (s.id === slide.id ? savedSlide : s)))
      }
    } catch (error) {
      console.error("Failed to save slide:", error)
    } finally {
      setSaving(false)
    }
  }

  function addSlide() {
    const newSlide = createEmptySlide(slides.length + 1)
    setSlides([...slides, newSlide])
    setCurrentSlideIndex(slides.length)
  }

  async function deleteSlide(slideId: string) {
    if (slides.length === 1) return

    try {
      if (!slideId.startsWith("temp-")) {
        await fetch(`/api/presentations/${presentationId}/slides/${slideId}`, {
          method: "DELETE",
        })
      }

      const newSlides = slides
        .filter((s) => s.id !== slideId)
        .map((s, idx) => ({
          ...s,
          slide_number: idx + 1,
        }))

      setSlides(newSlides)
      if (currentSlideIndex >= newSlides.length) {
        setCurrentSlideIndex(newSlides.length - 1)
      }
    } catch (error) {
      console.error("Failed to delete slide:", error)
    }
  }

  function updateCurrentSlide(updates: Partial<Slide>) {
    const updatedSlides = [...slides]
    updatedSlides[currentSlideIndex] = { ...updatedSlides[currentSlideIndex], ...updates }
    setSlides(updatedSlides)
  }

  const currentSlide = slides[currentSlideIndex]

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="text-muted-foreground">Loading presentation...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Link href="/presentations">
              <Button variant="outline">Back</Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold">{presentation?.title || "Untitled"}</h1>
              <p className="text-muted-foreground text-sm">{slides.length} slides</p>
            </div>
          </div>
          <div className="flex gap-3">
            <Link href={`/presentations/${presentationId}/materials`}>
              <Button variant="outline">
                <FileText className="w-4 h-4 mr-2" />
                Materials
              </Button>
            </Link>
            <Button
              onClick={() => saveSlide(currentSlide)}
              disabled={saving}
              className="bg-success hover:bg-success/90 text-success-foreground"
            >
              <Save className="w-4 h-4 mr-2" />
              {saving ? "Saving..." : "Save"}
            </Button>
            <Button
              onClick={() => router.push(`/presentations/${presentationId}/present`)}
              className="bg-primary hover:bg-primary/90"
            >
              <Play className="w-4 h-4 mr-2" />
              Present
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-3">
            <Card className="bg-card border-border p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold">Slides</h3>
                <Button size="sm" onClick={addSlide} className="bg-primary hover:bg-primary/90">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <div className="space-y-2 max-h-[calc(100vh-16rem)] overflow-y-auto">
                {slides.map((slide, idx) => (
                  <div
                    key={slide.id}
                    onClick={() => setCurrentSlideIndex(idx)}
                    className={`p-3 rounded-lg cursor-pointer transition-colors ${
                      idx === currentSlideIndex
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary hover:bg-secondary/80"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="text-xs text-muted-foreground mb-1">Slide {idx + 1}</div>
                        <div className="text-sm font-medium truncate">{slide.title || "Untitled Slide"}</div>
                      </div>
                      {slides.length > 1 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            deleteSlide(slide.id)
                          }}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <div className="col-span-9">
            <Card className="bg-card border-border p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold">Slide {currentSlideIndex + 1}</h3>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setCurrentSlideIndex(Math.max(0, currentSlideIndex - 1))}
                    disabled={currentSlideIndex === 0}
                    className="border-border"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setCurrentSlideIndex(Math.min(slides.length - 1, currentSlideIndex + 1))}
                    disabled={currentSlideIndex === slides.length - 1}
                    className="border-border"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="text-sm text-muted-foreground mb-2 block">Slide Title</label>
                  <Input
                    value={currentSlide?.title || ""}
                    onChange={(e) => updateCurrentSlide({ title: e.target.value })}
                    placeholder="Enter slide title"
                    className="bg-input border-border text-lg"
                  />
                </div>

                <div>
                  <label className="text-sm text-muted-foreground mb-2 block">Content</label>
                  <Textarea
                    value={currentSlide?.content || ""}
                    onChange={(e) => updateCurrentSlide({ content: e.target.value })}
                    placeholder="Enter slide content (use bullet points, key facts, etc.)"
                    className="bg-input border-border min-h-[200px]"
                  />
                </div>

                <div>
                  <label className="text-sm text-muted-foreground mb-2 block">Speaker Notes</label>
                  <Textarea
                    value={currentSlide?.notes || ""}
                    onChange={(e) => updateCurrentSlide({ notes: e.target.value })}
                    placeholder="Add your speaking notes here"
                    className="bg-input border-border min-h-[120px]"
                  />
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
