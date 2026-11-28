// Plan limits stay in step with the database. Subscription checkout is not part of the app.
import { describe, expect, it } from 'vitest'
import { PLANS, cleanPlanError, isPlanLimitError, perMonth, planById } from '@/lib/plans'

describe('plans shown in the app', () => {
  it('match the database limits', () => {
    expect(planById('free').limits).toEqual({ teamLeaders: 3, admins: 1, eventsPerMonth: 10 })
    expect(planById('pro').limits).toEqual({ teamLeaders: 25, admins: 3, eventsPerMonth: null })
    expect(planById('business').limits.teamLeaders).toBeNull()
  })
  it('yearly costs about 10 months (2 months free) and is cheaper per month', () => {
    for (const p of PLANS.filter((x) => x.id !== 'free')) {
      expect(Math.abs(p.price.yearly - p.price.monthly * 10)).toBeLessThanOrEqual(10)
      expect(perMonth(p, 'yearly')).toBeLessThan(p.price.monthly)
    }
  })
  it('recognises and cleans plan-limit errors', () => {
    const raw = 'PLAN_LIMIT: The Free plan allows 3 team leaders. Upgrade in Billing to add more.'
    expect(isPlanLimitError(raw)).toBe(true)
    expect(cleanPlanError(raw)).toBe('The Free plan allows 3 team leaders. Upgrade in Billing to add more.')
    expect(isPlanLimitError('Network error')).toBe(false)
  })
})
