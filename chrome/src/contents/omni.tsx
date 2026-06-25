import cssText from "data-text:~style.css"
import type { PlasmoCSConfig } from "plasmo"
import { useEffect, useRef, useState } from "react"

import { sendToBackground } from "@plasmohq/messaging"

import type { EnhanceRequest, EnhanceResponse } from "~background/messages/enhance"
import { injectText } from "~lib/inject"
import { detectPlatform, getEditorElement } from "~lib/platform"

export const config: PlasmoCSConfig = {
  matches: ["https://chatgpt.com/*", "https://claude.ai/*", "https://gemini.google.com/*"],
  run_at: "document_idle"
}

/**
 * Tailwind uses rem units, which resolve against the page's root font size since Shadow
 * DOM has no native root element. Converting to px keeps the toast's size stable
 * regardless of the host page's font settings.
 */
export const getStyle = (): HTMLStyleElement => {
  const baseFontSize = 16

  let updatedCssText = cssText.replaceAll(":root", ":host(plasmo-csui)")
  const remRegex = /([\d.]+)rem/g
  updatedCssText = updatedCssText.replace(remRegex, (_match, remValue) => {
    const pixelsValue = parseFloat(remValue) * baseFontSize
    return `${pixelsValue}px`
  })

  const styleElement = document.createElement("style")
  styleElement.textContent = updatedCssText
  return styleElement
}

const TRIGGER = "/opt"

// e.code is layout-independent (unlike e.key, which can shift under some IMEs/layouts).
const isShortcutKey = (e: KeyboardEvent): boolean =>
  (e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && e.code === "KeyP"

function readEditorText(editor: HTMLElement): string {
  return (
    ("value" in editor
      ? (editor as HTMLInputElement | HTMLTextAreaElement).value
      : editor.innerText) ||
    editor.textContent ||
    ""
  ).trim()
}

// Chrome throws/logs this whenever an extension reloads/updates while a content script from
// before the reload is still alive on an open tab — the old script is orphaned and can no
// longer reach the extension's background context. It's expected, not a real failure.
const CONTEXT_INVALIDATED_MESSAGE = "Extension was updated — please refresh this page."

function isContextInvalidated(reason: unknown): boolean {
  const message = reason instanceof Error ? reason.message : String(reason)
  return /context invalidated/i.test(message)
}

type Status = "idle" | "loading" | "error"

const OmniPromptEnhancer = () => {
  const [status, setStatus] = useState<Status>("idle")
  const [errorMessage, setErrorMessage] = useState("")
  const errorTimeoutRef = useRef<ReturnType<typeof setTimeout>>()

  // Plasmo's own HMR port can throw this outside of our keydown handler's try/catch, which is
  // why it was surfacing as an uncaught error rather than our error toast. Catching it globally
  // turns it into the same friendly message instead of a console error.
  useEffect(() => {
    const handleWindowError = (event: ErrorEvent) => {
      if (!isContextInvalidated(event.error ?? event.message)) return
      event.preventDefault()
      setErrorMessage(CONTEXT_INVALIDATED_MESSAGE)
      setStatus("error")
    }

    const handleRejection = (event: PromiseRejectionEvent) => {
      if (!isContextInvalidated(event.reason)) return
      event.preventDefault()
      setErrorMessage(CONTEXT_INVALIDATED_MESSAGE)
      setStatus("error")
    }

    window.addEventListener("error", handleWindowError)
    window.addEventListener("unhandledrejection", handleRejection)
    return () => {
      window.removeEventListener("error", handleWindowError)
      window.removeEventListener("unhandledrejection", handleRejection)
    }
  }, [])

  useEffect(() => {
    const handleKeyDown = async (e: KeyboardEvent) => {
      const isEnterTrigger = e.key === "Enter" && !e.shiftKey && !e.isComposing
      const isShortcutTrigger = isShortcutKey(e)
      if (!isEnterTrigger && !isShortcutTrigger) return

      const target = e.target as HTMLElement | null
      const platform = detectPlatform()
      const editor = target?.isContentEditable ? target : getEditorElement(platform)
      if (!editor) return

      const raw = readEditorText(editor)

      let lazyText: string
      if (isShortcutTrigger) {
        // The shortcut enhances whatever is already typed — no /opt prefix needed.
        if (!raw) return
        lazyText = raw
      } else {
        if (!raw.toLowerCase().startsWith(TRIGGER)) return
        lazyText = raw.slice(TRIGGER.length).trim()
        if (!lazyText) return
      }

      e.preventDefault()
      e.stopPropagation()
      e.stopImmediatePropagation()

      if (errorTimeoutRef.current) clearTimeout(errorTimeoutRef.current)
      setStatus("loading")

      try {
        const response = await sendToBackground<EnhanceRequest, EnhanceResponse>({
          name: "enhance",
          body: { text: lazyText, platform }
        })

        if (response.error || !response.result) {
          setErrorMessage(response.error || "Failed to enhance prompt.")
          setStatus("error")
        } else {
          injectText(editor, response.result)
          setStatus("idle")
        }
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : "Failed to enhance prompt.")
        setStatus("error")
      }
    }

    document.addEventListener("keydown", handleKeyDown, true)
    return () => document.removeEventListener("keydown", handleKeyDown, true)
  }, [])

  useEffect(() => {
    if (status !== "error") return
    errorTimeoutRef.current = setTimeout(() => setStatus("idle"), 4000)
    return () => clearTimeout(errorTimeoutRef.current)
  }, [status])

  if (status === "idle") return null

  return (
    <div
      className={`plasmo-fixed plasmo-bottom-6 plasmo-right-6 plasmo-z-[999999] plasmo-flex plasmo-items-center plasmo-gap-2.5 plasmo-rounded-xl plasmo-px-4 plasmo-py-3 plasmo-shadow-2xl plasmo-text-sm plasmo-font-medium plasmo-text-white plasmo-transition-opacity plasmo-duration-200 ${
        status === "loading" ? "plasmo-bg-zinc-900/95" : "plasmo-bg-red-600/95"
      }`}>
      {status === "loading" ? (
        <>
          <svg
            className="plasmo-h-4 plasmo-w-4 plasmo-animate-spin plasmo-text-violet-400"
            viewBox="0 0 24 24"
            fill="none">
            <circle
              className="plasmo-opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="plasmo-opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
          <span>✨ Enhancing prompt…</span>
        </>
      ) : (
        <span>⚠️ {errorMessage}</span>
      )}
    </div>
  )
}

export default OmniPromptEnhancer
