import { useId, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'

/** Copy of `items` with the entry at `from` moved to position `to`. Out-of-range moves change nothing. */
export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return items
  const next = [...items]
  const [m] = next.splice(from, 1)
  next.splice(to, 0, m)
  return next
}

/**
 * Drag-to-reorder for a list of rows, using pointer events so it works with both mouse and touch.
 * Spread `row(i)` on each row and `handle(i)` on its drag handle.
 */
export function useReorder<T>(items: T[], onChange: (items: T[]) => void) {
  const group = useId()
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null)
  const move = (from: number, to: number) => {
    const next = moveItem(items, from, to)
    if (next !== items) onChange(next)
  }

  const row = (i: number) => ({
    'data-reorder': group,
    'data-index': i,
    // A line on the edge where the dragged row will land.
    style: drag && drag.to === i && drag.from !== i
      ? { boxShadow: `0 ${drag.to < drag.from ? -2 : 2}px 0 var(--color-brand-500)` }
      : drag?.from === i ? { opacity: 0.5 } : undefined,
  })

  const handle = (i: number) => ({
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      setDrag({ from: i, to: i })
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (!drag) return
      // Scroll the page near the top or bottom edge; the margins clear the header and the sticky action bar.
      if (e.clientY < 90) window.scrollBy(0, -12)
      else if (e.clientY > window.innerHeight - 180) window.scrollBy(0, 12)
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest(`[data-reorder="${group}"]`)
      const to = el ? Number(el.getAttribute('data-index')) : drag.to
      if (to !== drag.to) setDrag({ ...drag, to })
    },
    onPointerUp: () => {
      if (drag) move(drag.from, drag.to)
      setDrag(null)
    },
    onPointerCancel: () => setDrag(null),
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
      e.preventDefault()
      move(i, e.key === 'ArrowUp' ? i - 1 : i + 1)
    },
  })

  return { row, handle }
}
