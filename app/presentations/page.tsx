"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Plus, Calendar, Upload, Trash2 } from "lucide-react"
import Link from "next/link"

interface PresentationType {
  id: string
  title: string
  description: string
  created_at: string
  slide_count?: number
}

export default function PresentationsPage() {
  const [presentations, setPresentations] = useState<PresentationType[]>([])
  const [isCreating, setIsCreating] = useState(false)
  const [newPresentation, setNewPresentation] = useState({ title: "", description: "" })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadPresentations()
  }, [])

  async function loadPresentations() {
    try {
      console.log("[v0] Client: Loading presentations")
      const response = await fetch("/api/presentations")

      if (response.ok) {
        const data = await response.json()
        console.log("[v0] Client: Received data:", data)

        if (Array.isArray(data)) {
          setPresentations(data)
          console.log("[v0] Client: Set", data.length, "presentations")
        } else {
          console.error("[v0] Client: Data is not an array:", typeof data, data)
          setPresentations([])
        }
      } else {
        console.error("[v0] Client: Response not OK:", response.status)
        setPresentations([])
      }
    } catch (error) {
      console.error("[v0] Client: Failed to load presentations:", error)
      setPresentations([])
    } finally {
      setLoading(false)
    }
  }

  async function createPresentation() {
    if (!newPresentation.title.trim()) return

    try {
      const response = await fetch("/api/presentations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newPresentation),
      })

      if (response.ok) {
        const presentation = await response.json()
        setPresentations([presentation, ...presentations])
        setNewPresentation({ title: "", description: "" })
        setIsCreating(false)
      }
    } catch (error) {
      console.error("Failed to create presentation:", error)
    }
  }

  async function deletePresentation(id: string, e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()

    if (!confirm("Are you sure you want to delete this presentation? This cannot be undone.")) {
      return
    }

    try {
      setPresentations((prev) => prev.filter((p) => p.id !== id))

      const response = await fetch(`/api/presentations/${id}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        console.error("Failed to delete presentation")
        await loadPresentations()
      }
    } catch (error) {
      console.error("Failed to delete presentation:", error)
      await loadPresentations()
    }
  }

  async function clearAllPresentations() {
    if (!confirm("Are you sure you want to delete ALL presentations? This cannot be undone.")) {
      return
    }

    try {
      localStorage.clear()
      setPresentations([])
      alert("All presentations have been cleared!")
    } catch (error) {
      console.error("Failed to clear presentations:", error)
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="flex items-center justify-between mb-12">
          <div>
            <h1 className="text-4xl font-bold mb-2">My Presentations</h1>
            <p className="text-muted-foreground">Create and manage your presentations with AI assistance</p>
          </div>
          <div className="flex gap-3">
            {presentations.length > 0 && (
              <Button onClick={clearAllPresentations} variant="destructive" className="border-border">
                <Trash2 className="w-5 h-5 mr-2" />
                Clear All
              </Button>
            )}
            <Link href="/presentations/import">
              <Button className="bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600">
                <Upload className="w-5 h-5 mr-2" />
                Import PDF
              </Button>
            </Link>
            <Button
              onClick={() => setIsCreating(true)}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="w-5 h-5 mr-2" />
              New Presentation
            </Button>
          </div>
        </div>

        {isCreating && (
          <Card className="bg-card border-border p-6 mb-8">
            <h3 className="text-xl font-semibold mb-4">Create New Presentation</h3>
            <div className="space-y-4">
              <Input
                placeholder="Presentation title"
                value={newPresentation.title}
                onChange={(e) => setNewPresentation({ ...newPresentation, title: e.target.value })}
                className="bg-input border-border"
              />
              <Textarea
                placeholder="Description (optional)"
                value={newPresentation.description}
                onChange={(e) => setNewPresentation({ ...newPresentation, description: e.target.value })}
                className="bg-input border-border"
              />
              <div className="flex gap-3">
                <Button onClick={createPresentation} className="bg-primary hover:bg-primary/90">
                  Create
                </Button>
                <Button onClick={() => setIsCreating(false)} variant="outline">
                  Cancel
                </Button>
              </div>
            </div>
          </Card>
        )}

        {loading ? (
          <div className="text-center py-12 text-muted-foreground">Loading presentations...</div>
        ) : presentations.length === 0 ? (
          <Card className="bg-card/50 border-border p-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 text-muted">{/* Presentation icon from Lucide React */}</div>
            <h3 className="text-xl font-semibold mb-2">No presentations yet</h3>
            <p className="text-muted-foreground mb-6">Create your first presentation or import a PDF to get started</p>
            <div className="flex gap-3 justify-center">
              <Link href="/presentations/import">
                <Button className="bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600">
                  <Upload className="w-5 h-5 mr-2" />
                  Import PDF
                </Button>
              </Link>
              <Button
                onClick={() => setIsCreating(true)}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <Plus className="w-5 h-5 mr-2" />
                Create Presentation
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {presentations.map((presentation) => (
              <div key={presentation.id} className="relative group">
                <Button
                  onClick={(e) => deletePresentation(presentation.id, e)}
                  variant="destructive"
                  size="icon"
                  className="absolute top-4 right-4 z-10 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>

                <Link href={`/presentations/${presentation.id}`}>
                  <Card className="bg-card border-border p-6 hover:border-primary transition-colors cursor-pointer h-full">
                    <div className="flex items-start gap-4">
                      <div className="bg-gradient-to-br from-blue-500 to-cyan-500 p-3 rounded-lg">
                        {/* Presentation icon from Lucide React */}
                      </div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold mb-2 line-clamp-1">{presentation.title}</h3>
                        {presentation.description && (
                          <p className="text-muted-foreground text-sm mb-3 line-clamp-2">{presentation.description}</p>
                        )}
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(presentation.created_at).toLocaleDateString()}
                          </div>
                          {presentation.slide_count !== undefined && <div>{presentation.slide_count} slides</div>}
                        </div>
                      </div>
                    </div>
                  </Card>
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
