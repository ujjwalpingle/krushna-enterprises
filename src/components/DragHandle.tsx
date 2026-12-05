import type { ButtonHTMLAttributes } from 'react'

export default function DragHandle({ label, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button type="button" aria-label={`${label}: drag, or use the up and down arrow keys, to reorder`} title="Drag to reorder"
      className="shrink-0 cursor-grab touch-none select-none px-1 py-2 text-slate-500 active:cursor-grabbing" {...props}>⋮⋮</button>
  )
}
