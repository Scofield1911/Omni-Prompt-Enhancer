import * as vscode from "vscode"

import { getIncludeRelatedFiles, getMaxContextChars } from "./config"

export type GatheredContext = {
  projectType: string
  activeFile?: { path: string; language: string }
  code?: { text: string; source: "selection" | "full-file" }
  diagnostics?: string
  relatedFiles?: { path: string; snippet: string }[]
}

const MANIFEST_FILES: Record<string, string> = {
  "package.json": "Node.js",
  "requirements.txt": "Python",
  "pyproject.toml": "Python",
  "go.mod": "Go",
  "Cargo.toml": "Rust",
  "pom.xml": "Java (Maven)",
  "build.gradle": "Java/Kotlin (Gradle)",
  Gemfile: "Ruby",
  "composer.json": "PHP",
  "docker-compose.yml": "Docker Compose",
  "docker-compose.yaml": "Docker Compose",
  "compose.yml": "Docker Compose",
  "compose.yaml": "Docker Compose"
}

const FRAMEWORK_HINTS = ["react", "next", "vue", "express", "nestjs", "svelte", "angular", "fastify"]

async function readFileText(uri: vscode.Uri): Promise<string | undefined> {
  try {
    const bytes = await vscode.workspace.fs.readFile(uri)
    return Buffer.from(bytes).toString("utf8")
  } catch {
    return undefined
  }
}

async function detectProjectType(): Promise<string> {
  const folders = vscode.workspace.workspaceFolders
  if (!folders || folders.length === 0) return "Unknown (no workspace open)"

  const root = folders[0].uri
  const signals: string[] = []
  let frameworkHint = ""

  for (const [fileName, label] of Object.entries(MANIFEST_FILES)) {
    const text = await readFileText(vscode.Uri.joinPath(root, fileName))
    if (text === undefined) continue
    signals.push(label)

    if (fileName === "package.json") {
      try {
        const pkg = JSON.parse(text)
        const deps = { ...pkg.dependencies, ...pkg.devDependencies }
        const found = FRAMEWORK_HINTS.find((hint) =>
          Object.keys(deps || {}).some((dep) => dep.toLowerCase().includes(hint))
        )
        if (found) frameworkHint = ` (${found})`
      } catch {
        // malformed package.json, skip framework detection
      }
    }
  }

  let readmeTitle = ""
  const readme = await readFileText(vscode.Uri.joinPath(root, "README.md"))
  if (readme) {
    const match = readme.match(/^#\s+(.+)$/m)
    if (match) readmeTitle = match[1].trim()
  }

  const uniqueSignals = [...new Set(signals)]
  const typeSummary =
    uniqueSignals.length > 0 ? uniqueSignals.join(" + ") + frameworkHint : "Unknown stack"
  return readmeTitle ? `${typeSummary} — "${readmeTitle}"` : typeSummary
}

function getDiagnosticsText(uri: vscode.Uri): string | undefined {
  const diagnostics = vscode.languages
    .getDiagnostics(uri)
    .filter(
      (d) =>
        d.severity === vscode.DiagnosticSeverity.Error ||
        d.severity === vscode.DiagnosticSeverity.Warning
    )
    .slice(0, 10)

  if (diagnostics.length === 0) return undefined

  return diagnostics
    .map((d) => {
      const severity = d.severity === vscode.DiagnosticSeverity.Error ? "Error" : "Warning"
      return `Line ${d.range.start.line + 1} [${severity}]: ${d.message}`
    })
    .join("\n")
}

// Catches: `from './x'`, `require('./x')`, dynamic `import('./x')` (anywhere),
// bare side-effect `import './x'` (line start), and CSS `@import './x.css'`.
const IMPORT_REGEX =
  /(?:\bfrom\s+|\brequire\(\s*|\bimport\s*\(\s*|^\s*import\s+|@import\s+)['"](\.\.?\/[^'"]+)['"]/gm
const RELATED_FILE_EXTENSIONS = ["", ".ts", ".tsx", ".js", ".jsx", "/index.ts", "/index.js"]
const MAX_RELATED_FILES = 3
const RELATED_FILE_SNIPPET_CHARS = 600

async function getRelatedFiles(
  activeUri: vscode.Uri,
  text: string
): Promise<{ path: string; snippet: string }[]> {
  const dir = vscode.Uri.joinPath(activeUri, "..")
  const importPaths = [...new Set([...text.matchAll(IMPORT_REGEX)].map((m) => m[1]))]

  const results: { path: string; snippet: string }[] = []

  for (const importPath of importPaths) {
    if (results.length >= MAX_RELATED_FILES) break

    for (const ext of RELATED_FILE_EXTENSIONS) {
      const fileUri = vscode.Uri.joinPath(dir, importPath + ext)
      const fileText = await readFileText(fileUri)
      if (fileText !== undefined) {
        results.push({
          path: vscode.workspace.asRelativePath(fileUri),
          snippet: fileText.slice(0, RELATED_FILE_SNIPPET_CHARS)
        })
        break
      }
    }
  }

  return results
}

function totalContextChars(context: GatheredContext): number {
  let total = context.code?.text.length ?? 0
  total += context.diagnostics?.length ?? 0
  for (const file of context.relatedFiles ?? []) total += file.snippet.length
  return total
}

// Keep the combined size of all variable-length context fields under maxChars.
// Trim supplementary related-file snippets first, then the active code as a last resort.
function enforceBudget(context: GatheredContext, maxChars: number): void {
  while (
    context.relatedFiles &&
    context.relatedFiles.length > 0 &&
    totalContextChars(context) > maxChars
  ) {
    const overflow = totalContextChars(context) - maxChars
    const last = context.relatedFiles[context.relatedFiles.length - 1]
    if (last.snippet.length > overflow) {
      last.snippet = last.snippet.slice(0, last.snippet.length - overflow)
    } else {
      context.relatedFiles.pop()
    }
  }

  if (context.relatedFiles && context.relatedFiles.length === 0) {
    delete context.relatedFiles
  }

  const overflow = totalContextChars(context) - maxChars
  if (overflow > 0 && context.code) {
    context.code.text = context.code.text.slice(0, Math.max(0, context.code.text.length - overflow))
  }
}

export async function gatherContext(editor?: vscode.TextEditor): Promise<GatheredContext> {
  if (!editor) {
    return { projectType: await detectProjectType() }
  }

  const maxChars = getMaxContextChars()
  const document = editor.document
  const selection = editor.selection
  const fullText = document.getText()

  const code: GatheredContext["code"] = !selection.isEmpty
    ? { text: document.getText(selection).slice(0, maxChars), source: "selection" }
    : fullText
      ? { text: fullText.slice(0, maxChars), source: "full-file" }
      : undefined

  const context: GatheredContext = {
    projectType: await detectProjectType(),
    activeFile: {
      path: vscode.workspace.asRelativePath(document.uri),
      language: document.languageId
    },
    code,
    diagnostics: getDiagnosticsText(document.uri)
  }

  if (getIncludeRelatedFiles()) {
    const relatedFiles = await getRelatedFiles(document.uri, fullText)
    if (relatedFiles.length > 0) context.relatedFiles = relatedFiles
  }

  enforceBudget(context, maxChars)

  return context
}
