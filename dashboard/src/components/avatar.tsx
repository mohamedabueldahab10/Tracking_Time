const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

export const Avatar = ({ name, url }: { name: string; url: string | null }) =>
  url ? (
    <img src={url} alt="" className="size-10 shrink-0 rounded-full object-cover" />
  ) : (
    <span
      aria-hidden
      className="grid size-10 shrink-0 place-items-center rounded-full bg-over-soft text-sm font-semibold text-over"
    >
      {initials(name)}
    </span>
  )
