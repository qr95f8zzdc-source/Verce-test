"use client"

import type React from "react"
import { useRouter } from "next/navigation"
import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Send, Mic, Volume2, ArrowRight } from "lucide-react"

interface Message {
  id: number
  text: string
  sender: "User" | "Bot"
}

export default function ChatbotPage() {
  const router = useRouter()
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, text: "Hello! I'm here to chat. How can I help you today?", sender: "Bot" },
  ])
  const [inputValue, setInputValue] = useState("")
  const [isListening, setIsListening] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isSupported, setIsSupported] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<any>(null)
  const synthRef = useRef<SpeechSynthesis | null>(null)

  useEffect(() => {
    // router.push("/presentations")
  }, [router])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition

    if (!SpeechRecognition || !window.speechSynthesis) {
      setIsSupported(false)
      return
    }

    synthRef.current = window.speechSynthesis

    const recognition = new SpeechRecognition()
    recognition.continuous = false
    recognition.interimResults = false
    recognition.lang = "en-US"

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript
      setInputValue(transcript)
      handleSendWithText(transcript)
    }

    recognition.onend = () => {
      setIsListening(false)
    }

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error:", event.error)
      setIsListening(false)
    }

    recognitionRef.current = recognition

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
      if (synthRef.current) {
        synthRef.current.cancel()
      }
    }
  }, [])

  const speakText = (text: string) => {
    if (!synthRef.current) return

    synthRef.current.cancel()

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 0.9
    utterance.pitch = 1
    utterance.volume = 1

    utterance.onstart = () => {
      setIsSpeaking(true)
    }

    utterance.onend = () => {
      setIsSpeaking(false)
    }

    utterance.onerror = () => {
      setIsSpeaking(false)
    }

    synthRef.current.speak(utterance)
  }

  const toggleListening = () => {
    if (!recognitionRef.current) return

    if (isListening) {
      recognitionRef.current.stop()
      setIsListening(false)
    } else {
      recognitionRef.current.start()
      setIsListening(true)
    }
  }

  const handleSendWithText = async (text: string) => {
    if (text.trim() === "") return

    const userMessage: Message = {
      id: messages.length + 1,
      text: text,
      sender: "User",
    }
    setMessages((prev) => [...prev, userMessage])
    setIsLoading(true)

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: text }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to get response")
      }

      const botMessage: Message = {
        id: messages.length + 2,
        text: data.response,
        sender: "Bot",
      }
      setMessages((prev) => [...prev, botMessage])

      speakText(data.response)
    } catch (error: any) {
      console.error("Chat error:", error)
      const errorMessage: Message = {
        id: messages.length + 2,
        text: error.message || "Sorry, I encountered an error. Please try again.",
        sender: "Bot",
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }

    setInputValue("")
  }

  const handleSend = () => {
    handleSendWithText(inputValue)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="flex h-screen flex-col bg-background">
      {/* Added welcome title and hero image */}
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-background via-background to-muted px-4">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="mb-8 text-balance text-5xl font-bold tracking-tight text-foreground sm:text-6xl">
            Welcome to Fireside Chat
          </h1>
          <div className="mb-12 flex justify-center">
            <img
              src="/images/image-1765366866416793.png"
              alt="Fireside Chat - A glowing flame in a speech bubble"
              className="h-64 w-64 object-contain drop-shadow-2xl sm:h-80 sm:w-80"
            />
          </div>
          <p className="mb-8 text-balance text-lg text-muted-foreground sm:text-xl">
            Experience presentations like never before with voice-driven conversations that bring your decks to life.
          </p>
          <Button
            onClick={() => router.push("/presentations")}
            size="lg"
            className="group gap-2 rounded-xl px-8 py-6 text-lg font-semibold shadow-xl transition-all hover:shadow-2xl"
          >
            Get Started
            <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
          </Button>
        </div>
      </div>

      <header className="border-b border-border bg-card px-6 py-4">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 via-orange-400 to-yellow-400 shadow-lg shadow-orange-500/30">
              <svg className="h-6 w-6 text-white drop-shadow-md" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2c-.5 2-1 3.5-2 5.5-.5-1.5-1-2.5-2-3.5-.5 2.5.5 4.5 1.5 6C8 11 7 12 6 14c0 4 3 8 7 8 3.5 0 6-3 6-7 0-3.5-2-6.5-4-8.5-.5 1.5-1.5 3-2.5 4.5-.5-3-1-6-1-9z" />
                <path
                  d="M12 17c-1.5 0-2.5-1-2.5-2.5 0-1.5 1-2.5 2-3.5.5 1 1 2 1.5 3 .5-1.5 1-3 1.5-4.5.5 1 1.5 2.5 1.5 4.5 0 2-1.5 3.5-3.5 3.5z"
                  opacity="0.7"
                />
              </svg>
            </div>
            <h1 className="text-lg font-semibold text-foreground">Voice Assistant</h1>
          </div>
          {(isListening || isSpeaking || isLoading) && (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 rounded-full bg-secondary px-3 py-1.5">
                {isListening && (
                  <>
                    <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
                    <span className="text-xs font-medium text-muted-foreground">Listening</span>
                  </>
                )}
                {isSpeaking && (
                  <>
                    <Volume2 className="h-3.5 w-3.5 animate-pulse text-primary" />
                    <span className="text-xs font-medium text-muted-foreground">Speaking</span>
                  </>
                )}
                {isLoading && !isSpeaking && (
                  <>
                    <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
                    <span className="text-xs font-medium text-muted-foreground">Thinking</span>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-8">
        <div className="mx-auto max-w-4xl space-y-6">
          {messages.map((message) => (
            <div key={message.id} className={`flex ${message.sender === "User" ? "justify-end" : "justify-start"}`}>
              <div className="flex max-w-[80%] gap-3">
                {message.sender === "Bot" && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 via-orange-400 to-yellow-400 shadow-md shadow-orange-500/20">
                    <svg className="h-4 w-4 text-white drop-shadow" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2c-.5 2-1 3.5-2 5.5-.5-1.5-1-2.5-2-3.5-.5 2.5.5 4.5 1.5 6C8 11 7 12 6 14c0 4 3 8 7 8 3.5 0 6-3 6-7 0-3.5-2-6.5-4-8.5-.5 1.5-1.5 3-2.5 4.5-.5-3-1-6-1-9z" />
                    </svg>
                  </div>
                )}

                <div
                  className={`rounded-2xl px-5 py-3 ${
                    message.sender === "User"
                      ? "bg-primary text-primary-foreground"
                      : "bg-card border border-border text-card-foreground"
                  }`}
                >
                  <p className="text-balance text-sm leading-relaxed">{message.text}</p>
                </div>

                {message.sender === "User" && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
                    <svg className="h-4 w-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                      />
                    </svg>
                  </div>
                )}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      </div>

      <div className="border-t border-border bg-card/50 backdrop-blur-xl px-4 py-6">
        <div className="mx-auto max-w-4xl">
          <div className="flex items-end gap-2">
            {isSupported && (
              <Button
                onClick={toggleListening}
                size="icon"
                variant="outline"
                disabled={isLoading}
                className={`h-11 w-11 shrink-0 rounded-xl border-2 transition-all ${
                  isListening
                    ? "border-red-500 bg-red-500 text-white hover:bg-red-600"
                    : "border-border bg-secondary text-foreground hover:bg-secondary/80"
                }`}
              >
                <Mic className="h-5 w-5" />
                <span className="sr-only">{isListening ? "Stop recording" : "Start recording"}</span>
              </Button>
            )}

            <div className="flex-1 rounded-xl border border-border bg-secondary/50 backdrop-blur-sm focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20 transition-all">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask anything..."
                disabled={isLoading}
                className="w-full rounded-xl bg-transparent px-5 py-3 text-sm text-foreground placeholder-muted-foreground outline-none disabled:opacity-50"
              />
            </div>

            <Button
              onClick={handleSend}
              size="icon"
              disabled={isLoading}
              className="h-11 w-11 shrink-0 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              <Send className="h-5 w-5" />
              <span className="sr-only">Send message</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
