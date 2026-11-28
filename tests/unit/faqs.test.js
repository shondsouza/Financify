// FAQ answers stay aligned with the product: free and open source, real wage rules.
import { describe, expect, it } from 'vitest'
import { FAQS } from '@/lib/faqs'

const answer = (q) => FAQS.find((f) => f.q === q).a

describe('landing FAQ', () => {
  it('says Financify is free, with the real wage rules and payment flow', () => {
    expect(answer('Is Financify free?')).toMatch(/free and open source/i)
    expect(answer('Is Financify free?')).toMatch(/no limits/i)
    expect(answer('Does Financify pay my staff for me?')).toContain('never holds or moves your money')
    expect(answer('How are wages calculated?')).toContain('₹350')
    expect(answer('How are wages calculated?')).toContain('₹50')
    for (const f of FAQS) expect(`${f.q} ${f.a}`).not.toMatch(/trial|Free plan|Financify Pro|paid plans/i)
  })

  it('keeps answers as plain text for structured data', () => {
    for (const f of FAQS) {
      expect(f.a).not.toMatch(/<[^>]+>/)
      expect(f.q.length).toBeGreaterThan(0)
    }
  })
})
