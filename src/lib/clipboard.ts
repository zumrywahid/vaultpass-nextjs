const CLEAR_TIMEOUT_MS = 30_000

export async function copyToClipboard(
  text: string,
  clearAfterMs: number = CLEAR_TIMEOUT_MS,
): Promise<void> {
  await navigator.clipboard.writeText(text)

  if (clearAfterMs > 0) {
    setTimeout(async () => {
      try {
        const current = await navigator.clipboard.readText()
        if (current === text) {
          await navigator.clipboard.writeText('')
        }
      } catch {
        // Clipboard read may fail if page lost focus — safe to ignore
      }
    }, clearAfterMs)
  }
}
