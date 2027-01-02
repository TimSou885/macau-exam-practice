import { useEffect, useId, useRef } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon'

export function PageHeader({ title, children, action }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="h1">{title}</h1>
        {children && <p className="muted mt-1.5">{children}</p>}
      </div>
      {action}
    </div>
  )
}

export function Bar({ value, className = 'bg-primary-600 dark:bg-primary-400', label }) {
  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800"
      {...(label && { role: 'progressbar', 'aria-label': label, 'aria-valuenow': Math.round(value), 'aria-valuemin': 0, 'aria-valuemax': 100 })}
    >
      <div data-bar-fill className={`h-full rounded-full transition-[width] motion-reduce:transition-none ${className}`} style={{ width: `${value}%` }} />
    </div>
  )
}

export function Stat({ label, value, unit }) {
  return (
    <div>
      <dt className="muted text-sm">{label}</dt>
      <dd className="mt-0.5 text-2xl font-bold tabular-nums">
        {value}
        {unit && <span className="muted ml-1 text-sm font-normal">{unit}</span>}
      </dd>
    </div>
  )
}

export function Empty({ icon = 'book', title, children, to, cta, as: Title = 'p' }) {
  return (
    <div className="card flex flex-col items-center py-10 text-center sm:py-12">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-primary-700 dark:bg-primary-900/50 dark:text-primary-300">
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <Title className="mt-4 font-semibold">{title}</Title>
      {children && <p className="muted mt-1 max-w-sm text-sm">{children}</p>}
      {to && (
        <Link to={to} className="btn-primary mt-5">
          {cta}
        </Link>
      )}
    </div>
  )
}

export function Dialog({ open, title, onClose, children, describedBy }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (open && !el.open) {
      el.showModal()
      el.querySelector('[data-autofocus]')?.focus()
    }
    if (!open && el.open) el.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label={title}
      aria-describedby={describedBy}
      role={describedBy ? 'alertdialog' : undefined}
      className="w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-0 text-stone-900 shadow-xl backdrop:bg-stone-950/50 dark:bg-stone-900 dark:text-stone-100"
    >
      {open && (
        <div className="flex max-h-[90dvh] flex-col p-5 sm:p-6">
          <h2 className="h2">{title}</h2>
          <div className="-m-1 mt-2 flex min-h-0 flex-col overflow-y-auto p-1">{children}</div>
        </div>
      )}
    </dialog>
  )
}

export function Confirm({ open, title, children, confirmLabel, onConfirm, onClose }) {
  const id = useId()
  return (
    <Dialog open={open} title={title} onClose={onClose} describedBy={id}>
      <p id={id} className="muted">{children}</p>
      <div className="mt-5 flex flex-wrap justify-end gap-2 p-1">
        <button type="button" className="btn-secondary" onClick={onClose}>
          取消
        </button>
        <button
          type="button"
          className="btn-danger"
          onClick={() => {
            onConfirm()
            onClose()
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </Dialog>
  )
}

export function Toggle({ label, hint, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-2">
      <span>
        <span className="block font-medium">{label}</span>
        {hint && <span className="muted block text-sm">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span data-switch className="relative h-7 w-12 shrink-0 rounded-full bg-stone-500 transition after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:bg-primary-600 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-primary-500 peer-focus-visible:ring-offset-2 dark:bg-stone-500 dark:peer-checked:bg-primary-500" />
    </label>
  )
}
