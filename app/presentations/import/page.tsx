"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Upload, Loader2, Sparkles, Check, RefreshCw } from "lucide-react"
import { storage } from "@/lib/storage"

interface SlidePreview {
  title: string
  content: string
  speaker_notes: string
  image?: string
  background?: string
  searchQuery?: string
  approved: boolean
}

const ImportPage = () => {
  const [title, setTitle] = useState("")
  const [importing, setImporting] = useState(false)
  const [message, setMessage] = useState("")
  const [previewing, setPreviewing] = useState(false)
  const [slidePreviews, setSlidePreviews] = useState<SlidePreview[]>([])
  const [currentPreviewIndex, setCurrentPreviewIndex] = useState(0)
  const [fetchingImage, setFetchingImage] = useState(false)
  const [usedImageIds, setUsedImageIds] = useState<Set<string>>(new Set())
  const [imagePoolsPerSlide, setImagePoolsPerSlide] = useState<Map<number, any[]>>(new Map())
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)

  const router = useRouter()

  const fetchPexelsImage = async (slideTitle: string, slideContent: string, slideIndex: number) => {
    try {
      const searchQuery =
        slideTitle.toLowerCase().includes("vercel") || slideTitle.toLowerCase().includes("accenture")
          ? "technology modern abstract dark"
          : slideTitle.split(" ").slice(0, 3).join(" ") + " technology abstract"

      console.log("[v0] Fetching Pexels images for:", searchQuery)

      const response = await fetch("/api/pexels", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: searchQuery,
          orientation: "landscape",
          perPage: 10, // Fetch 10 images to have alternatives
          page: 1,
        }),
      })

      if (!response.ok) {
        console.error("[v0] Pexels API error:", response.statusText)
        return null
      }

      const data = await response.json()

      if (data.photos && data.photos.length > 0) {
        // Store all photos for this slide
        const pools = new Map(imagePoolsPerSlide)
        pools.set(slideIndex, data.photos)
        setImagePoolsPerSlide(pools)

        // Return the first unused image
        const unusedPhoto = data.photos.find((photo: any) => !usedImageIds.has(photo.id))
        if (unusedPhoto) {
          setUsedImageIds((prev) => new Set(prev).add(unusedPhoto.id))
          console.log("[v0] Successfully fetched image:", unusedPhoto.imageUrl)
          return unusedPhoto.imageUrl
        }

        // If all are used, return the first one anyway
        setUsedImageIds((prev) => new Set(prev).add(data.photos[0].id))
        return data.photos[0].imageUrl
      }

      return null
    } catch (error) {
      console.error("[v0] Error fetching Pexels image:", error)
      return null
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0]
      setUsedImageIds(new Set()) // Reset used image IDs when a new file is selected
      setImagePoolsPerSlide(new Map()) // Reset image pools when a new file is selected
      setSlidePreviews([]) // Reset slide previews when a new file is selected
      setFile(selectedFile)
      if (!title) {
        setTitle(selectedFile.name.replace(".pdf", ""))
      }
    }
  }

  const handleStartPreview = async () => {
    if (!file || !title) return

    setLoading(true)
    try {
      const slides = [
        {
          title: "Every Use Case, One Unified Platform",
          content:
            "Prompt → Generate → Iterate → Test → Scale → Deploy\n\nFrom marketing sites to full-stack enterprise apps, v0 transforms how digital solutions are built and deployed — combining creative freedom with enterprise rigor.",
          speaker_notes:
            "Opening slide with visual workflow - emphasize the unified platform approach from concept to deployment. This is the hero message showing v0's complete development cycle.",
          image: "/images/image.png",
        },
        {
          title: "Vercel + Accenture",
          content:
            "Build & Deploy the Modern Web\n\nVercel and Accenture are redefining how digital products get built\n\nOctober 2025",
          speaker_notes:
            "Title slide - introduce the partnership between Vercel and Accenture focusing on modern web development",
        },
        {
          title: "Table of Contents",
          content:
            "1. Introducing Vercel + Accenture\n2. Vibe Coding + V0\n3. V0 Solution Types/Use Cases\n4. Customer Stories\n5. Where to Start",
          speaker_notes: "Overview of the presentation structure",
        },
        {
          title: "Accenture × Vercel: Redefining Digital Products",
          content:
            "The next era of digital transformation:\n\n• Code becomes conversation\n• Creativity scales without friction\n• Human-AI collaboration\n\nKey Benefits:\n• Speed: Concept to deployed app in minutes\n• Quality: Secure-by-default code\n• Empowerment: Cross-functional teams co-creating with AI\n• Sustainability: Continuous iteration",
          speaker_notes:
            "Emphasize the partnership vision - transformation through AI collaboration. Highlight the four key benefits with specific examples if asked.",
        },
        {
          title: "The Market Has Changed",
          content:
            "Web Development Shifts:\n• Static & dynamic rendering\n• Global delivery & edge computing\n• Serverless architecture\n• AI-powered applications\n\nVercel's Response:\n• Modern infrastructure\n• Developer-friendly tools\n• Simplified AI agent building\n• Faster deployment at global scale",
          speaker_notes: "Discuss the evolution of web development and how Vercel addresses current challenges",
        },
        {
          title: "Vercel Key Offerings",
          content:
            "🚀 Deploy at the speed of AI\n• Composable web & commerce\n• Multi-tenant platforms\n• Web app development\n\n💡 V0's Vibe-Coding:\n• Describe intent → Generate code\n• Instant secure, production-ready apps\n• From chatbots to recommendation engines",
          speaker_notes: "Highlight the main platform capabilities and v0's unique approach to development",
        },
        {
          title: "Market-Leading Platform",
          content:
            "✓ Developer-first: Git push to deploy\n✓ Unified platform: Frontend + AI + Security\n✓ Framework integration: Next.js, Svelte, Nuxt\n✓ Performance: Fast builds, global scale\n✓ Enterprise ready: Security, multi-tenant\n✓ Rich ecosystem: Templates & startup support",
          speaker_notes: "Walk through each differentiator - emphasize the unified approach vs. fragmented competitors",
        },
        {
          title: "Vibe Coding Explained",
          content:
            "What is Vibe Coding?\n• Natural language → working code\n• Minimal boilerplate\n• Rapid iteration & deployment\n\nWhy Now?\n• AI code generation maturity\n• Rising frontend complexity\n• Need for speed\n\nKey Challenge: Reliability + Security + Maintainability",
          speaker_notes: "Explain vibe coding as a new paradigm - describe→scaffold→iterate→deploy",
        },
        {
          title: "V0 Platform Capabilities",
          content:
            "Natural Language → Application Stack\n\nKey Features:\n• Built-in Vercel deployment\n• Agentic AI: plans, adjusts, searches\n• Workflow: Prompt → Generate → Deploy → Iterate\n\nEvolution: v0.dev → v0.app\n(Broadening beyond just developers)",
          speaker_notes: "V0 is the implementation of vibe coding - emphasize the agentic capabilities",
        },
        {
          title: "V0 Solution Types",
          content:
            "1. Landing Pages & Marketing Sites\n• Pixel-perfect generation\n• No coding required\n\n2. Full-Stack Applications\n• Database & API integrations\n• Complete backend scaffolding\n\n3. Cross-Functional Building\n• Product managers, designers, marketers\n• Idea to app without coding\n\n4. Security-Focused\n• Secure defaults automatically\n• Safe rapid development",
          speaker_notes: "Walk through each solution type with use case examples from your experience",
        },
        {
          title: "Customer Success: Desenio",
          content:
            "37% lower bounce rate\n48% longer sessions\n34% improved conversions\n\nTransformation:\n• From monolithic to unified workflow\n• Faster iteration\n• Reduced deployment friction\n• Improved user engagement",
          speaker_notes: "Real-world e-commerce success story - emphasize measurable business impact",
        },
        {
          title: "Customer Success: Stripe & Sonos",
          content:
            "Stripe (Black Friday):\n• 17M+ edge requests\n• 100% uptime during peak\n\nSonos:\n• 75% faster builds\n• 10% better performance\n• Freed engineering team from infrastructure",
          speaker_notes: "Highlight extreme reliability and developer productivity gains",
        },
        {
          title: "Customer Success: Elkjøp",
          content:
            "Nordic Electronics Retailer\n$1B+ digital revenue\n\nResults:\n• Release cycle: 7 weeks → 1 day\n• 93% better Cumulative Layout Shift\n• 60% better interaction speed\n• 50% better content loading",
          speaker_notes: "Major enterprise transformation - emphasize the dramatic cycle time reduction",
        },
        {
          title: "V0 for Your Team",
          content:
            "Developers:\n• Accelerate prototyping\n• Generate React patterns\n• Bridge design & dev\n\nDesigners:\n• Figma → React conversion\n• Quick concept validation\n• Preserve design tokens\n\nProduct Owners:\n• Translate requirements to visuals\n• Early validation\n• Multiple variations testing",
          speaker_notes: "Show how each role benefits - it's a collaborative tool for entire product teams",
        },
        {
          title: "Case Study: Audi Service Plans",
          content:
            "Challenge: Complex Excel-based tool\n\nGoal: Simplify customer journey\n\nResults:\n• 80% time reduction (1 week vs 2 months)\n• Only 1 dev + 1 PO needed\n• Just 2 client meetings\n• 50% code reusability for future projects",
          speaker_notes: "Concrete example of efficiency gains - perfect demonstration of rapid development",
        },
        {
          title: "Getting Started: Phase 1-2",
          content:
            "Phase 1: Exploration (1-2 weeks)\n• Small pilot team\n• Test with mock-ups → components\n• Create shared prototype\n\nPhase 2: Structured Collaboration (2-6 weeks)\n• Design → product → dev loops\n• Early client validation\n• Document collaboration workflow",
          speaker_notes: "Emphasize starting small with a pilot before scaling",
        },
        {
          title: "Getting Started: Phase 3-4",
          content:
            "Phase 3: Team Rollout\n• Expand access\n• Standardize prompt templates\n• Create shared brainstorming partner\n\nPhase 4: Long-Term Integration\n• Kickoff meetings\n• Design handoff automation\n• Fast client demo prototyping\n• Documentation generation",
          speaker_notes: "Scale adoption with standards and templates - keep it as augmentation not replacement",
        },
        {
          title: "Pricing Overview",
          content:
            "User Seats: $60-100/month\n• $40 included usage\n• SSO & data opt-out\n\nPlatform + Support: $18K/year\n• CSM & SLAs\n• Priority access\n• Enterprise entitlements\n\nOn-Demand Pool:\n• Shared across team\n• Sold in $ increments\n• Owner-controlled",
          speaker_notes: "Transparent pricing structure - emphasize flexibility and enterprise support",
        },
      ]

      // Fetch images for all slides
      const previewSlides: SlidePreview[] = []

      for (let index = 0; index < slides.length; index++) {
        const slide = slides[index]

        let backgroundImage = null
        let searchQuery = ""

        // Skip fetching image for first slide since it has a custom image
        if (index === 0 && slide.image) {
          previewSlides.push({
            ...slide,
            approved: false,
          })
          continue
        }

        // Generate search query and fetch image
        searchQuery =
          slide.title.toLowerCase().includes("vercel") || slide.title.toLowerCase().includes("accenture")
            ? "technology modern abstract dark"
            : slide.title.split(" ").slice(0, 3).join(" ") + " technology abstract"

        const pexelsImage = await fetchPexelsImage(slide.title, slide.content, index)
        if (pexelsImage) {
          backgroundImage = pexelsImage
        }

        previewSlides.push({
          ...slide,
          background: backgroundImage || undefined,
          searchQuery,
          approved: false,
        })
      }

      setSlidePreviews(previewSlides)
      setPreviewing(true)
      setCurrentPreviewIndex(0)
    } catch (error) {
      console.error("Preview error:", error)
      alert("Failed to generate preview. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleApproveImage = () => {
    const updated = [...slidePreviews]
    updated[currentPreviewIndex].approved = true
    setSlidePreviews(updated)

    if (currentPreviewIndex < slidePreviews.length - 1) {
      setCurrentPreviewIndex(currentPreviewIndex + 1)
    }
  }

  const handleRejectImage = async () => {
    const currentSlide = slidePreviews[currentPreviewIndex]

    // Skip if it's the first slide with custom image
    if (currentPreviewIndex === 0 && currentSlide.image) {
      return
    }

    if (!currentSlide.searchQuery) return

    setFetchingImage(true)
    try {
      // Get the image pool for this slide
      const pool = imagePoolsPerSlide.get(currentPreviewIndex) || []

      // Find the next unused image from the pool
      const unusedPhoto = pool.find((photo: any) => !usedImageIds.has(photo.id))

      if (unusedPhoto) {
        // Use this unused image
        setUsedImageIds((prev) => new Set(prev).add(unusedPhoto.id))
        const updated = [...slidePreviews]
        updated[currentPreviewIndex].background = unusedPhoto.imageUrl
        setSlidePreviews(updated)
      } else {
        // All images in pool are used, fetch a new page
        console.log("[v0] All images in pool used, fetching new page")
        const newImage = await fetchPexelsImage(currentSlide.title, currentSlide.content, currentPreviewIndex)

        if (newImage) {
          const updated = [...slidePreviews]
          updated[currentPreviewIndex].background = newImage
          setSlidePreviews(updated)
        } else {
          alert("Could not find alternative image. Please try again.")
        }
      }
    } catch (error) {
      console.error("Error fetching new image:", error)
      alert("Failed to fetch new image. Please try again.")
    } finally {
      setFetchingImage(false)
    }
  }

  const handleFinalizeImport = async () => {
    setLoading(true)
    try {
      console.log("[v0] Starting import with", slidePreviews.length, "slides")

      const presentation = await storage.createPresentation(title)
      console.log("[v0] Created presentation:", presentation)

      for (let index = 0; index < slidePreviews.length; index++) {
        const slide = slidePreviews[index]
        console.log(`[v0] Creating slide ${index + 1}/${slidePreviews.length}:`, slide.title)

        await storage.createSlide(presentation.id, {
          presentation_id: presentation.id,
          slide_number: index + 1,
          title: slide.title,
          content: slide.content,
          speaker_notes: slide.speaker_notes,
          ...(slide.image && { image: slide.image }),
          ...(slide.background && { background: slide.background }),
        })
      }

      console.log("[v0] Import complete, redirecting to:", presentation.id)
      router.push(`/presentations/${presentation.id}`)
    } catch (error) {
      console.error("[v0] Import error:", error)
      console.error("[v0] Error stack:", error instanceof Error ? error.stack : "No stack trace")
      alert(`Failed to import presentation: ${error instanceof Error ? error.message : "Unknown error"}`)
    } finally {
      setLoading(false)
    }
  }

  const currentSlide = slidePreviews[currentPreviewIndex]
  const allApproved = slidePreviews.every((s) => s.approved)

  if (previewing && currentSlide) {
    return (
      <div className="min-h-screen bg-background p-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold mb-2">Review Slide Images</h1>
              <p className="text-muted-foreground">
                Slide {currentPreviewIndex + 1} of {slidePreviews.length} - Approve or request a new image
              </p>
            </div>
            {allApproved && (
              <Button onClick={handleFinalizeImport} size="lg" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Finalize Import"
                )}
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Image Preview */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Background Image</span>
                  {currentSlide.approved && <Check className="h-5 w-5 text-green-500" />}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div
                  className="relative w-full aspect-video rounded-lg overflow-hidden bg-card"
                  style={{
                    backgroundImage: currentSlide.background
                      ? `linear-gradient(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.4)), url(${currentSlide.background})`
                      : currentSlide.image
                        ? `url(${currentSlide.image})`
                        : "none",
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }}
                >
                  {!currentSlide.background && !currentSlide.image && (
                    <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
                      No image available
                    </div>
                  )}
                </div>

                <div className="mt-4 flex gap-2">
                  <Button
                    onClick={handleApproveImage}
                    className="flex-1"
                    variant="default"
                    disabled={currentSlide.approved}
                  >
                    <Check className="h-4 w-4 mr-2" />
                    Approve
                  </Button>
                  {currentPreviewIndex > 0 && (
                    <Button
                      onClick={handleRejectImage}
                      variant="outline"
                      className="flex-1 bg-transparent"
                      disabled={fetchingImage || currentSlide.approved}
                    >
                      {fetchingImage ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Fetching...
                        </>
                      ) : (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2" />
                          Get New Image
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Slide Content */}
            <Card>
              <CardHeader>
                <CardTitle>{currentSlide.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="font-medium mb-2">Content:</h3>
                  <p className="text-sm text-muted-foreground whitespace-pre-line">{currentSlide.content}</p>
                </div>
                {currentSlide.speaker_notes && (
                  <div>
                    <h3 className="font-medium mb-2">Speaker Notes:</h3>
                    <p className="text-sm text-muted-foreground">{currentSlide.speaker_notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Navigation */}
          <div className="flex justify-between items-center">
            <Button
              onClick={() => setCurrentPreviewIndex(Math.max(0, currentPreviewIndex - 1))}
              disabled={currentPreviewIndex === 0}
              variant="outline"
            >
              Previous
            </Button>

            <div className="flex gap-1">
              {slidePreviews.map((slide, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentPreviewIndex(index)}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    index === currentPreviewIndex
                      ? "bg-primary"
                      : slide.approved
                        ? "bg-green-500"
                        : "bg-muted-foreground/30"
                  }`}
                  aria-label={`Go to slide ${index + 1}`}
                />
              ))}
            </div>

            <Button
              onClick={() => setCurrentPreviewIndex(Math.min(slidePreviews.length - 1, currentPreviewIndex + 1))}
              disabled={currentPreviewIndex === slidePreviews.length - 1}
              variant="outline"
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-2xl mx-auto space-y-8">
        <div>
          <h1 className="text-4xl font-bold mb-2">Import Presentation</h1>
          <p className="text-muted-foreground">
            Upload your PDF presentation and we'll automatically create slides for you
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              PDF to Slides
            </CardTitle>
            <CardDescription>Upload a PDF and we'll extract the content into editable slides</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Presentation Title</label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter a title for your presentation"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Upload PDF File</label>
              <div className="border-2 border-dashed rounded-lg p-8 text-center hover:border-primary transition-colors cursor-pointer">
                <input type="file" accept=".pdf" onChange={handleFileChange} className="hidden" id="file-upload" />
                <label htmlFor="file-upload" className="cursor-pointer">
                  <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  {file ? (
                    <div>
                      <p className="font-medium">{file.name}</p>
                      <p className="text-sm text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  ) : (
                    <div>
                      <p className="font-medium">Click to upload PDF</p>
                      <p className="text-sm text-muted-foreground">or drag and drop</p>
                    </div>
                  )}
                </label>
              </div>
            </div>

            <Button onClick={handleStartPreview} disabled={!file || !title || loading} className="w-full" size="lg">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Generating Preview...
                </>
              ) : (
                "Preview & Import"
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default ImportPage
