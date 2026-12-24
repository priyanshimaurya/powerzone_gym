import { useEffect, useId, useRef } from 'react'

/** Accessible modal dialog using native <dialog closedby="any"> with light-dismiss fallback for browsers without closedBy. */
export default function Modal({ title, onClose, className = '', children }) {
  const ref = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()

    // Fallback light-dismiss for browsers without HTMLDialogElement.prototype.closedBy
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const onClick = (event) => {
        if (event.target !== dialog) return
        const rect = dialog.getBoundingClientRect()
        const inside = (
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width
        )
        if (!inside) dialog.close()
      }
      dialog.addEventListener('click', onClick)
      return () => dialog.removeEventListener('click', onClick)
    }
  }, [])

  return (
    <dialog
      ref={ref}
      className={`pz-modal ${className}`.trim()}
      aria-labelledby={titleId}
      onClose={onClose}
      {...({ closedby: 'any' })}
    >
      <div className="pz-modal-head">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="pz-modal-close" onClick={() => ref.current?.close()} aria-label="Close dialog">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
      <div className="pz-modal-body">{children}</div>
    </dialog>
  )
}
