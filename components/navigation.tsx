"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Presentation, MessageSquare, Upload } from "lucide-react"

export function Navigation() {
  const pathname = usePathname()

  return (
    <nav className="fixed top-0 left-0 right-0 bg-card/80 backdrop-blur-lg border-b border-border z-50">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center gap-8">
        <Link href="/" className="flex items-center gap-2 text-xl font-bold">
          <div className="w-8 h-8 bg-gradient-to-br from-orange-400 to-orange-600 rounded-lg flex items-center justify-center">
            🔥
          </div>
          Fireside
        </Link>
        <div className="flex gap-4">
          <Link
            href="/presentations"
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              pathname === "/presentations"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary"
            }`}
          >
            <Presentation className="w-4 h-4" />
            Presentations
          </Link>
          <Link
            href="/presentations/import"
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              pathname === "/presentations/import"
                ? "bg-gradient-to-r from-orange-500 to-yellow-500 text-white"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary"
            }`}
          >
            <Upload className="w-4 h-4" />
            Import
          </Link>
          <Link
            href="/"
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              pathname === "/"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary"
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            Chat
          </Link>
        </div>
      </div>
    </nav>
  )
}
