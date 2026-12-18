import type { ComponentProps, ReactNode } from 'react'

export const Table = ({ head, children }: { head: string[]; children: ReactNode }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="border-b border-line text-muted">
          {head.map((title) => (
            <th key={title} scope="col" className="px-3 py-3 font-medium first:pl-5 last:pr-5 whitespace-nowrap">
              {title}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-line">{children}</tbody>
    </table>
  </div>
)

export const Cell = ({ className = '', ...props }: ComponentProps<'td'>) => (
  <td className={`px-3 py-3 align-middle first:pl-5 last:pr-5 ${className}`} {...props} />
)
