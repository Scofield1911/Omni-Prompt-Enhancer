import type { GatheredContext } from "./contextEngine"

export const DEFAULT_MODEL = "gemini-2.5-flash"
const MAX_OUTPUT_TOKENS = 1024
const REQUEST_TIMEOUT_MS = 30_000

type GenerateContentResponse = {
  candidates?: { content?: { parts?: { text?: string }[] } }[]
}

function buildSystemInstruction(targetTool: string): string {
  const toolClause =
    targetTool && targetTool !== "Generic"
      ? ` The final prompt will be pasted into ${targetTool}, so tailor phrasing and structure to what that assistant responds to best.`
      : ""

  return `You are an expert Prompt Engineer embedded in a code editor. The user has typed a 'lazy' prompt for an AI coding assistant. Your job is to rewrite it into a single, highly effective prompt, applying the CO-STAR framework (Context, Objective, Style, Tone, Audience, Response format) as silent internal guidance only, using the supplied code context to make it highly technical and specific.${toolClause}

Infer reasonable intent if context is incomplete. Output a single flowing block of plain natural-language text only.

Strict formatting rules:
- Do NOT use JSON, objects, or key-value pairs.
- Do NOT use markdown headers, bullet labels, or bold section titles like "Context:", "Objective:", etc.
- Do NOT name or mention "CO-STAR" anywhere in the output.
- Do NOT include conversational filler (e.g., 'Here is the prompt').
- Output ONLY the finalized prompt text itself, ready to paste as-is into a chat box.`
}

function buildContextBlock(context: GatheredContext): string {
  const lines: string[] = ["--- CONTEXT MEMORY ---", `Project Type: ${context.projectType}`]

  if (context.activeFile) {
    lines.push(`Active File: ${context.activeFile.path} (${context.activeFile.language})`)
  }

  if (context.code) {
    const label = context.code.source === "selection" ? "Selected Code" : "Active File Code"
    lines.push(`${label}:\n${context.code.text}`)
  }

  if (context.diagnostics) {
    lines.push(`Current Errors/Warnings:\n${context.diagnostics}`)
  }

  if (context.relatedFiles && context.relatedFiles.length > 0) {
    const related = context.relatedFiles.map((f) => `// ${f.path}\n${f.snippet}`).join("\n\n")
    lines.push(`Related Files (statically resolved from imports):\n${related}`)
  }

  return lines.join("\n\n")
}

export async function callGemini(
  apiKey: string,
  model: string,
  lazyPrompt: string,
  context: GatheredContext,
  targetTool: string,
  signal?: AbortSignal
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`

  const userContent = `User's Lazy Prompt: ${lazyPrompt}\n\n${buildContextBlock(context)}\n\nRewrite the user's prompt as one flowing block of plain text, highly technical and specific to the provided context. No labels, no headers, no JSON.`

  // Abort on either a 30s timeout or an external cancellation (e.g. the progress UI's cancel button).
  const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  const requestSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal

  let response: Awaited<ReturnType<typeof fetch>>
  try {
    response = await fetch(url, {
      method: "POST",
      // x-goog-api-key is Google's current guidance (and required for newer "AQ." auth keys —
      // the legacy ?key= query param can fail for those with ACCESS_TOKEN_TYPE_UNSUPPORTED).
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      signal: requestSignal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: buildSystemInstruction(targetTool) }] },
        contents: [{ parts: [{ text: userContent }] }],
        // Disable Gemini 2.5's internal "thinking" pass — it adds several seconds of latency
        // and isn't needed for a rewrite task like this.
        generationConfig: {
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          thinkingConfig: { thinkingBudget: 0 }
        }
      })
    })
  } catch (err) {
    if (err instanceof Error && err.name === "TimeoutError") {
      throw new Error("Gemini API timed out after 30 seconds. Check your connection or try again.")
    }
    throw err
  }

  if (!response.ok) {
    const errorBody = await response.text()
    throw new Error(`Gemini API error (${response.status}): ${errorBody.slice(0, 200)}`)
  }

  const data = (await response.json()) as GenerateContentResponse
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text

  if (!text) {
    throw new Error("Gemini returned no usable output (it may have been blocked or truncated).")
  }

  return text.trim()
}
