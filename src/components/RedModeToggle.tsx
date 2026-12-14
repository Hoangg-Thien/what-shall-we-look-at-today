interface Props {
  on: boolean
  onToggle: () => void
}

/** Switches the whole UI to dim red for use outdoors in the dark. */
export function RedModeToggle({ on, onToggle }: Props) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onToggle}
      title={on ? 'Tắt chế độ đỏ' : 'Bật chế độ đỏ khi ra ngoài ngắm, để mắt quen bóng tối'}
      className="flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1.5 text-sm text-ink hover:border-faint focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
    >
      <span aria-hidden className={`h-3 w-3 rounded-full ${on ? 'bg-[#d9534f] shadow-[0_0_8px_#d9534f]' : 'border border-[#d9534f]'}`} />
      Chế độ đỏ
    </button>
  )
}
