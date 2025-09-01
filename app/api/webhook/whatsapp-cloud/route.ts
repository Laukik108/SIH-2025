import { type NextRequest, NextResponse } from "next/server"
import { answerHealthQuestion } from "@/lib/ai"
import { addSubscriber, removeSubscriber } from "@/lib/store"
import { sendWhatsAppCloud } from "@/lib/messaging"

const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN

export async function GET(req: NextRequest) {
  // Verification challenge
  const { searchParams } = new URL(req.url)
  const mode = searchParams.get("hub.mode")
  const token = searchParams.get("hub.verify_token")
  const challenge = searchParams.get("hub.challenge")
  if (mode === "subscribe" && token === VERIFY_TOKEN && challenge) {
    return new Response(challenge, { status: 200 })
  }
  return new Response("Forbidden", { status: 403 })
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const changes = body?.entry?.[0]?.changes?.[0]
    const messages = changes?.value?.messages
    if (!messages || !Array.isArray(messages) || messages.length === 0) return NextResponse.json({ ok: true })

    for (const m of messages) {
      if (m.type !== "text") continue
      const text: string = m.text?.body || ""
      const from: string = m.from // phone number in international format
      const lower = text.trim().toLowerCase()

      if (lower === "join") {
        await addSubscriber("waSubscribers", from)
        await sendWhatsAppCloud(from, "Subscribed to outbreak alerts. Reply STOP to unsubscribe.")
        continue
      }
      if (lower === "stop") {
        await removeSubscriber("waSubscribers", from)
        await sendWhatsAppCloud(from, "You have been unsubscribed. You will no longer receive alerts.")
        continue
      }

      const answer = await answerHealthQuestion([{ role: "user", content: text }])
      await sendWhatsAppCloud(
        from,
        `${answer}\n\nThis is educational information. For emergencies, contact local health services.`,
      )
    }

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Webhook error" }, { status: 500 })
  }
}
