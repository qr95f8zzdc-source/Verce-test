"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ChevronLeft, ChevronRight, Mic, Send, X } from "lucide-react"
import { Input } from "@/components/ui/input"
import { storage } from "@/lib/storage"

interface Slide {
  id: string
  slide_number: number
  title: string
  content: string
  speaker_notes: string
  image?: string
  background?: string // Added background field for slide backgrounds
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

export default function PresentationViewerClient({ id }: { id: string }) {
  const [presentation, setPresentation] = useState<Presentation | null>(null)
  const [slides, setSlides] = useState<Slide[]>([])
  const [materials, setMaterials] = useState<Material[]>([])
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0)
  const [messages, setMessages] = useState<Message[]>([])
  const [inputMessage, setInputMessage] = useState("")
  const [isListening, setIsListening] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [loading, setLoading] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<any>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [animationKey, setAnimationKey] = useState(0)
  const speechTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    loadPresentation()
    if (typeof window !== "undefined") {
      audioRef.current = new Audio()
      audioRef.current.onplay = () => setIsSpeaking(true)
      audioRef.current.onended = () => setIsSpeaking(false)
      audioRef.current.onerror = () => setIsSpeaking(false)

      if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
        const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition
        recognitionRef.current = new SpeechRecognition()
        recognitionRef.current.continuous = true
        recognitionRef.current.interimResults = true
        recognitionRef.current.lang = "en-US"
        recognitionRef.current.maxAlternatives = 1 // Reduced maxAlternatives for faster processing

        recognitionRef.current.onresult = (event: any) => {
          const lastResultIndex = event.results.length - 1
          const result = event.results[lastResultIndex]

          if (result.isFinal) {
            let transcript = result[0].transcript
            const original = transcript

            if (speechTimeoutRef.current) {
              clearTimeout(speechTimeoutRef.current)
            }

            speechTimeoutRef.current = setTimeout(() => {
              if (recognitionRef.current) {
                recognitionRef.current.stop()
              }

              transcript = transcript.replace(/\bversailles?\b/gi, "Vercel")
              transcript = transcript.replace(/\bversail\b/gi, "Vercel")
              transcript = transcript.replace(/\bverse?[ao]l+\b/gi, "Vercel")
              transcript = transcript.replace(/\bver\s*sale?\b/gi, "Vercel")
              transcript = transcript.replace(/\bver\s*sell?\b/gi, "Vercel")
              transcript = transcript.replace(/\bver\s*cel+\b/gi, "Vercel")
              transcript = transcript.replace(/\bthe\s*cell?\b/gi, "Vercel")
              transcript = transcript.replace(/\bthe\s*sale?\b/gi, "Vercel")
              transcript = transcript.replace(/\bvur\s*[cs]el+\b/gi, "Vercel")
              transcript = transcript.replace(/\bber\s*[cs]el+\b/gi, "Vercel")
              transcript = transcript.replace(/\bverse?\s*al+\b/gi, "Vercel")
              transcript = transcript.replace(/\bverce?l+\b/gi, "Vercel")
              transcript = transcript.replace(/\bver[cs]el+\b/gi, "Vercel")
              transcript = transcript.replace(/\bsound\b/gi, "Vercel")

              transcript = transcript.replace(/\baccent?\b/gi, "Accenture")
              transcript = transcript.replace(/\baccent[uy]re?\b/gi, "Accenture")
              transcript = transcript.replace(/\baksent[uy]re?\b/gi, "Accenture")
              transcript = transcript.replace(/\baxent[uy]re?\b/gi, "Accenture")

              console.log("[v0] Original transcript:", original)
              console.log("[v0] Corrected transcript:", transcript)

              handleSendMessage(transcript)
              setIsListening(false)
            }, 700) // Reduced timeout from 1500ms to 700ms for faster response
          }
        }

        recognitionRef.current.onerror = (event: any) => {
          console.log("[v0] Speech recognition error:", event.error)
          setIsListening(false)
          if (speechTimeoutRef.current) {
            clearTimeout(speechTimeoutRef.current)
          }
        }

        recognitionRef.current.onend = () => {
          setIsListening(false)
          if (speechTimeoutRef.current) {
            clearTimeout(speechTimeoutRef.current)
          }
        }
      }
    }

    return () => {
      if (speechTimeoutRef.current) {
        clearTimeout(speechTimeoutRef.current)
      }
    }
  }, [id])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  useEffect(() => {
    setAnimationKey((prev) => prev + 1)
  }, [currentSlideIndex])

  async function loadPresentation() {
    try {
      const presData = await storage.getPresentation(id)
      const slidesData = await storage.getSlides(id)
      const materialsData = await storage.getMaterials(id)

      console.log("[v0] Loaded presentation data:", {
        presentation: presData,
        slidesCount: slidesData.length,
        materialsCount: materialsData.length,
      })

      if (slidesData.length > 0) {
        console.log("[v0] First slide data:", slidesData[0])
      }

      if (presData) {
        setPresentation(presData as any)
      }

      if (slidesData && slidesData.length > 0) {
        setSlides(slidesData)
      }

      if (materialsData && materialsData.length > 0) {
        setMaterials(materialsData as any)
      }
    } catch (error) {
      console.error("Failed to load presentation:", error)
    } finally {
      setLoading(false)
    }
  }

  function buildPresentationContext() {
    const freshSlides = storage.getSlides(id)
    const freshMaterials = storage.getMaterials(id)
    const currentSlide = freshSlides[currentSlideIndex]

    let context = `
Presentation: ${presentation?.title}
Current Slide: ${currentSlideIndex + 1} of ${freshSlides.length}

CURRENT SLIDE DETAILS:
Title: ${currentSlide?.title || "Untitled"}
Content: ${currentSlide?.content || "No content"}
Speaker Notes: ${currentSlide?.speaker_notes || "No notes"}
Image: ${currentSlide?.image || "No image"}
Background: ${currentSlide?.background || "No background"}

COMPLETE DECK OVERVIEW (All ${freshSlides.length} Slides):
${freshSlides
  .map(
    (s, i) => `
Slide ${i + 1}: ${s.title}
Content: ${s.content || "No content"}
${s.speaker_notes ? `Notes: ${s.speaker_notes}` : ""}
${s.image ? `Image: ${s.image}` : ""}
${s.background ? `Background: ${s.background}` : ""}
`,
  )
  .join("\n---\n")}
    `.trim()

    if (freshMaterials && freshMaterials.length > 0) {
      context += `\n\nREFERENCE MATERIALS:\n${freshMaterials.map((m: any) => `${m.title || m.filename}:\n${m.content}`).join("\n\n---\n\n")}`
    }

    return context
  }

  async function handleSendMessage(text?: string) {
    const messageText = text || inputMessage.trim()
    if (!messageText) return

    setMessages((prev) => [...prev, { role: "user", content: messageText }])
    setInputMessage("")

    const context = buildPresentationContext()
    console.log("[v0] Sending context to API:", {
      contextLength: context.length,
      slidesCount: storage.getSlides(id).length,
      materialsCount: storage.getMaterials(id).length,
      firstFewChars: context.substring(0, 200),
    })

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: messageText,
          context: context,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        console.log("[v0] Received response data:", {
          hasSlideNumber: data.slideNumber !== null && data.slideNumber !== undefined,
          slideNumber: data.slideNumber,
          hasAudio: !!data.audioUrl,
          responseLength: data.response?.length,
        })

        setMessages((prev) => [...prev, { role: "bot", content: data.response }])

        if (data.slideNumber !== null && data.slideNumber !== undefined) {
          const currentSlides = storage.getSlides(id)
          console.log("[v0] Processing slide number:", data.slideNumber, "Total slides:", currentSlides.length)

          if (data.slideNumber === 0) {
            // Question outside deck scope - show random slide background without text
            const randomIndex = Math.floor(Math.random() * currentSlides.length)
            console.log("[v0] Question outside scope, navigating to random slide:", randomIndex + 1)
            setCurrentSlideIndex(randomIndex)
          } else if (data.slideNumber > 0 && data.slideNumber <= currentSlides.length) {
            // Navigate to the relevant slide (convert from 1-based to 0-based index)
            const targetIndex = data.slideNumber - 1
            console.log("[v0] Navigating to relevant slide:", data.slideNumber, "index:", targetIndex)
            setCurrentSlideIndex(targetIndex)
          } else {
            console.log("[v0] Slide number out of range:", data.slideNumber, "total slides:", currentSlides.length)
          }
        } else {
          console.log("[v0] No slide number in response")
        }

        if (data.audioUrl) {
          playElevenLabsAudio(data.audioUrl)
        } else {
          playTextToSpeech(data.response)
        }
      }
    } catch (error) {
      console.error("Error sending message:", error)
      setMessages((prev) => [...prev, { role: "bot", content: "Sorry, I encountered an error." }])
    }
  }

  function playElevenLabsAudio(audioUrl: string) {
    if (!audioRef.current) return

    audioRef.current.pause()
    audioRef.current.src = audioUrl
    audioRef.current.play().catch((error) => {
      console.error("[v0] Audio playback failed:", error)
      setIsSpeaking(false)
    })
  }

  function playTextToSpeech(text: string) {
    if (typeof window === "undefined" || !window.speechSynthesis) return

    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 1.0
    utterance.pitch = 1.0

    utterance.onstart = () => setIsSpeaking(true)
    utterance.onend = () => setIsSpeaking(false)
    utterance.onerror = () => setIsSpeaking(false)

    window.speechSynthesis.speak(utterance)
  }

  const toggleListening = () => {
    if (!isListening && recognitionRef.current) {
      try {
        setIsListening(true)
        recognitionRef.current.start()
      } catch (error) {
        console.error("[v0] Speech recognition error:", error)
        setIsListening(false)
      }
    } else if (isListening && recognitionRef.current) {
      recognitionRef.current.stop()
      setIsListening(false)
      if (speechTimeoutRef.current) {
        clearTimeout(speechTimeoutRef.current)
      }
    }
  }

  function stopSpeaking() {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
    }
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel()
    }
    setIsSpeaking(false)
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
    <div className="fixed inset-0 bg-background text-foreground pt-20">
      <div className="h-full flex">
        <div className="flex-1 flex flex-col p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-2xl font-bold">{presentation?.title}</h2>
              {materials.length > 0 && (
                <p className="text-xs text-muted-foreground mt-1">{materials.length} reference materials loaded</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                Slide {currentSlideIndex + 1} of {slides.length}
              </span>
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

          <Card
            key={animationKey}
            className="flex-1 bg-card border-border p-12 flex flex-col justify-center overflow-auto relative"
          >
            {currentSlide?.image ? (
              <div className="flex flex-col items-center justify-center h-full w-full">
                <img
                  src={currentSlide.image || "/placeholder.svg"}
                  alt={currentSlide.title}
                  className="max-w-full max-h-full object-contain animate-fade-in"
                  onError={(e) => {
                    console.error("[v0] Image failed to load:", currentSlide.image)
                    e.currentTarget.style.display = "none"
                  }}
                  onLoad={() => console.log("[v0] Image loaded successfully:", currentSlide.image)}
                />
                {currentSlide.title && (
                  <h2 className="text-2xl font-semibold mt-6 text-center animate-slide-up-delay">
                    {currentSlide.title}
                  </h2>
                )}
              </div>
            ) : currentSlide?.background ? (
              <div className="absolute inset-0 flex flex-col justify-center p-12">
                <div
                  className="absolute inset-0 bg-cover bg-center animate-ken-burns"
                  style={{
                    backgroundImage: `url(${currentSlide.background})`,
                    filter: "brightness(0.4) contrast(0.9)",
                  }}
                  onError={() => console.error("[v0] Background failed to load:", currentSlide.background)}
                />
                <div className="relative z-10 max-w-full">
                  <h1 className="text-5xl font-bold mb-8 text-white text-balance break-words drop-shadow-lg animate-slide-up-title">
                    {currentSlide?.title || "Untitled Slide"}
                  </h1>
                  <div className="text-xl text-white leading-relaxed break-words max-w-full drop-shadow-md">
                    {currentSlide?.content
                      ?.split("\n")
                      .filter((line) => line.trim())
                      .map((line, idx) => (
                        <div
                          key={idx}
                          className="mb-4 animate-slide-up-content"
                          style={{ animationDelay: `${1450 + 150 + idx * 100}ms` }}
                        >
                          {line}
                        </div>
                      )) || "No content"}
                  </div>
                </div>
              </div>
            ) : (
              <div className="max-w-full overflow-auto">
                <h1 className="text-5xl font-bold mb-8 text-balance break-words animate-slide-up-title">
                  {currentSlide?.title || "Untitled Slide"}
                </h1>
                <div className="text-xl text-card-foreground leading-relaxed break-words max-w-full">
                  {currentSlide?.content
                    ?.split("\n")
                    .filter((line) => line.trim())
                    .map((line, idx) => (
                      <div
                        key={idx}
                        className="mb-4 animate-slide-up-content"
                        style={{ animationDelay: `${650 + idx * 100}ms` }}
                      >
                        {line}
                      </div>
                    )) || "No content"}
                </div>
              </div>
            )}
          </Card>

          {currentSlide?.speaker_notes && (
            <Card className="mt-4 bg-card/50 border-border p-4">
              <h4 className="text-sm font-semibold text-muted-foreground mb-2">Speaker Notes</h4>
              <p className="text-sm text-card-foreground whitespace-pre-wrap">{currentSlide.speaker_notes}</p>
            </Card>
          )}
        </div>

        <div
          className={`w-96 border-l border-border flex flex-col bg-card transition-all duration-300 ${
            isListening
              ? "shadow-[0_0_30px_rgba(59,130,246,0.5)] border-l-blue-500/50"
              : isSpeaking
                ? "shadow-[0_0_30px_rgba(251,146,60,0.5)] border-l-orange-500/50"
                : ""
          }`}
        >
          <div className="p-4 border-b border-border">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 bg-gradient-to-br from-orange-400 to-orange-600 rounded-full flex items-center justify-center text-xl transition-all duration-300 ${
                  isListening || isSpeaking
                    ? "shadow-lg shadow-orange-500/60 scale-110 animate-pulse"
                    : "shadow-lg shadow-orange-500/20"
                }`}
              >
                🔥
              </div>
              <div>
                <h3 className="font-semibold">Fireside</h3>
                <p className="text-xs text-muted-foreground">
                  {isSpeaking ? "Speaking..." : isListening ? "Listening..." : "Let's have a fireside chat"}
                </p>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <p className="text-sm">Ask me about your slides, request tips, or practice your presentation!</p>
                {materials.length > 0 && (
                  <p className="text-xs text-muted-foreground/60 mt-2">
                    I have access to your {materials.length} reference material{materials.length > 1 ? "s" : ""}.
                  </p>
                )}
              </div>
            )}
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-secondary-foreground border border-border"
                  }`}
                >
                  <p className="text-sm leading-relaxed">{msg.content}</p>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-4 border-t border-border space-y-3">
            {isSpeaking && (
              <Button
                onClick={stopSpeaking}
                className="w-full bg-destructive hover:bg-destructive/90 text-destructive-foreground flex items-center justify-center gap-2"
              >
                <X className="w-4 h-4" />
                Stop Speaking
              </Button>
            )}
            <div className="flex gap-2">
              <Input
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                placeholder="Ask about this slide..."
                className="bg-input border-border"
              />
              <Button
                size="lg"
                onClick={toggleListening}
                className={`transition-all duration-300 h-16 w-16 rounded-full ${
                  isListening
                    ? "bg-orange-600 hover:bg-orange-700 shadow-xl shadow-orange-500/50 scale-110"
                    : "bg-orange-500 hover:bg-orange-600 shadow-lg shadow-orange-500/30"
                }`}
              >
                <Mic className={`w-8 h-8 ${isListening ? "animate-pulse" : ""}`} />
              </Button>
              <Button onClick={() => handleSendMessage()} className="bg-primary hover:bg-primary/90">
                <Send className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
