/**
 * Synthetic ClipboardEvent/paste dispatch is intentionally ignored by ProseMirror and
 * Lexical for security, so it cannot be used to inject text. `execCommand("insertText")`
 * is deprecated but remains the only primitive that fires the native beforeinput/input
 * pipeline these editors listen to, which is why it's used here over a fake paste event.
 */
export function injectText(editor: HTMLElement, text: string): void {
  if (editor.tagName === "TEXTAREA" || editor.tagName === "INPUT") {
    const input = editor as HTMLInputElement | HTMLTextAreaElement
    input.value = text
    input.dispatchEvent(new Event("input", { bubbles: true }))
    // ChatGPT specifically listens for 'change' events sometimes
    input.dispatchEvent(new Event("change", { bubbles: true }))
    return
  }

  editor.focus()

  const selection = window.getSelection()
  if (selection) {
    const range = document.createRange()
    range.selectNodeContents(editor)
    selection.removeAllRanges()
    selection.addRange(range)
  }

  document.execCommand("selectAll", false)
  document.execCommand("delete", false)
  const inserted = document.execCommand("insertText", false, text)

  if (!inserted) {
    const dataTransfer = new DataTransfer()
    dataTransfer.setData("text/plain", text)
    const beforeInput = new InputEvent("beforeinput", {
      inputType: "insertFromPaste",
      data: text,
      bubbles: true,
      cancelable: true,
      dataTransfer
    })
    const accepted = editor.dispatchEvent(beforeInput)
    if (accepted) {
      editor.textContent = text
      editor.dispatchEvent(
        new InputEvent("input", {
          inputType: "insertFromPaste",
          data: text,
          bubbles: true
        })
      )
    }
  }
}
