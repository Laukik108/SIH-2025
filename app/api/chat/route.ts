import { type NextRequest, NextResponse } from "next/server"
import { answerHealthQuestion } from "@/lib/ai"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const messages = body?.messages as { role: "user" | "assistant"; content: string }[]
    if (!Array.isArray(messages)) return NextResponse.json({ error: "Invalid messages" }, { status: 400 })

    const text = await answerHealthQuestion(messages)
    return NextResponse.json({ text })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Server error" }, { status: 500 })
  }
}
