import { neon } from "@neondatabase/serverless"
import crypto from "crypto"

export interface Presentation {
  id: string
  title: string
  created_at: string
  updated_at: string
}

export interface Slide {
  id: string
  presentation_id: string
  slide_number: number
  title: string
  content: string
  speaker_notes: string
  image?: string
  background?: string
}

export interface Material {
  id: string
  presentation_id: string
  title: string
  content: string
  file_type: string
  created_at: string
}

const sql = typeof process !== "undefined" && process.env?.DATABASE_URL ? neon(process.env.DATABASE_URL) : null

function generateId() {
  // Use native crypto.randomUUID if available (works in modern browsers and Node.js)
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  // Fallback for older environments
  return Date.now().toString(36) + Math.random().toString(36).substr(2)
}

export const storage = {
  // Presentations
  async getPresentations(): Promise<Presentation[]> {
    if (sql) {
      const results = await sql`SELECT * FROM presentations ORDER BY created_at DESC`
      return results as Presentation[]
    }
    // Fallback to localStorage for client-side
    if (typeof window === "undefined") return []
    const data = localStorage.getItem("presentations")
    return data ? JSON.parse(data) : []
  },

  async getPresentation(id: string): Promise<Presentation | null> {
    if (sql) {
      const results = await sql`SELECT * FROM presentations WHERE id = ${id}`
      return (results[0] as Presentation) || null
    }
    const presentations = await this.getPresentations()
    return presentations.find((p) => p.id === id) || null
  },

  async createPresentation(title: string): Promise<Presentation> {
    const id = generateId()
    const now = new Date().toISOString()

    if (sql) {
      const results = await sql`
        INSERT INTO presentations (id, title, created_at, updated_at)
        VALUES (${id}, ${title}, ${now}, ${now})
        RETURNING *
      `
      return results[0] as Presentation
    }

    // Fallback to localStorage
    const presentations = await this.getPresentations()
    const newPresentation: Presentation = {
      id,
      title,
      created_at: now,
      updated_at: now,
    }
    presentations.push(newPresentation)
    localStorage.setItem("presentations", JSON.stringify(presentations))
    return newPresentation
  },

  async updatePresentation(id: string, title: string): Promise<void> {
    if (sql) {
      await sql`
        UPDATE presentations 
        SET title = ${title}, updated_at = ${new Date().toISOString()}
        WHERE id = ${id}
      `
      return
    }

    const presentations = await this.getPresentations()
    const index = presentations.findIndex((p) => p.id === id)
    if (index !== -1) {
      presentations[index].title = title
      presentations[index].updated_at = new Date().toISOString()
      localStorage.setItem("presentations", JSON.stringify(presentations))
    }
  },

  async deletePresentation(id: string): Promise<void> {
    if (sql) {
      await sql`DELETE FROM presentation_materials WHERE presentation_id = ${id}`
      await sql`DELETE FROM slides WHERE presentation_id = ${id}`
      await sql`DELETE FROM presentations WHERE id = ${id}`
      return
    }

    const presentations = await this.getPresentations()
    const filtered = presentations.filter((p) => p.id !== id)
    localStorage.setItem("presentations", JSON.stringify(filtered))
    this.getSlides(id).then((slides) => slides.forEach((slide) => this.deleteSlide(slide.id, id)))
    this.getMaterials(id).then((materials) => materials.forEach((material) => this.deleteMaterial(material.id, id)))
  },

  // Slides
  async getSlides(presentationId: string): Promise<Slide[]> {
    if (sql) {
      const results = await sql`
        SELECT * FROM slides 
        WHERE presentation_id = ${presentationId}
        ORDER BY slide_number
      `
      return results.map((row) => {
        const parsedMetadata = row.metadata ? JSON.parse(row.metadata) : {}
        return {
          ...row,
          speaker_notes: row.notes || "",
          background: parsedMetadata.background,
          image: parsedMetadata.image,
        }
      }) as Slide[]
    }

    if (typeof window === "undefined") return []
    const data = localStorage.getItem(`slides_${presentationId}`)
    return data ? JSON.parse(data) : []
  },

  async getSlide(id: string, presentationId: string): Promise<Slide | null> {
    if (sql) {
      const results = await sql`SELECT * FROM slides WHERE id = ${id}`
      const row = results[0]
      if (!row) return null
      return {
        ...row,
        speaker_notes: row.notes || "",
      } as Slide
    }

    const slides = await this.getSlides(presentationId)
    return slides.find((s) => s.id === id) || null
  },

  async createSlide(presentationId: string, slide: Omit<Slide, "id">): Promise<Slide> {
    const id = generateId()

    if (sql) {
      const metadata = {
        ...(slide.background && { background: slide.background }),
        ...(slide.image && { image: slide.image }),
      }

      const results = await sql`
        INSERT INTO slides (
          id, presentation_id, slide_number, title, content, notes, 
          metadata, created_at, updated_at
        )
        VALUES (
          ${id}, ${presentationId}, ${slide.slide_number}, ${slide.title}, 
          ${slide.content}, ${slide.speaker_notes}, 
          ${JSON.stringify(metadata)}, 
          ${new Date().toISOString()}, ${new Date().toISOString()}
        )
        RETURNING *
      `
      const row = results[0]
      const parsedMetadata = row.metadata ? JSON.parse(row.metadata) : {}
      return {
        ...row,
        speaker_notes: row.notes || "",
        background: parsedMetadata.background || slide.background,
        image: parsedMetadata.image || slide.image,
      } as Slide
    }

    // Fallback to localStorage
    const slides = await this.getSlides(presentationId)
    const newSlide: Slide = { ...slide, id }
    slides.push(newSlide)
    localStorage.setItem(`slides_${presentationId}`, JSON.stringify(slides))
    return newSlide
  },

  async updateSlide(id: string, presentationId: string, updates: Partial<Slide>): Promise<void> {
    if (sql) {
      const setParts: string[] = []
      const values: any[] = []

      if (updates.title !== undefined) {
        setParts.push(`title = $${values.length + 1}`)
        values.push(updates.title)
      }
      if (updates.content !== undefined) {
        setParts.push(`content = $${values.length + 1}`)
        values.push(updates.content)
      }
      if (updates.speaker_notes !== undefined) {
        setParts.push(`notes = $${values.length + 1}`)
        values.push(updates.speaker_notes)
      }
      if (updates.slide_number !== undefined) {
        setParts.push(`slide_number = $${values.length + 1}`)
        values.push(updates.slide_number)
      }

      setParts.push(`updated_at = $${values.length + 1}`)
      values.push(new Date().toISOString())
      values.push(id)

      await sql(`UPDATE slides SET ${setParts.join(", ")} WHERE id = $${values.length}`, values)
      return
    }

    const slides = await this.getSlides(presentationId)
    const index = slides.findIndex((s) => s.id === id)
    if (index !== -1) {
      slides[index] = { ...slides[index], ...updates }
      localStorage.setItem(`slides_${presentationId}`, JSON.stringify(slides))
    }
  },

  async deleteSlide(id: string, presentationId?: string): Promise<void> {
    if (sql) {
      await sql`DELETE FROM slides WHERE id = ${id}`
      return
    }

    if (!presentationId) return
    const slides = await this.getSlides(presentationId)
    const filtered = slides.filter((s) => s.id !== id)
    localStorage.setItem(`slides_${presentationId}`, JSON.stringify(filtered))
  },

  // Materials
  async getMaterials(presentationId: string): Promise<Material[]> {
    if (sql) {
      const results = await sql`
        SELECT 
          id, presentation_id, filename as title, 
          content, file_type, created_at
        FROM presentation_materials 
        WHERE presentation_id = ${presentationId}
        ORDER BY created_at DESC
      `
      return results as Material[]
    }

    if (typeof window === "undefined") return []
    const data = localStorage.getItem(`materials_${presentationId}`)
    return data ? JSON.parse(data) : []
  },

  async createMaterial(presentationId: string, material: Omit<Material, "id" | "created_at">): Promise<Material> {
    const id = generateId()
    const now = new Date().toISOString()

    if (sql) {
      const results = await sql`
        INSERT INTO presentation_materials (
          id, presentation_id, filename, content, file_type, created_at
        )
        VALUES (
          ${id}, ${presentationId}, ${material.title}, 
          ${material.content}, ${material.file_type}, ${now}
        )
        RETURNING id, presentation_id, filename as title, content, file_type, created_at
      `
      return results[0] as Material
    }

    const materials = await this.getMaterials(presentationId)
    const newMaterial: Material = {
      ...material,
      id,
      created_at: now,
    }
    materials.push(newMaterial)
    localStorage.setItem(`materials_${presentationId}`, JSON.stringify(materials))
    return newMaterial
  },

  async deleteMaterial(id: string, presentationId?: string): Promise<void> {
    if (sql) {
      await sql`DELETE FROM presentation_materials WHERE id = ${id}`
      return
    }

    if (!presentationId) return
    const materials = await this.getMaterials(presentationId)
    const filtered = materials.filter((m) => m.id !== id)
    localStorage.setItem(`materials_${presentationId}`, JSON.stringify(filtered))
  },
}
