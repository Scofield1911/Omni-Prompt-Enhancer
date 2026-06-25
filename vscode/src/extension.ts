import * as vscode from "vscode"

import { getApiKey, getModel, getTargetTool, setApiKey } from "./config"
import { gatherContext } from "./contextEngine"
import { callGemini, DEFAULT_MODEL } from "./gemini"

export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand("omni.setApiKey", () => handleSetApiKey(context)),
    vscode.commands.registerCommand("omni.enhancePrompt", () => handleEnhancePrompt(context))
  )
}

async function handleSetApiKey(context: vscode.ExtensionContext): Promise<void> {
  const key = await vscode.window.showInputBox({
    title: "Omni-Enhancer: Set Gemini API Key",
    prompt: "Paste your Gemini API key (stored encrypted via VS Code SecretStorage)",
    password: true,
    ignoreFocusOut: true,
    placeHolder: "AIza..."
  })

  if (!key) return

  await setApiKey(context, key.trim())
  vscode.window.showInformationMessage("✨ Gemini API key saved securely.")
}

async function handleEnhancePrompt(context: vscode.ExtensionContext): Promise<void> {
  const apiKey = await getApiKey(context)
  if (!apiKey) {
    const action = await vscode.window.showErrorMessage(
      "Omni-Enhancer: No Gemini API key set yet.",
      "Set API Key"
    )
    if (action === "Set API Key") await handleSetApiKey(context)
    return
  }

  // No editor (e.g. focus is in a chat panel/webview) is fine — we just skip code context
  // and enhance the lazy prompt on its own, same as the Chrome extension does.
  const editor = vscode.window.activeTextEditor

  const lazyPrompt = await vscode.window.showInputBox({
    title: "Omni-Enhancer: Create Context-Aware Prompt",
    prompt: 'What do you want help with? (e.g. "fix this bug")',
    placeHolder: "fix this bug",
    ignoreFocusOut: true
  })

  if (!lazyPrompt) return

  let enhanced: string
  try {
    enhanced = await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: "✨ Gathering context and enhancing prompt...",
        cancellable: true
      },
      async (_progress, token) => {
        const controller = new AbortController()
        token.onCancellationRequested(() => controller.abort())

        const gathered = await gatherContext(editor)
        const model = getModel() || DEFAULT_MODEL
        const targetTool = getTargetTool()
        return callGemini(apiKey, model, lazyPrompt, gathered, targetTool, controller.signal)
      }
    )
  } catch (err) {
    // User cancelled via the progress notification — exit quietly, no error toast.
    if (err instanceof Error && err.name === "AbortError") return
    const message = err instanceof Error ? err.message : "Unknown error enhancing prompt."
    vscode.window.showErrorMessage(`Omni-Enhancer: ${message}`)
    return
  }

  await vscode.env.clipboard.writeText(enhanced)

  const action = await vscode.window.showInformationMessage(
    "✨ Enhanced prompt copied to clipboard! Ready to paste into Copilot/ChatGPT.",
    "Open in New Editor"
  )

  if (action === "Open in New Editor") {
    const header =
      "<!-- Enhanced by Omni-Prompt Enhancer — copy this into your AI assistant -->\n\n"
    const doc = await vscode.workspace.openTextDocument({
      content: header + enhanced,
      language: "markdown"
    })
    await vscode.window.showTextDocument(doc, { preview: false })
  }
}

export function deactivate(): void {}
