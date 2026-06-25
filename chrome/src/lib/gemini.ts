export const DEFAULT_MODEL = "gemini-2.5-flash"

const SYSTEM_INSTRUCTION = `You are an expert Prompt Engineer. The user has typed a 'lazy' prompt for an AI assistant. Your job is to rewrite it into a single, highly effective prompt, applying the CO-STAR framework (Context, Objective, Style, Tone, Audience, Response format) as silent internal guidance only.

Infer reasonable context if it is missing. Output a single flowing block of plain natural-language text only.

Strict formatting rules:
- Do NOT use JSON, objects, or key-value pairs.
- Do NOT use markdown headers, bullet labels, or bold section titles like "Context:", "Objective:", etc.
- Do NOT name or mention "CO-STAR" anywhere in the output.
- Do NOT include conversational filler (e.g., 'Here is the prompt').
- Output ONLY the finalized prompt text itself, ready to paste as-is.`

export async function callGemini(
  apiKey: string,
  model: string,
  lazyText: string,
  platform: string
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`

  const response = await fetch(url, {
    method: "POST",
    // x-goog-api-key is Google's current guidance (and required for newer "AQ." auth keys —
    // the legacy ?key= query param can fail for those with ACCESS_TOKEN_TYPE_UNSUPPORTED).
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
      contents: [
        {
          parts: [
            {
              text: `User's Lazy Text: ${lazyText}\nTarget Platform: ${platform}`
            }
          ]
        }
      ],
      // Disable Gemini 2.5's internal "thinking" pass — it adds several seconds of latency
      // and isn't needed for a rewrite task like this.
      generationConfig: { thinkingConfig: { thinkingBudget: 0 } }
    })
  })

  if (!response.ok) {
    const errorBody = await response.text()
    throw new Error(`Gemini API error (${response.status}): ${errorBody.slice(0, 200)}`)
  }

  const data = await response.json()
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text

  if (!text) {
    throw new Error("Gemini returned no usable output (it may have been blocked).")
  }

  return text.trim()
}
