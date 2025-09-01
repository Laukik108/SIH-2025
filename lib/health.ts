type Outbreak = {
  id: string
  disease: string
  region: string
  severity: "info" | "watch" | "warning" | "emergency"
  updatedAt: string
  advice?: string
}

const BASE = process.env.GOV_HEALTH_API_URL
const KEY = process.env.GOV_HEALTH_API_KEY

async function safeFetch(url: string) {
  const res = await fetch(url, {
    headers: KEY ? { Authorization: `Bearer ${KEY}` } : {},
    cache: "no-store",
  })
  if (!res.ok) throw new Error(`Health API error: ${res.status}`)
  return res.json()
}

export async function getSymptoms(topic: string) {
  if (!BASE) return ""
  try {
    const data = await safeFetch(`${BASE}/symptoms?query=${encodeURIComponent(topic)}`)
    return JSON.stringify(data).slice(0, 4000)
  } catch {
    return ""
  }
}

export async function getVaccinationSchedule(query: string) {
  if (!BASE) return ""
  try {
    const data = await safeFetch(`${BASE}/vaccinations?schedule=${encodeURIComponent(query)}`)
    return JSON.stringify(data).slice(0, 4000)
  } catch {
    return ""
  }
}

export async function getOutbreaks(region?: string): Promise<Outbreak[]> {
  if (!BASE) return []
  try {
    const url = region ? `${BASE}/outbreaks?region=${encodeURIComponent(region)}` : `${BASE}/outbreaks`
    const data = await safeFetch(url)
    return (data?.outbreaks || []) as Outbreak[]
  } catch {
    return []
  }
}

export async function fetchHealthAnswerContext(userText: string) {
  // Heuristics: if user mentions vaccine, symptoms, or outbreaks, fetch respective slices.
  const wantsVax = /vaccine|vaccination|immuni/i.test(userText)
  const wantsSymptoms = /symptom|sign|how (do|to) know|fever|cough|rash|diarrhea/i.test(userText)
  const wantsOutbreaks = /outbreak|cases|disease in|in my area|alert|warning/i.test(userText)

  const parts: string[] = []
  if (wantsVax) parts.push(await getVaccinationSchedule(userText))
  if (wantsSymptoms) parts.push(await getSymptoms(userText))
  if (wantsOutbreaks) {
    const o = await getOutbreaks()
    parts.push(JSON.stringify(o).slice(0, 4000))
  }

  if (parts.filter(Boolean).length === 0) {
    // Minimal fallback hints when API not set or no match
    parts.push(
      "General prevention: wash hands often; safe food and clean water; use mosquito nets where relevant; keep vaccinations up to date; seek care if symptoms worsen or high fever, breathing difficulty, severe dehydration, or chest pain.",
    )
  }

  return parts.filter(Boolean).join("\n---\n")
}
