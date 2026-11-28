// Plans shown on the landing page and the Billing page. Limits here must match
// public.plan_limits() in the database (db/billing_migration.sql).
export const TRIAL_DAYS = 14

// Paid plans are switched off for now: every business gets everything, and the Billing
// page, Pro badges and upgrade prompts are hidden. Set NEXT_PUBLIC_BILLING_ENABLED=true
// (and public.billing_enabled() in the database) to bring plans back.
export const BILLING_ENABLED = process.env.NEXT_PUBLIC_BILLING_ENABLED === 'true'

export const PLANS = [
  {
    id: 'free',
    name: 'Free',
    price: { monthly: 0, yearly: 0 },
    limits: { teamLeaders: 3, admins: 1, eventsPerMonth: 10 },
    features: [
      'Up to 3 team leaders · 1 admin',
      '10 new events a month',
      'Event replies, assignments & time tracking',
      'Automatic wage calculation',
      'Calendar page + Apple / Outlook calendar link',
      'Email & Telegram alerts, WhatsApp sharing',
      'Team chat · CSV export',
    ],
  },
  {
    id: 'pro',
    name: 'Financify Pro',
    price: { monthly: 499, yearly: 4999 },
    regular: { monthly: 799, yearly: 7990 },
    featured: true,
    limits: { teamLeaders: 25, admins: 3, eventsPerMonth: null },
    features: [
      'Up to 25 team leaders · 3 admins',
      'Unlimited events',
      'Everything in Free',
      'Google Calendar auto-sync',
      'Export wages to Google Sheets',
      'PDF wage slips & invoices',
      'Pay wages by UPI (QR + mark as paid)',
      'Monthly PDF report · custom wage rules',
    ],
  },
  {
    id: 'business',
    name: 'Financify Business',
    blurb: 'For large teams and multiple admins.',
    price: { monthly: 1499, yearly: 14999 },
    regular: { monthly: 1999, yearly: 19990 },
    limits: { teamLeaders: null, admins: null, eventsPerMonth: null },
    features: [
      'Unlimited team leaders & admins',
      'Everything in Pro',
      'Priority WhatsApp support',
    ],
  },
]

export const planById = (id) => PLANS.find((p) => p.id === id) || PLANS[0]
export const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`
// yearly price shown per month, for comparison
export const perMonth = (plan, interval) => (interval === 'yearly' ? Math.round(plan.price.yearly / 12) : plan.price.monthly)
export const isPlanLimitError = (msg) => /PLAN_LIMIT|Pro feature|Upgrade in Billing/i.test(String(msg || ''))
export const cleanPlanError = (msg) => String(msg || '').replace(/^.*?PLAN_LIMIT:\s*/, '')
