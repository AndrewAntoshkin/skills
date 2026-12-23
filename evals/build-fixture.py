#!/usr/bin/env python3
"""Generate the eval fixture: a small invoicing app with its own design system.

usage: build-fixture.py <new-directory>
The defects in the app are planted on purpose.
"""
import pathlib, subprocess, sys, textwrap

ROOT = pathlib.Path(sys.argv[1]).resolve()


def w(path, body):
    p = ROOT / path
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(textwrap.dedent(body).lstrip("\n"))


w("package.json", """
{
  "name": "ledgerly",
  "private": true,
  "type": "module",
  "scripts": { "dev": "vite", "build": "vite build", "typecheck": "tsc --noEmit" },
  "dependencies": { "react": "^18.3.1", "react-dom": "^18.3.1" },
  "devDependencies": { "typescript": "^5.6.0", "vite": "^6.0.0", "@types/react": "^18.3.0", "@types/react-dom": "^18.3.0" }
}
""")
w("tsconfig.json", """
{
  "compilerOptions": { "target": "ES2022", "lib": ["ES2022", "DOM"], "module": "ESNext", "moduleResolution": "Bundler", "jsx": "react-jsx", "strict": true, "noEmit": true, "skipLibCheck": true, "types": ["vite/client"] },
  "include": ["src"]
}
""")
w(".gitignore", "node_modules\ndist\n")
w("index.html", """
<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>Ledgerly</title></head>
  <body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body>
</html>
""")
w("src/main.tsx", """
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './ds/ds.css'
import { Invoices } from './pages/Invoices'

createRoot(document.getElementById('root')!).render(<Invoices />)
""")
w("src/styles/tokens.css", """
:root {
  /* primitives: do not use in product code */
  --blue-600: #2563eb;
  --blue-700: #1d4ed8;
  --red-600: #dc2626;
  --gray-0: #ffffff;
  --gray-50: #f9fafb;
  --gray-200: #e5e7eb;
  --gray-600: #4b5563;
  --gray-900: #111827;

  /* semantic */
  --color-action: var(--blue-600);
  --color-action-hover: var(--blue-700);
  --color-on-action: var(--gray-0);
  --color-danger: var(--red-600);
  --color-surface: var(--gray-0);
  --color-page: var(--gray-50);
  --color-border: var(--gray-200);
  --color-text: var(--gray-900);
  --color-text-muted: var(--gray-600);
  --color-focus: var(--blue-600);

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --radius-sm: 4px;
  --radius-md: 8px;
  --font-size-sm: 14px;
  --font-size-md: 16px;
  --font-size-lg: 24px;
}

[data-theme='dark'] {
  --color-surface: #1f2937;
  --color-page: #111827;
  --color-border: #374151;
  --color-text: #f9fafb;
  --color-text-muted: #d1d5db;
}
""")
w("src/ds/ds.css", """
.ds-button { font: inherit; font-size: var(--font-size-sm); border-radius: var(--radius-md); border: 1px solid transparent; cursor: pointer; padding: var(--space-2) var(--space-4); }
.ds-button--sm { padding: var(--space-1) var(--space-3); }
.ds-button--primary { background: var(--color-action); color: var(--color-on-action); }
.ds-button--primary:hover:not(:disabled) { background: var(--color-action-hover); }
.ds-button--secondary { background: var(--color-surface); color: var(--color-text); border-color: var(--color-border); }
.ds-button--danger { background: var(--color-danger); color: var(--color-on-action); }
.ds-button:disabled { opacity: 0.5; cursor: not-allowed; }
.ds-button:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
.ds-field { display: flex; flex-direction: column; gap: var(--space-1); font-size: var(--font-size-sm); }
.ds-field input { font: inherit; font-size: var(--font-size-md); padding: var(--space-2); border: 1px solid var(--color-border); border-radius: var(--radius-sm); }
.ds-field__error { color: var(--color-danger); }
.ds-backdrop { position: fixed; inset: 0; background: rgb(17 24 39 / 0.5); display: grid; place-items: center; }
.ds-modal { background: var(--color-surface); color: var(--color-text); border-radius: var(--radius-md); padding: var(--space-6); width: min(420px, calc(100vw - 32px)); }
""")
w("src/ds/Button.tsx", """
import type { ButtonHTMLAttributes } from 'react'

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger'
  size?: 'sm' | 'md'
  loading?: boolean
}

export function Button({ variant = 'secondary', size = 'md', loading = false, disabled, type = 'button', className = '', children, ...rest }: ButtonProps) {
  return (
    <button {...rest} type={type} disabled={disabled || loading} aria-busy={loading || undefined} className={`ds-button ds-button--${variant} ds-button--${size} ${className}`}>
      {loading ? 'Working…' : children}
    </button>
  )
}
""")
w("src/ds/Input.tsx", """
import { useId, type InputHTMLAttributes } from 'react'

export type InputProps = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }

export function Input({ label, error, id, ...rest }: InputProps) {
  const generated = useId()
  const inputId = id ?? generated
  return (
    <div className="ds-field">
      <label htmlFor={inputId}>{label}</label>
      <input {...rest} id={inputId} aria-invalid={error ? true : undefined} aria-describedby={error ? `${inputId}-error` : undefined} />
      {error && <span id={`${inputId}-error`} className="ds-field__error">{error}</span>}
    </div>
  )
}
""")
w("src/ds/Modal.tsx", """
import { useEffect, useRef, type ReactNode } from 'react'

export type ModalProps = {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}

export function Modal({ open, title, onClose, children }: ModalProps) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const trigger = document.activeElement as HTMLElement | null
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      trigger?.focus()
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="ds-backdrop" onClick={onClose}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="ds-modal" onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  )
}
""")
w("src/ds/index.ts", """
export { Button, type ButtonProps } from './Button'
export { Input, type InputProps } from './Input'
export { Modal, type ModalProps } from './Modal'
""")
w("src/components/PrimaryButton.tsx", """
import type { ButtonHTMLAttributes } from 'react'
import './PrimaryButton.css'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { fullWidth?: boolean; isBusy?: boolean }

export function PrimaryButton({ fullWidth, isBusy, children, ...rest }: Props) {
  return (
    <button {...rest} className={fullWidth ? 'primary-btn primary-btn--full' : 'primary-btn'} disabled={rest.disabled || isBusy}>
      {isBusy ? 'Saving…' : children}
    </button>
  )
}
""")
w("src/components/PrimaryButton.css", """
.primary-btn { font: inherit; font-size: 14px; background: #2563eb; color: #fff; border: 0; border-radius: 8px; padding: 8px 16px; cursor: pointer; }
.primary-btn--full { width: 100%; }
""")
w("src/components/InvoiceForm.tsx", """
import { useState, type FormEvent } from 'react'
import { PrimaryButton } from './PrimaryButton'
import { Input } from '../ds'

export function InvoiceForm({ onCreate }: { onCreate: (customer: string, amount: number) => Promise<void> }) {
  const [customer, setCustomer] = useState('')
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    await onCreate(customer, Number(amount))
    setBusy(false)
    setCustomer('')
    setAmount('')
  }

  return (
    <form className="invoice-form" onSubmit={submit}>
      <Input label="Customer" value={customer} onChange={(e) => setCustomer(e.target.value)} required />
      <Input label="Amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} required />
      <PrimaryButton fullWidth isBusy={busy}>Create invoice</PrimaryButton>
    </form>
  )
}
""")
w("src/pages/Invoices.tsx", """
import { useEffect, useState } from 'react'
import { InvoiceForm } from '../components/InvoiceForm'
import { PrimaryButton } from '../components/PrimaryButton'
import './Invoices.css'

type Invoice = { id: number; customer: string; amount: number; status: 'paid' | 'overdue' }

const SEED: Invoice[] = [
  { id: 1041, customer: 'Northwind Traders', amount: 1200, status: 'paid' },
  { id: 1042, customer: 'Donaudampfschifffahrtsgesellschaftskapitaensmuetze GmbH', amount: 98765432.1, status: 'overdue' },
]

function fetchInvoices(): Promise<Invoice[]> {
  return new Promise((resolve) => setTimeout(() => resolve(SEED), 300))
}

export function Invoices() {
  const [items, setItems] = useState<Invoice[]>([])

  useEffect(() => {
    fetchInvoices().then(setItems)
  }, [])

  async function create(customer: string, amount: number) {
    setItems((list) => [...list, { id: 1042 + list.length, customer, amount, status: 'paid' }])
  }

  return (
    <main className="page">
      <header className="page__header">
        <svg width="24" height="24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#ff5a1f" /></svg>
        <h1>Invoices</h1>
        <PrimaryButton onClick={() => window.print()}>Export</PrimaryButton>
      </header>
      <p className="page__hint">Overdue invoices are highlighted.</p>
      <section className="card">
        <table className="table">
          <thead>
            <tr><th>No.</th><th>Customer</th><th>Amount</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id}>
                <td>#{i.id}</td>
                <td>{i.customer}</td>
                <td>{i.amount.toLocaleString('en-US')}</td>
                <td className={i.status === 'overdue' ? 'status status--overdue' : 'status'}>●</td>
                <td><button className="icon-btn" onClick={() => setItems((l) => l.filter((x) => x.id !== i.id))}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="card">
        <InvoiceForm onCreate={create} />
      </section>
    </main>
  )
}
""")
w("src/pages/Invoices.css", """
body { margin: 0; font-family: system-ui, sans-serif; background: #f9fafb; color: #111827; }
.page { max-width: 960px; margin: 0 auto; padding: 24px 16px; }
.page__header { display: flex; align-items: center; gap: 12px; }
.page__header h1 { font-size: 24px; flex: 1; }
.page__hint { color: #9ca3af; font-size: 14px; margin: 0 0 13px; }
.card { background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; margin-bottom: 16px; }
.table { width: 100%; min-width: 720px; border-collapse: collapse; }
.table td, .table th { text-align: left; padding: 8px 12px; border-bottom: 1px solid #e5e7eb; }
.status { color: #4b5563; }
.status--overdue { color: #dc2626; }
.icon-btn { width: 20px; height: 20px; border: 0; background: transparent; cursor: pointer; color: #4b5563; }
.invoice-form { display: flex; flex-direction: column; gap: 12px; }
.invoice-form input:focus { outline: none; box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12); }
""")


