# Omni-Prompt Enhancer (VS Code)

Turn a lazy one-liner into a precise, **context-aware** prompt for your AI coding assistant. The
extension reads your active file, current selection, diagnostics (errors/warnings), imported files,
and project type, then asks Gemini to rewrite your request using the **CO-STAR** framework (Context,
Objective, Style, Tone, Audience, Response format). The result lands on your clipboard, ready to
paste into Copilot, ChatGPT, Claude, or Cursor.

## Usage

1. Run **Omni-Enhancer: Set Gemini API Key** from the Command Palette (stored encrypted via VS Code
   SecretStorage). Get a free key at [Google AI Studio](https://aistudio.google.com/apikey).
2. Open a code file and (optionally) select the lines you care about.
3. Press **`Ctrl+Alt+P`** (macOS: **`Cmd+Alt+P`**) — or run **Omni-Enhancer: Create Context-Aware
   Prompt** from the Command Palette.
4. Type a lazy prompt (e.g. *"fix this bug"*). The enhanced prompt is copied to your clipboard;
   choose **Open in New Editor** to review/tweak it first.

## Commands

| Command | Description |
|---------|-------------|
| `Omni-Enhancer: Create Context-Aware Prompt` | Gather context + enhance your prompt (`Ctrl+Alt+P`). |
| `Omni-Enhancer: Set Gemini API Key` | Store your Gemini key securely in SecretStorage. |

## Settings

| Setting | Default | Description |
|---------|---------|-------------|
| `omni.geminiApiKey` | `""` | Plaintext fallback key. Prefer the **Set Gemini API Key** command. |
| `omni.model` | `gemini-2.5-flash` | Model used. `gemini-2.5-flash-lite` is cheapest. |
| `omni.targetTool` | `Generic` | Tailors phrasing for Copilot / ChatGPT / Claude / Cursor. |
| `omni.includeRelatedFiles` | `true` | Follow local imports and include short snippets as context. |
| `omni.maxContextChars` | `6000` | Hard cap on context characters sent per request (cost control). |

## Cost

One non-streaming Gemini call per run, `maxOutputTokens` capped, context capped at
`maxContextChars`, Flash-tier model by default — comfortably within the Gemini API free tier.

## Requirements

- VS Code `^1.90.0`
- A Gemini API key (free tier is fine)
