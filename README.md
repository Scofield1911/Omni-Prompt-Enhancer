# Omni-Prompt Enhancer

A dual-platform AI prompt-enhancement toolsuite that turns a lazy prompt into an expertly
structured, context-aware prompt using the **CO-STAR** framework (Context, Objective, Style, Tone,
Audience, Response format), powered by Gemini.

## Projects

| Folder | Platform | Description |
|--------|----------|-------------|
| [`chrome/`](chrome/) | Chrome Extension (Plasmo) | Stateless prompt enhancer for ChatGPT, Claude, and Gemini web apps. Type `/opt` + your prompt and press Enter to rewrite it in place. |
| [`vscode/`](vscode/) | VS Code Extension | Context-aware prompt enhancer that reads your active code, selection, diagnostics, imports, and project type, then writes a deeply technical prompt to your clipboard. |

The two projects are intentionally independent npm packages (different build systems — Plasmo/Parcel
vs. esbuild). The short CO-STAR system prompt is duplicated in each rather than shared.

## Quick start

### Chrome extension

```bash
cd chrome
npm install
npm run dev
# Then load build/chrome-mv3-dev via chrome://extensions (Developer mode → Load unpacked)
```

Set your Gemini API key in the extension's options page.

### VS Code extension

```bash
cd vscode
npm install
npm run compile
# Press F5 to launch the Extension Development Host
```

Run **Omni-Enhancer: Set Gemini API Key** (stored encrypted via SecretStorage), then
**Omni-Enhancer: Create Context-Aware Prompt**.

## Cost model

One Gemini call per run, no embeddings or vector DB, hard caps on context characters and output
tokens, Flash-tier model by default — each run is a fraction of a cent and fits the Gemini API free
tier.

## License

[MIT](LICENSE)
