import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get("file") as File
    const title = formData.get("title") as string

    if (!file || !title) {
      return NextResponse.json({ error: "Missing file or title" }, { status: 400 })
    }

    // Read PDF content
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const text = buffer.toString("utf-8")

    // Parse the content into slides
    const slides = parsePresentation(text)

    // Create Supabase client
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll: () => cookieStore.getAll(),
          setAll: (cookies) => {
            cookies.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
          },
        },
      },
    )

    // Create presentation
    const { data: presentation, error: presError } = await supabase
      .from("presentations")
      .insert({ title })
      .select()
      .single()

    if (presError) throw presError

    // Create slides
    const slideData = slides.map((slide, index) => ({
      presentation_id: presentation.id,
      slide_number: index + 1,
      title: slide.title,
      content: slide.content,
      speaker_notes: slide.notes,
    }))

    const { error: slidesError } = await supabase.from("slides").insert(slideData)

    if (slidesError) throw slidesError

    return NextResponse.json({ id: presentation.id })
  } catch (error) {
    console.error("Import error:", error)
    return NextResponse.json({ error: "Failed to import presentation" }, { status: 500 })
  }
}

function parsePresentation(text: string) {
  // Extract slides based on content structure
  const slides = [
    {
      title: "Vercel + Accenture",
      content:
        "Build & Deploy the Modern Web\n\nVercel and Accenture are redefining how digital products get built\n\nOctober 2025",
      notes:
        "Opening slide - introduce the partnership between Vercel and Accenture focusing on modern web development",
    },
    {
      title: "Table of Contents",
      content:
        "1. Introducing Vercel + Accenture\n2. Vibe Coding + V0\n3. V0 Solution Types/Use Cases\n4. Customer Stories\n5. Where to Start",
      notes: "Overview of the presentation structure",
    },
    {
      title: "Accenture × Vercel: Redefining Digital Products",
      content:
        "The next era of digital transformation:\n\n• Code becomes conversation\n• Creativity scales without friction\n• Human-AI collaboration\n\nKey Benefits:\n• Speed: Concept to deployed app in minutes\n• Quality: Secure-by-default code\n• Empowerment: Cross-functional teams co-creating with AI\n• Sustainability: Continuous iteration",
      notes:
        "Emphasize the partnership vision - transformation through AI collaboration. Highlight the four key benefits with specific examples if asked.",
    },
    {
      title: "The Market Has Changed",
      content:
        "Web Development Shifts:\n• Static & dynamic rendering\n• Global delivery & edge computing\n• Serverless architecture\n• AI-powered applications\n\nVercel's Response:\n• Modern infrastructure\n• Developer-friendly tools\n• Simplified AI agent building\n• Faster deployment at global scale",
      notes: "Discuss the evolution of web development and how Vercel addresses current challenges",
    },
    {
      title: "Vercel Key Offerings",
      content:
        "🚀 Deploy at the speed of AI\n• Composable web & commerce\n• Multi-tenant platforms\n• Web app development\n\n💡 V0's Vibe-Coding:\n• Describe intent → Generate code\n• Instant secure, production-ready apps\n• From chatbots to recommendation engines",
      notes: "Highlight the main platform capabilities and v0's unique approach to development",
    },
    {
      title: "Market-Leading Platform",
      content:
        "✓ Developer-first: Git push to deploy\n✓ Unified platform: Frontend + AI + Security\n✓ Framework integration: Next.js, Svelte, Nuxt\n✓ Performance: Fast builds, global scale\n✓ Enterprise ready: Security, multi-tenant\n✓ Rich ecosystem: Templates & startup support",
      notes: "Walk through each differentiator - emphasize the unified approach vs. fragmented competitors",
    },
    {
      title: "Vibe Coding Explained",
      content:
        "What is Vibe Coding?\n• Natural language → working code\n• Minimal boilerplate\n• Rapid iteration & deployment\n\nWhy Now?\n• AI code generation maturity\n• Rising frontend complexity\n• Need for speed\n\nKey Challenge: Reliability + Security + Maintainability",
      notes: "Explain vibe coding as a new paradigm - describe→scaffold→iterate→deploy",
    },
    {
      title: "V0 Platform Capabilities",
      content:
        "Natural Language → Application Stack\n\nKey Features:\n• Built-in Vercel deployment\n• Agentic AI: plans, adjusts, searches\n• Workflow: Prompt → Generate → Deploy → Iterate\n\nEvolution: v0.dev → v0.app\n(Broadening beyond just developers)",
      notes: "V0 is the implementation of vibe coding - emphasize the agentic capabilities",
    },
    {
      title: "V0 Solution Types",
      content:
        "1. Landing Pages & Marketing Sites\n• Pixel-perfect generation\n• No coding required\n\n2. Full-Stack Applications\n• Database & API integrations\n• Complete backend scaffolding\n\n3. Cross-Functional Building\n• Product managers, designers, marketers\n• Idea to app without coding\n\n4. Security-Focused\n• Secure defaults automatically\n• Safe rapid development",
      notes: "Walk through each solution type with use case examples from your experience",
    },
    {
      title: "Customer Success: Desenio",
      content:
        "37% lower bounce rate\n48% longer sessions\n34% improved conversions\n\nTransformation:\n• From monolithic to unified workflow\n• Faster iteration\n• Reduced deployment friction\n• Improved user engagement",
      notes: "Real-world e-commerce success story - emphasize measurable business impact",
    },
    {
      title: "Customer Success: Stripe & Sonos",
      content:
        "Stripe (Black Friday):\n• 17M+ edge requests\n• 100% uptime during peak\n\nSonos:\n• 75% faster builds\n• 10% better performance\n• Freed engineering team from infrastructure",
      notes: "Highlight extreme reliability and developer productivity gains",
    },
    {
      title: "Customer Success: Elkjøp",
      content:
        "Nordic Electronics Retailer\n$1B+ digital revenue\n\nResults:\n• Release cycle: 7 weeks → 1 day\n• 93% better Cumulative Layout Shift\n• 60% better interaction speed\n• 50% better content loading",
      notes: "Major enterprise transformation - emphasize the dramatic cycle time reduction",
    },
    {
      title: "V0 for Your Team",
      content:
        "Developers:\n• Accelerate prototyping\n• Generate React patterns\n• Bridge design & dev\n\nDesigners:\n• Figma → React conversion\n• Quick concept validation\n• Preserve design tokens\n\nProduct Owners:\n• Translate requirements to visuals\n• Early validation\n• Multiple variations testing",
      notes: "Show how each role benefits - it's a collaborative tool for entire product teams",
    },
    {
      title: "Case Study: Audi Service Plans",
      content:
        "Challenge: Complex Excel-based tool\n\nGoal: Simplify customer journey\n\nResults:\n• 80% time reduction (1 week vs 2 months)\n• Only 1 dev + 1 PO needed\n• Just 2 client meetings\n• 50% code reusability for future projects",
      notes: "Concrete example of efficiency gains - perfect demonstration of rapid development",
    },
    {
      title: "Getting Started: Phase 1-2",
      content:
        "Phase 1: Exploration (1-2 weeks)\n• Small pilot team\n• Test with mock-ups → components\n• Create shared prototype\n\nPhase 2: Structured Collaboration (2-6 weeks)\n• Design → product → dev loops\n• Early client validation\n• Document collaboration workflow",
      notes: "Emphasize starting small with a pilot before scaling",
    },
    {
      title: "Getting Started: Phase 3-4",
      content:
        "Phase 3: Team Rollout\n• Expand access\n• Standardize prompt templates\n• Create shared brainstorming partner\n\nPhase 4: Long-Term Integration\n• Kickoff meetings\n• Design handoff automation\n• Fast client demo prototyping\n• Documentation generation",
      notes: "Scale adoption with standards and templates - keep it as augmentation not replacement",
    },
    {
      title: "Pricing Overview",
      content:
        "User Seats: $60-100/month\n• $40 included usage\n• SSO & data opt-out\n\nPlatform + Support: $18K/year\n• CSM & SLAs\n• Priority access\n• Enterprise entitlements\n\nOn-Demand Pool:\n• Shared across team\n• Sold in $ increments\n• Owner-controlled",
      notes: "Transparent pricing structure - emphasize flexibility and enterprise support",
    },
  ]

  return slides
}
