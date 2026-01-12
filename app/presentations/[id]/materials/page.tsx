"use client"

import type React from "react"

import { useState, useEffect, use } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Upload, FileText, Trash2, ChevronLeft } from "lucide-react"
import Link from "next/link"

interface Material {
  id: string
  filename: string
  content: string
  file_type: string
  created_at: string
}

interface Presentation {
  id: string
  title: string
}

export default function MaterialsPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const [presentation, setPresentation] = useState<Presentation | null>(null)
  const [materials, setMaterials] = useState<Material[]>([])
  const [uploading, setUploading] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [resolvedParams.id])

  async function loadData() {
    try {
      const [presResponse, materialsResponse] = await Promise.all([
        fetch(`/api/presentations/${resolvedParams.id}`),
        fetch(`/api/presentations/${resolvedParams.id}/materials`),
      ])

      if (presResponse.ok) {
        const presData = await presResponse.json()
        setPresentation(presData)
      }

      if (materialsResponse.ok) {
        const materialsData = await materialsResponse.json()
        setMaterials(materialsData)
      }
    } catch (error) {
      console.error("Failed to load data:", error)
    } finally {
      setLoading(false)
    }
  }

  async function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const files = event.target.files
    if (!files || files.length === 0) return

    setUploading(true)

    try {
      for (const file of Array.from(files)) {
        const formData = new FormData()
        formData.append("file", file)
        formData.append("filename", file.name)
        formData.append("file_type", file.type || "application/octet-stream")

        const response = await fetch(`/api/presentations/${resolvedParams.id}/materials`, {
          method: "POST",
          body: formData,
        })

        if (response.ok) {
          const newMaterial = await response.json()
          setMaterials((prev) => [...prev, newMaterial])
        }
      }
    } catch (error) {
      console.error("Failed to upload file:", error)
    } finally {
      setUploading(false)
      event.target.value = ""
    }
  }

  async function deleteMaterial(materialId: string) {
    try {
      const response = await fetch(`/api/presentations/${resolvedParams.id}/materials/${materialId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        setMaterials(materials.filter((m) => m.id !== materialId))
      }
    } catch (error) {
      console.error("Failed to delete material:", error)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="text-muted-foreground">Loading materials...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-5xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Link href={`/presentations/${resolvedParams.id}`}>
              <Button variant="outline">
                <ChevronLeft className="w-4 h-4 mr-2" />
                Back to Editor
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold">Reference Materials</h1>
              <p className="text-muted-foreground text-sm">{presentation?.title}</p>
            </div>
          </div>
          <div>
            <input
              type="file"
              id="file-upload"
              className="hidden"
              multiple
              accept=".txt,.md,.doc,.docx,.pdf,.ppt,.pptx"
              onChange={handleFileUpload}
              disabled={uploading}
            />
            <label htmlFor="file-upload">
              <Button asChild className="bg-primary hover:bg-primary/90" disabled={uploading}>
                <span className="cursor-pointer">
                  <Upload className="w-4 h-4 mr-2" />
                  {uploading ? "Uploading..." : "Upload Files"}
                </span>
              </Button>
            </label>
          </div>
        </div>

        <div className="mb-6 p-4 bg-card/50 border border-border rounded-lg">
          <p className="text-sm text-muted-foreground">
            Upload reference materials like PowerPoint presentations, research notes, data sheets, or background
            information. The AI assistant will use these materials to provide more informed responses during your
            presentation practice.
          </p>
        </div>

        {materials.length === 0 ? (
          <Card className="bg-card/50 border-border p-12 text-center">
            <Upload className="w-12 h-12 mx-auto mb-4 text-muted" />
            <h3 className="text-xl font-semibold mb-2">No materials uploaded yet</h3>
            <p className="text-muted-foreground mb-6">
              Upload text files, documents, or notes to enhance your AI assistant
            </p>
            <label htmlFor="file-upload">
              <Button asChild className="bg-primary hover:bg-primary/90">
                <span className="cursor-pointer">
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Your First File
                </span>
              </Button>
            </label>
          </Card>
        ) : (
          <div className="space-y-4">
            {materials.map((material) => (
              <Card key={material.id} className="bg-card border-border p-4">
                <div className="flex items-start gap-4">
                  <div className="bg-primary/10 p-3 rounded-lg">
                    <FileText className="w-6 h-6 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold mb-1">{material.filename}</h3>
                    <p className="text-sm text-muted-foreground mb-2">
                      {material.content.length} characters • Uploaded{" "}
                      {new Date(material.created_at).toLocaleDateString()}
                    </p>
                    <p className="text-sm text-card-foreground line-clamp-2">{material.content.substring(0, 200)}...</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteMaterial(material.id)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
