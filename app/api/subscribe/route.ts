import { type NextRequest, NextResponse } from "next/server"
import { addSubscriber, removeSubscriber, getSubscribers } from "@/lib/store"

export async function POST(req: NextRequest) {
  const { phone, channel, action } = await req.json()
  if (!phone || !channel) return NextResponse.json({ error: "phone and channel required" }, { status: 400 })
  if (action === "unsubscribe") {
    await removeSubscriber(channel === "whatsapp" ? "waSubscribers" : "smsSubscribers", phone)
  } else {
    await addSubscriber(channel === "whatsapp" ? "waSubscribers" : "smsSubscribers", phone)
  }
  return NextResponse.json({ ok: true })
}

export async function GET() {
  const sms = await getSubscribers("smsSubscribers")
  const wa = await getSubscribers("waSubscribers")
  return NextResponse.json({ sms, whatsapp: wa })
}
