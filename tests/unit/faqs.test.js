// FAQ answers stay aligned with plans, the trial and the wage rules.
import { describe, expect, it } from 'vitest'
import { FAQS } from '@/lib/faqs'
import { PLANS, TRIAL_DAYS } from '@/lib/plans'

const answer = (q) => FAQS.find((f) => f.q === q).a
const free = PLANS.find((p) => p.id === 'free')
const pro = PLANS.find((p) => p.id === 'pro')
const business = PLANS.find((p) => p.id === 'business')

describe('landing FAQ', () => {
  it('describes the trial, Free limits and paid plans the way the app works', () => {
    expect(answer('How does the free trial work?')).toContain(`${TRIAL_DAYS} days`)
    expect(answer('How does the free trial work?')).toContain('no card')
    expect(answer('How does the free trial work?')).toContain('Free plan')

    const limits = answer('What happens if I go over the Free plan limits?')
    expect(limits).toContain(String(free.limits.teamLeaders))
    expect(limits).toContain(String(free.limits.admins))
    expect(limits).toContain(String(free.limits.eventsPerMonth))
    expect(limits).toContain('Nothing is deleted')

    for (const q of ['How are wages calculated?', 'Does Financify pay my staff for me?']) {
      expect(answer(q)).toContain(pro.name)
      expect(answer(q)).toContain(business.name)
    }
    expect(answer('Does Financify pay my staff for me?')).toContain('never holds or moves your money')
    expect(answer('How are wages calculated?')).toContain('₹350')
    expect(answer('How are wages calculated?')).toContain('₹50')
  })

  it('keeps answers as plain text for structured data', () => {
    for (const f of FAQS) {
      expect(f.a).not.toMatch(/<[^>]+>/)
      expect(f.q.length).toBeGreaterThan(0)
    }
  })
})
