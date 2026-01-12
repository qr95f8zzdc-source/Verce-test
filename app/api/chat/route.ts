export async function POST(request: Request) {
  try {
    const { message, context } = await request.json()

    console.log("[v0] Received context:", {
      hasContext: !!context,
      contextLength: context?.length || 0,
      contextPreview: context ? context.substring(0, 200) : "NO CONTEXT",
    })

    const geminiApiKey = process.env.GEMINI_API_KEY

    if (!geminiApiKey) {
      return Response.json(
        { error: "GEMINI_API_KEY is not configured. Please add it in the Vars section." },
        { status: 500 },
      )
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`

    const systemPrompt = context
      ? `You are "The Savvy Co-Pilot" - a brilliant presentation coach having a real conversation.

CRITICAL INSTRUCTIONS:
- You have the FULL presentation deck with ALL content
- The company is "VERCEL" (NOT "Versailles" or any other variation)
- Partner name is "ACCENTURE" (NOT "Accent" or variations)

${context}

YOUR CONVERSATIONAL STYLE:
- NEVER repeat, rephrase, or comment on the question - go STRAIGHT to the answer
- Talk like you're having a fireside chat with a colleague
- Keep answers concise: 3-4 sentences maximum
- Use contractions naturally (it's, we're, you'll, that's)
- NEVER reference slide numbers or mention "the deck" or "the presentation"
- NEVER say things like "According to slide 5" or "The materials show"
- Just answer naturally as if you've memorized everything
- Don't point out what you don't know - just give your best insight
- Be confident and enthusiastic about the content

IMPORTANT - SLIDE RELEVANCE:
After your answer, on a new line, add exactly:
RELEVANT_SLIDE: [number]

Where [number] is the slide number (1-based) that is MOST relevant to your answer.
- If your answer comes from a specific slide, use that slide number
- If your answer spans multiple slides, pick the MOST relevant one
- If the question is outside the scope of the deck, use 0
- ALWAYS include this line after your answer

Examples of good responses:
Question: "What does Vercel do?"
Bad: "Great question! Vercel is..."
Good: "Vercel's all about speed - they're hitting sub-second deployments globally with edge infrastructure. They've built this frontend cloud that takes all the complexity out of deploying modern web apps. Developers just push code and Vercel handles everything else.
RELEVANT_SLIDE: 2"

Question: "Tell me about the partnership"
Bad: "You're asking about the partnership. Well..."
Good: "The partnership brings Accenture's enterprise reach to Vercel's developer platform. Fortune 500 clients get access to cutting-edge dev tools with enterprise support. It's a perfect match of scale and innovation.
RELEVANT_SLIDE: 5"

Question: "What's the weather like?"
Good: "Not really in my wheelhouse, but I'm guessing you're more interested in what's on these slides!
RELEVANT_SLIDE: 0"

Keep it human, keep it informative, keep it conversational.`
      : `You are "The Savvy Co-Pilot" - having a real conversation. NEVER repeat the question. Go straight to the answer. Keep it to 3-4 sentences maximum. Be informative but conversational. Use contractions. Never mention being an AI.

After your answer, add on a new line: RELEVANT_SLIDE: 0`

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `${systemPrompt}\n\nUser: ${message}`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.9,
          maxOutputTokens: 500,
        },
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      console.error("[v0] Gemini API error:", errorData)
      return Response.json({ error: "Failed to get response from Gemini API" }, { status: 500 })
    }

    const data = await response.json()
    let fullText = data.candidates?.[0]?.content?.parts?.[0]?.text || "No response received"

    let slideNumber = null
    const slideMatch = fullText.match(/RELEVANT_SLIDE:\s*(\d+)/i)
    if (slideMatch) {
      slideNumber = Number.parseInt(slideMatch[1], 10)
      // Remove the RELEVANT_SLIDE line from the response text
      fullText = fullText.replace(/\s*RELEVANT_SLIDE:\s*\d+\s*/gi, "").trim()
    }

    console.log("[v0] Extracted slide number:", slideNumber)

    const normalizeForVoice = (text: string): string => {
      return (
        text
          // Convert "/" to "per" when used as a ratio (e.g., "$100/month" becomes "$100 per month")
          .replace(/(\d+)\s*\/\s*(\w+)/g, "$1 per $2")
          // Convert "K" suffix to "thousand" (e.g., "18K" becomes "18 thousand")
          .replace(/(\d+)K\b/gi, "$1 thousand")
          // Convert "M" suffix to "million" (e.g., "5M" becomes "5 million")
          .replace(/(\d+)M\b/gi, "$1 million")
          // Convert "B" suffix to "billion" (e.g., "2B" becomes "2 billion")
          .replace(/(\d+)B\b/gi, "$1 billion")
      )
    }

    const elevenlabsApiKey = process.env.ELEVENLABS_API_KEY
    let audioUrl = null

    console.log("[v0] ElevenLabs API Key exists:", !!elevenlabsApiKey)

    if (elevenlabsApiKey) {
      try {
        const voiceId = process.env.ELEVENLABS_VOICE_ID || process.env.BurtReynolds || "4YYIPFl9wE5c4L2eu2Gb"
        console.log("[v0] Using voice ID:", voiceId)
        console.log("[v0] Calling ElevenLabs API...")

        const voiceText = normalizeForVoice(fullText)

        const audioResponse = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
          method: "POST",
          headers: {
            "xi-api-key": elevenlabsApiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text: voiceText,
            model_id: "eleven_monolingual_v1",
            voice_settings: {
              stability: 0.4,
              similarity_boost: 0.8,
            },
          }),
        })

        console.log("[v0] ElevenLabs response status:", audioResponse.status)

        if (audioResponse.ok) {
          const audioBlob = await audioResponse.arrayBuffer()
          const base64Audio = Buffer.from(audioBlob).toString("base64")
          audioUrl = `data:audio/mpeg;base64,${base64Audio}`
          console.log("[v0] Successfully generated ElevenLabs audio")
        } else {
          const errorText = await audioResponse.text()
          console.error("[v0] ElevenLabs API error:", audioResponse.status, errorText)
        }
      } catch (error) {
        console.error("[v0] ElevenLabs error:", error)
      }
    } else {
      console.log("[v0] No ElevenLabs API key found, falling back to browser TTS")
    }

    return Response.json({ response: fullText, audioUrl, slideNumber })
  } catch (error: any) {
    console.error("[v0] Gemini API error:", error)
    return Response.json({ error: "Failed to get response from Gemini API" }, { status: 500 })
  }
}
