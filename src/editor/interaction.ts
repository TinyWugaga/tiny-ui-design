/** Transient, non-React interaction flags shared by canvas handlers. */
export const interaction = {
  spacePressed: false,
  dragging: false,
}

export interface DragOptions {
  onStart?: () => void
  onMove: (dxScreen: number, dyScreen: number, e: PointerEvent) => void
  onEnd?: (moved: boolean, e: PointerEvent) => void
  threshold?: number
}

/** Starts tracking a pointer drag from a pointerdown event. Movement below `threshold` screen px is treated as a click. */
export function trackDrag(down: { clientX: number; clientY: number; pointerId: number; currentTarget: EventTarget | null }, opts: DragOptions) {
  const sx = down.clientX
  const sy = down.clientY
  const threshold = opts.threshold ?? 3
  let moved = false
  const el = down.currentTarget instanceof Element ? down.currentTarget : null
  try {
    el?.setPointerCapture(down.pointerId)
  } catch {
    /* synthetic pointers cannot be captured */
  }
  const move = (e: PointerEvent) => {
    const dx = e.clientX - sx
    const dy = e.clientY - sy
    if (!moved) {
      if (Math.hypot(dx, dy) < threshold) return
      moved = true
      interaction.dragging = true
      opts.onStart?.()
    }
    opts.onMove(dx, dy, e)
  }
  const up = (e: PointerEvent) => {
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
    window.removeEventListener('pointercancel', up)
    interaction.dragging = false
    opts.onEnd?.(moved, e)
  }
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
  window.addEventListener('pointercancel', up)
}
