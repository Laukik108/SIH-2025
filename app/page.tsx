"use client"

import type React from "react"

import { useState } from "react"

export default function HomePage() {
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([
    {
      role: "assistant",
      content:
        "Hello! I can help with preventive healthcare, symptoms education, and vaccination schedules. Ask me in your preferred language.",
    },
  ])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!input.trim() || loading) return
    const newMessages = [...messages, { role: "user" as const, content: input }]
    setMessages(newMessages)
    setInput("")
    setLoading(true)
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages }),
      })
      const data = await res.json()
      setMessages((prev) => [...prev, { role: "assistant", content: data.text }])
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Sorry, I had trouble answering. Please try again." },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="mx-auto max-w-xl p-6">
      <header className="mb-4">
        <h1 className="text-2xl font-semibold text-pretty">Preventive Health Chatbot</h1>
        <p className="text-sm text-muted-foreground">
          Educational purposes only. Not a substitute for professional medical advice or emergency care.
        </p>
      </header>

      <div className="border rounded-md p-4 h-[60vh] overflow-y-auto space-y-3 bg-background">
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "text-right" : "text-left"}>
            <div
              className={
                m.role === "user"
                  ? "inline-block bg-blue-600 text-white px-3 py-2 rounded-lg"
                  : "inline-block bg-gray-100 text-black px-3 py-2 rounded-lg"
              }
            >
              {m.content}
            </div>
          </div>
        ))}
        {loading && <div className="text-gray-500 text-sm">Thinking…</div>}
      </div>

      <form onSubmit={sendMessage} className="mt-4 flex items-center gap-2">
        <input
          className="flex-1 border rounded-md px-3 py-2"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about vaccines, symptoms, or prevention (any language)…"
          aria-label="Message"
        />
        <button disabled={loading} className="bg-blue-600 text-white px-4 py-2 rounded-md">
          Send
        </button>
      </form>

      <section className="mt-6 text-sm text-muted-foreground">
        <p>
          To receive outbreak alerts via SMS/WhatsApp, send the word "JOIN" to your configured number. Send "STOP" to
          unsubscribe.
        </p>
      </section>
    </main>
  )
}
