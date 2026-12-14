import { useEffect, useState } from 'react'

interface Props {
  url: string
  title: string
  text: string
}

/** Opens the system share sheet when available, else copies the link. */
export function ShareButton({ url, title, text }: Props) {
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(null), 2500)
    return () => clearTimeout(timer)
  }, [message])

  const share = async () => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ url, title, text })
      } catch {
        // The user closed the sheet: nothing to report.
      }
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      setMessage('Đã sao chép link')
    } catch {
      setMessage('Không sao chép được, hãy copy link trên thanh địa chỉ')
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={share}
        className="rounded-full border border-line bg-panel px-3 py-1.5 text-sm text-ink hover:border-faint focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
      >
        Chia sẻ
      </button>
      <span role="status" className="absolute right-0 top-full z-10 mt-1 whitespace-nowrap text-xs text-accent">
        {message}
      </span>
    </div>
  )
}
