import { useEffect, useState } from "react"

import { Storage } from "@plasmohq/storage"

import { DEFAULT_MODEL } from "~lib/gemini"

import "~style.css"

const storage = new Storage()

const MODEL_OPTIONS = [
  { value: "gemini-2.5-flash", label: "Gemini 2.5 Flash (recommended)" },
  { value: "gemini-2.5-flash-lite", label: "Gemini 2.5 Flash-Lite (fastest, cheapest)" },
  { value: "gemini-3.5-flash", label: "Gemini 3.5 Flash (newest)" }
]

function OptionsPage() {
  const [apiKey, setApiKey] = useState("")
  const [model, setModel] = useState(DEFAULT_MODEL)
  const [showKey, setShowKey] = useState(false)
  const [savedAt, setSavedAt] = useState<number | null>(null)

  useEffect(() => {
    storage.get<string>("geminiApiKey").then((value) => setApiKey(value || ""))
    storage.get<string>("geminiModel").then((value) => setModel(value || DEFAULT_MODEL))
  }, [])

  const handleSave = async () => {
    await storage.set("geminiApiKey", apiKey.trim())
    await storage.set("geminiModel", model)
    setSavedAt(Date.now())
    setTimeout(() => setSavedAt(null), 2500)
  }

  return (
    <div className="plasmo-min-h-screen plasmo-bg-zinc-50 plasmo-py-12">
      <div className="plasmo-mx-auto plasmo-max-w-lg plasmo-rounded-2xl plasmo-bg-white plasmo-p-8 plasmo-shadow-xl">
        <h1 className="plasmo-text-xl plasmo-font-semibold plasmo-text-zinc-900">
          ✨ Omni-Prompt Enhancer
        </h1>
        <p className="plasmo-mt-1 plasmo-text-sm plasmo-text-zinc-500">
          Type <code className="plasmo-rounded plasmo-bg-zinc-100 plasmo-px-1 plasmo-py-0.5">/opt your lazy prompt</code> and
          press Enter on ChatGPT, Claude, or Gemini to rewrite it with the CO-STAR
          framework.
        </p>

        <div className="plasmo-mt-6">
          <label className="plasmo-text-sm plasmo-font-medium plasmo-text-zinc-700">
            Gemini API key
          </label>
          <div className="plasmo-mt-1.5 plasmo-flex plasmo-gap-2">
            <input
              type={showKey ? "text" : "password"}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIza..."
              className="plasmo-flex-1 plasmo-rounded-lg plasmo-border plasmo-border-zinc-300 plasmo-px-3 plasmo-py-2 plasmo-text-sm plasmo-text-zinc-900 plasmo-outline-none focus:plasmo-border-violet-500 focus:plasmo-ring-1 focus:plasmo-ring-violet-500"
            />
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              className="plasmo-rounded-lg plasmo-border plasmo-border-zinc-300 plasmo-px-3 plasmo-py-2 plasmo-text-sm plasmo-text-zinc-600 hover:plasmo-bg-zinc-50">
              {showKey ? "Hide" : "Show"}
            </button>
          </div>
          <p className="plasmo-mt-1.5 plasmo-text-xs plasmo-text-zinc-400">
            Get a free key from{" "}
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="plasmo-text-violet-600 hover:plasmo-underline">
              Google AI Studio
            </a>
            . Stored locally in your browser, never sent anywhere but Google's API.
          </p>
        </div>

        <div className="plasmo-mt-5">
          <label className="plasmo-text-sm plasmo-font-medium plasmo-text-zinc-700">
            Model
          </label>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="plasmo-mt-1.5 plasmo-w-full plasmo-rounded-lg plasmo-border plasmo-border-zinc-300 plasmo-px-3 plasmo-py-2 plasmo-text-sm plasmo-text-zinc-900 plasmo-outline-none focus:plasmo-border-violet-500 focus:plasmo-ring-1 focus:plasmo-ring-violet-500">
            {MODEL_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="plasmo-mt-6 plasmo-flex plasmo-items-center plasmo-gap-3">
          <button
            type="button"
            onClick={handleSave}
            className="plasmo-rounded-lg plasmo-bg-zinc-900 plasmo-px-4 plasmo-py-2 plasmo-text-sm plasmo-font-medium plasmo-text-white hover:plasmo-bg-zinc-800">
            Save
          </button>
          {savedAt && (
            <span className="plasmo-text-sm plasmo-font-medium plasmo-text-emerald-600">
              Saved!
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

export default OptionsPage
