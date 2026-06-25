import "~style.css"

function IndexPopup() {
  return (
    <div className="plasmo-flex plasmo-w-64 plasmo-flex-col plasmo-gap-3 plasmo-p-4">
      <div>
        <h1 className="plasmo-text-base plasmo-font-semibold plasmo-text-zinc-900">
          ✨ Omni-Prompt Enhancer
        </h1>
        <p className="plasmo-mt-1 plasmo-text-xs plasmo-text-zinc-500">
          Type <code className="plasmo-rounded plasmo-bg-zinc-100 plasmo-px-1">/opt</code> +
          your prompt on ChatGPT, Claude, or Gemini, then press Enter.
        </p>
      </div>
      <button
        type="button"
        onClick={() => chrome.runtime.openOptionsPage()}
        className="plasmo-rounded-lg plasmo-bg-zinc-900 plasmo-px-3 plasmo-py-2 plasmo-text-sm plasmo-font-medium plasmo-text-white hover:plasmo-bg-zinc-800">
        Open Settings
      </button>
    </div>
  )
}

export default IndexPopup
