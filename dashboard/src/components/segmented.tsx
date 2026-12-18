type Props<T extends string> = {
  label: string
  options: { value: T; label: string }[]
  /** Null when none of the options fits. */
  value: T | null
  onChange: (value: T) => void
}

export const Segmented = <T extends string>({ label, options, value, onChange }: Props<T>) => (
  <div role="group" aria-label={label} className="flex w-fit rounded-full bg-sunken p-1">
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        aria-pressed={value === option.value}
        onClick={() => onChange(option.value)}
        className={`h-8 rounded-full px-3.5 text-sm font-semibold whitespace-nowrap ${
          value === option.value ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
        }`}
      >
        {option.label}
      </button>
    ))}
  </div>
)
