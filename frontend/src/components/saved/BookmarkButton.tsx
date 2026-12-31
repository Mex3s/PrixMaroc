import { Bookmark } from 'lucide-react'
import { useState } from 'react'
import type { SavedMutationResult } from '../../types/saved'
import { savedWriteFailureMessage } from '../../utils/saved'

interface BookmarkButtonProps {
  saved: boolean
  /** Human-readable item name used in button and live-region labels. */
  itemLabel: string
  onSave: () => SavedMutationResult
  onRemove: () => SavedMutationResult
  /** Render a labelled button instead of the compact icon-only card button. */
  showLabel?: boolean
  saveText?: string
  savedText?: string
  disabled?: boolean
  disabledReason?: string
  /** Set false when a surrounding page owns the live-region announcement. */
  announce?: boolean
}

export function BookmarkButton({
  saved,
  itemLabel,
  onSave,
  onRemove,
  showLabel = false,
  saveText = 'Save product',
  savedText = 'Saved',
  disabled = false,
  disabledReason,
  announce = true,
}: BookmarkButtonProps) {
  const [feedback, setFeedback] = useState({ key: 0, text: '' })

  const accessibleLabel = saved
    ? `Remove ${itemLabel} from saved items`
    : `Save ${itemLabel}`
  const title = disabled ? disabledReason : accessibleLabel

  function handleClick() {
    const result: SavedMutationResult = saved ? onRemove() : onSave()
    if (!announce) {
      return
    }
    const text = result.ok
      ? result.duplicate
        ? `${itemLabel} is already saved on this device.`
        : saved
          ? `${itemLabel} removed from saved items.`
          : `${itemLabel} saved on this device.`
      : savedWriteFailureMessage(result.reason)
    setFeedback((previous) => ({ key: previous.key + 1, text }))
  }

  const buttonClass = showLabel
    ? `btn ${saved ? 'btn-dark' : 'btn-outline'} disabled:cursor-not-allowed disabled:opacity-50`
    : `inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border transition-[background-color,border-color,color,transform] duration-200 ease-signal active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${
        saved
          ? 'border-ink bg-ink text-paper hover:bg-graphite'
          : 'border-line bg-white text-ink shadow-[0_2px_8px_rgb(16_16_16_/_0.08)] hover:border-ink'
      }`

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled}
        aria-pressed={saved}
        aria-label={accessibleLabel}
        title={title}
        className={buttonClass}
      >
        <Bookmark
          size={showLabel ? 16 : 17}
          strokeWidth={1.9}
          aria-hidden="true"
          fill={saved ? 'currentColor' : 'none'}
          className={saved ? 'bookmark-pop' : undefined}
        />
        {showLabel && <span>{saved ? savedText : saveText}</span>}
      </button>
      {announce && (
        <span
          key={feedback.key}
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="sr-only"
        >
          {feedback.text}
        </span>
      )}
    </span>
  )
}