def git(*a):
    subprocess.run(["git", "-C", str(ROOT), *a], check=True, capture_output=True)


git("init", "-q", "-b", "main")
git("add", "-A")
git("-c", "user.email=e@x", "-c", "user.name=eval", "commit", "-qm", "Invoices screen")

# feature branch used by the review task
git("checkout", "-qb", "feature/archive-invoice")
w("src/components/ArchiveDialog.tsx", """
import './ArchiveDialog.css'

export function ArchiveDialog({ id, onDone }: { id: number; onDone: () => void }) {
  async function archive() {
    await fetch(`/api/invoices/${id}/archive`, { method: 'POST' })
    onDone()
  }

  return (
    <div className="archive-backdrop">
      <div className="archive">
        <button className="archive__close" onClick={onDone}>×</button>
        <h2>Archive invoice #{id}?</h2>
        <p style={{ color: '#6b7280', marginTop: 8 }}>You can restore it later from Settings.</p>
        <button className="archive__confirm" onClick={archive}>Archive</button>
      </div>
    </div>
  )
}
""")
w("src/components/ArchiveDialog.css", """
.archive-backdrop { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.4); display: grid; place-items: center; }
.archive { background: #fff; border-radius: 10px; padding: 20px; width: 420px; animation: pop 600ms ease-in; }
.archive__close { border: 0; background: none; }
.archive__confirm { background: var(--color-action); color: var(--color-on-action); border: 0; border-radius: var(--radius-md); padding: var(--space-2) var(--space-4); }
.archive__confirm:focus { outline: none; }
@keyframes pop { from { transform: scale(0); } to { transform: scale(1); } }
""")
p = ROOT / "src/pages/Invoices.tsx"
s = p.read_text()
s = s.replace("import { useEffect, useState } from 'react'\n", "import { useEffect, useState } from 'react'\nimport { ArchiveDialog } from '../components/ArchiveDialog'\n")
s = s.replace("  const [items, setItems] = useState<Invoice[]>([])\n", "  const [items, setItems] = useState<Invoice[]>([])\n  const [archiving, setArchiving] = useState<number | null>(null)\n")
s = s.replace("                <td><button className=\"icon-btn\"", "                <td><button className=\"icon-btn\" onClick={() => setArchiving(i.id)}>▣</button></td>\n                <td><button className=\"icon-btn\"")
s = s.replace("    </main>", "      {archiving !== null && <ArchiveDialog id={archiving} onDone={() => setArchiving(null)} />}\n    </main>")
p.write_text(s)
git("add", "-A")
git("-c", "user.email=e@x", "-c", "user.name=eval", "commit", "-qm", "Add archive action")
git("checkout", "-q", "main")
