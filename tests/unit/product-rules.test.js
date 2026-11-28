// Guards the product rules: Financify is free and open source, with no payments, plans or trials.
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { FAQS } from '@/lib/faqs'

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

  it('FAQ answers do not send people to a payment checkout', () => {
    for (const faq of FAQS) expect(`${faq.q} ${faq.a}`).not.toMatch(/razorpay/i)
    // Financify is free for now: the FAQ says so, and nothing mentions a trial or paid plan
    expect(FAQS.find((f) => f.q === 'Is Financify free?').a).toMatch(/free and open source/i)
    for (const faq of FAQS) expect(`${faq.q} ${faq.a}`).not.toMatch(/trial|Financify Pro|Free plan|subscribe/i)
  })
})

describe('free and open source', () => {
  const ROOT_FILE = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')
  it('ships an MIT licence and says so in package.json', () => {
    expect(ROOT_FILE('LICENSE')).toMatch(/^MIT License/)
    expect(JSON.parse(ROOT_FILE('package.json')).license).toBe('MIT')
  })
  it('has no plan, billing or trial code left in the app', () => {
    for (const gone of ['lib/plans.js', 'lib/billingClient.js', 'components/ui/billing.jsx']) {
      expect(fs.existsSync(path.join(ROOT, gone))).toBe(false)
    }
    const hits = []
    for (const file of filesUnder(ROOT)) {
      if (!/\.(js|jsx)$/.test(file)) continue
      if (/usePlan|ProBadge|requirePro|my_billing|PLAN_LIMIT|TRIAL_DAYS/.test(fs.readFileSync(file, 'utf8'))) hits.push(path.relative(ROOT, file))
    }
    expect(hits).toEqual([])
  })
})
