import * as vscode from "vscode"

const SECRET_KEY = "omni.geminiApiKey"

export async function getApiKey(context: vscode.ExtensionContext): Promise<string | undefined> {
  const fromSecrets = await context.secrets.get(SECRET_KEY)
  if (fromSecrets) return fromSecrets

  const fromSettings = vscode.workspace.getConfiguration("omni").get<string>("geminiApiKey")
  return fromSettings?.trim() || undefined
}

export async function setApiKey(context: vscode.ExtensionContext, key: string): Promise<void> {
  await context.secrets.store(SECRET_KEY, key)
}

export function getModel(): string {
  return vscode.workspace.getConfiguration("omni").get<string>("model") || "gemini-2.5-flash"
}

export function getTargetTool(): string {
  return vscode.workspace.getConfiguration("omni").get<string>("targetTool") || "Generic"
}

export function getIncludeRelatedFiles(): boolean {
  return vscode.workspace.getConfiguration("omni").get<boolean>("includeRelatedFiles") ?? true
}

export function getMaxContextChars(): number {
  return vscode.workspace.getConfiguration("omni").get<number>("maxContextChars") ?? 6000
}
