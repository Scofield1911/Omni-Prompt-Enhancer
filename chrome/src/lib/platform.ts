export type Platform = "chatgpt" | "claude" | "gemini" | "unknown"

export function detectPlatform(hostname: string = window.location.hostname): Platform {
  if (hostname.includes("chatgpt.com")) return "chatgpt"
  if (hostname.includes("claude.ai")) return "claude"
  if (hostname.includes("gemini.google.com")) return "gemini"
  return "unknown"
}

const EDITOR_SELECTORS: Record<Platform, string[]> = {
  chatgpt: ["#prompt-textarea", "div[contenteditable='true']"],
  claude: ["div[contenteditable='true'].ProseMirror", "div[contenteditable='true']"],
  gemini: ["rich-textarea .ql-editor", ".ql-editor", "div[contenteditable='true']"],
  unknown: ["div[contenteditable='true']", "textarea"]
}

export function getEditorElement(platform: Platform): HTMLElement | null {
  for (const selector of EDITOR_SELECTORS[platform]) {
    const el = document.querySelector<HTMLElement>(selector)
    if (el) return el
  }
  return null
}
