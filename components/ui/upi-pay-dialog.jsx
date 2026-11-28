'use client'

import { useEffect, useState } from 'react'
import { CheckCircle2, Copy, Loader2, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { upiUrl } from '@/lib/integrationsClient'

// Pay a team leader with any UPI app: scan the QR on desktop or tap "Open UPI app" on a phone.
// Nothing is charged by Financify; the admin then marks the assignment as paid.
export function UpiPayDialog({ open, onOpenChange, payee, amount, note, onMarkPaid }) {
  const [qr, setQr] = useState('')
  const [copied, setCopied] = useState(false)
  const [marking, setMarking] = useState(false)
  const link = payee?.upi ? upiUrl({ vpa: payee.upi, name: payee.name, amount, note }) : ''

  useEffect(() => {
    let alive = true
    if (!open || !link) return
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
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Pay {payee?.name}</DialogTitle>
          <DialogDescription>{note}</DialogDescription>
        </DialogHeader>

        <div className="text-center">
          <p className="text-3xl font-bold tracking-tight">₹{Number(amount || 0).toLocaleString('en-IN')}</p>
          <div className="mx-auto mt-4 grid h-[240px] w-[240px] place-items-center rounded-2xl border border-border bg-white p-2">
            {qr ? <img src={qr} alt="UPI QR code" className="h-full w-full" /> : <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Scan with GPay, PhonePe, Paytm or any UPI app</p>
          <button onClick={copy} className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-muted px-2.5 py-1 font-mono text-xs hover:bg-muted/70">
            {copied ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />} {payee?.upi}
          </button>
        </div>

        <div className="grid gap-2 pt-2">
          <Button asChild variant="outline" className="sm:hidden">
            <a href={link}>
              <Smartphone className="h-4 w-4" /> Open UPI app
            </a>
          </Button>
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
