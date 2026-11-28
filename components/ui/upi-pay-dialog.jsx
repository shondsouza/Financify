'use client'

import { useEffect, useState } from 'react'
import { CheckCircle2, Copy, IndianRupee, Loader2, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { upiUrl } from '@/lib/integrationsClient'

// Pay a team leader with any UPI app: scan the QR on desktop or tap "Open UPI app" on a phone.
// Nothing is charged by Financify; the admin then marks the assignment as paid.
export function UpiPayDialog({ open, onOpenChange, payee, amount, note, onMarkPaid }) {
  const [qr, setQr] = useState('')
  const [copied, setCopied] = useState(false)
  const [marking, setMarking] = useState(false)
  const [payAmount, setPayAmount] = useState('')

  useEffect(() => {
    if (!open) return
    const n = Number(amount)
    setPayAmount(Number.isFinite(n) && n > 0 ? String(n) : '')
  }, [open, amount])

  const numeric = Number(payAmount)
  const valid = payAmount !== '' && Number.isFinite(numeric) && numeric > 0
  const link = payee?.upi && valid ? upiUrl({ vpa: payee.upi, name: payee.name, amount: numeric, note }) : ''

  useEffect(() => {
    let alive = true
    if (!open || !link) {
      setQr('')
      return
    }
    setQr('')
    import('qrcode')
      .then((QR) => QR.toDataURL(link, { margin: 1, width: 240, errorCorrectionLevel: 'M' }))
      .then((url) => alive && setQr(url))
      .catch(() => alive && setQr(''))
    return () => {
      alive = false
    }
  }, [open, link])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(payee.upi)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch (e) {
      setCopied(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="lg-scroll max-h-[92vh] max-w-sm overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Pay {payee?.name}</DialogTitle>
          <DialogDescription>{note}</DialogDescription>
        </DialogHeader>

        <div className="text-center">
          <p className="text-3xl font-bold tracking-tight tabular-nums">
            {valid ? `₹${numeric.toLocaleString('en-IN', { maximumFractionDigits: 2 })}` : '₹—'}
          </p>
          <label htmlFor="pay-amount" className="mx-auto mt-3 block w-full max-w-[240px] text-left">
            <span className="pl-1 text-xs font-medium text-muted-foreground">Amount</span>
            <span className="mt-1.5 flex h-11 items-center rounded-2xl border border-border bg-card px-3 focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/15">
              <IndianRupee className="h-4 w-4 shrink-0 text-muted-foreground" />
              <input
                id="pay-amount"
                aria-label="Amount"
                type="number"
                min="1"
                step="0.01"
                inputMode="decimal"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="ml-2 w-full bg-transparent text-base font-semibold tabular-nums outline-none"
              />
            </span>
            {payAmount !== '' && !valid && (
              <span className="mt-1.5 block pl-1 text-xs font-medium text-rose-600 dark:text-rose-400">Enter an amount greater than 0</span>
            )}
          </label>
          {payee?.upi ? (
            <>
              <div className="mx-auto mt-4 grid h-[240px] w-[240px] place-items-center rounded-2xl border border-border bg-white p-2">
                {qr ? <img src={qr} alt="UPI QR code" className="h-full w-full" /> : valid ? <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /> : null}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">Scan with GPay, PhonePe, Paytm or any UPI app</p>
              <button type="button" onClick={copy} className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-muted px-2.5 py-1 font-mono text-xs hover:bg-muted/70">
                {copied ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />} {payee.upi}
              </button>
            </>
          ) : (
            <p className="mx-auto mt-4 max-w-[240px] rounded-2xl border border-border bg-surface px-3 py-3 text-sm text-muted-foreground">
              This team leader has no UPI ID yet, so there is no QR to scan. They can add one in Settings.
            </p>
          )}
        </div>

        <div className="grid gap-2 pt-2">
          {link && (
            <Button asChild variant="outline" className="sm:hidden">
              <a href={link}>
                <Smartphone className="h-4 w-4" /> Open UPI app
              </a>
            </Button>
          )}
          <Button
            onClick={async () => {
              setMarking(true)
              try {
                await onMarkPaid?.()
                onOpenChange(false)
              } finally {
                setMarking(false)
              }
            }}
            disabled={marking}
          >
            {marking ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            I've paid — mark as paid
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
