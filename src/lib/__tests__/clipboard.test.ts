import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { copyToClipboard } from '../clipboard'

describe('copyToClipboard', () => {
  let writeTextMock: ReturnType<typeof vi.fn>
  let readTextMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.useFakeTimers()
    writeTextMock = vi.fn().mockResolvedValue(undefined)
    readTextMock = vi.fn().mockResolvedValue('')

    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: writeTextMock,
        readText: readTextMock,
      },
      writable: true,
      configurable: true,
    })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('writes text to the clipboard', async () => {
    await copyToClipboard('secret-password', 0)

    expect(writeTextMock).toHaveBeenCalledTimes(1)
    expect(writeTextMock).toHaveBeenCalledWith('secret-password')
  })

  it('schedules clipboard clear after default 30 seconds', async () => {
    readTextMock.mockResolvedValue('my-password')

    await copyToClipboard('my-password')

    // writeText called once for the initial copy
    expect(writeTextMock).toHaveBeenCalledTimes(1)

    // Advance 30 seconds to trigger the clear
    await vi.advanceTimersByTimeAsync(30_000)

    // readText called to check if still the same
    expect(readTextMock).toHaveBeenCalledTimes(1)
    // writeText called again with empty string to clear
    expect(writeTextMock).toHaveBeenCalledTimes(2)
    expect(writeTextMock).toHaveBeenLastCalledWith('')
  })

  it('does not clear clipboard if content has changed', async () => {
    readTextMock.mockResolvedValue('something-else')

    await copyToClipboard('my-password')

    await vi.advanceTimersByTimeAsync(30_000)

    expect(readTextMock).toHaveBeenCalledTimes(1)
    // Should NOT have written empty because clipboard content changed
    expect(writeTextMock).toHaveBeenCalledTimes(1)
  })

  it('does not schedule clear when clearAfterMs is 0', async () => {
    await copyToClipboard('my-password', 0)

    await vi.advanceTimersByTimeAsync(60_000)

    // Only the initial write, no readText or clear
    expect(writeTextMock).toHaveBeenCalledTimes(1)
    expect(readTextMock).not.toHaveBeenCalled()
  })

  it('uses custom clear timeout', async () => {
    readTextMock.mockResolvedValue('data')

    await copyToClipboard('data', 5_000)

    // Not yet cleared at 4 seconds
    await vi.advanceTimersByTimeAsync(4_000)
    expect(readTextMock).not.toHaveBeenCalled()

    // Cleared at 5 seconds
    await vi.advanceTimersByTimeAsync(1_000)
    expect(readTextMock).toHaveBeenCalledTimes(1)
  })

  it('handles clipboard read failure gracefully during clear', async () => {
    readTextMock.mockRejectedValue(new Error('NotAllowedError'))

    await copyToClipboard('my-password')

    // Should not throw
    await vi.advanceTimersByTimeAsync(30_000)

    expect(readTextMock).toHaveBeenCalledTimes(1)
    // Clear was not attempted because read failed
    expect(writeTextMock).toHaveBeenCalledTimes(1)
  })

  it('propagates error when initial writeText fails', async () => {
    writeTextMock.mockRejectedValue(new Error('Clipboard write failed'))

    await expect(copyToClipboard('test')).rejects.toThrow(
      'Clipboard write failed',
    )
  })
})
