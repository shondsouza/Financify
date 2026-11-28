// Guards the product rules that must stay true after the payment checkout was removed.
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { FAQS } from '@/lib/faqs'
import { BILLING_ENABLED, PLANS, TRIAL_DAYS } from '@/lib/plans'

const ROOT = path.resolve(__dirname, '../..')
const SKIP = new Set(['node_modules', '.next', '.next-prod', '.next-seo', '.git', 'db', 'tests'])

function filesUnder(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    if (SKIP.has(name) || name.startsWith('test-results') || name === 'playwright-report' || name === '.playwright-mcp') continue
    const full = path.join(dir, name)
    const stat = fs.statSync(full)
    if (stat.isDirectory()) filesUnder(full, out)
    else if (/\.(js|jsx|md)$/.test(name)) out.push(full)
  }
  return out
}

describe('no Razorpay in the app', () => {
  it('app source never mentions Razorpay', () => {
    const hits = []
    for (const file of filesUnder(ROOT)) {
      const text = fs.readFileSync(file, 'utf8')
      if (/razorpay/i.test(text)) hits.push(path.relative(ROOT, file))
    }
    expect(hits).toEqual([])
  })

  it('does not offer a Razorpay payout on any plan', () => {
    for (const plan of PLANS) {
      const text = [...(plan.features || []), ...(plan.soon || [])].join(' ')
      expect(text).not.toMatch(/razorpay/i)
    }
  })

  it('FAQ answers do not send people to a payment checkout', () => {
    for (const faq of FAQS) expect(`${faq.q} ${faq.a}`).not.toMatch(/razorpay/i)
    // Financify is free for now: the FAQ says so, and nothing mentions a trial or paid plan
    expect(FAQS.find((f) => f.q === 'Is Financify free?').a).toMatch(/free right now/i)
    for (const faq of FAQS) expect(`${faq.q} ${faq.a}`).not.toMatch(/trial|Financify Pro|Free plan|subscribe/i)
  })
})

describe('plan catalogue', () => {
  it('keeps the trial at 14 days and the three plan ids', () => {
    expect(TRIAL_DAYS).toBe(14)
    expect(PLANS.map((p) => p.id)).toEqual(['free', 'pro', 'business'])
  })
})

describe('billing switch', () => {
  it('is off unless NEXT_PUBLIC_BILLING_ENABLED=true', () => {
    expect(BILLING_ENABLED).toBe(process.env.NEXT_PUBLIC_BILLING_ENABLED === 'true')
  })
})
