// Landing page FAQ. Also used for FAQPage structured data (JSON-LD), so keep answers plain text.
// Limits and plan names come from lib/plans.js so this stays in step with Billing.
import { PLANS, TRIAL_DAYS } from './plans'

const free = PLANS.find((p) => p.id === 'free')
const pro = PLANS.find((p) => p.id === 'pro')
const business = PLANS.find((p) => p.id === 'business')

export const FAQS = [
  {
    q: 'What is Financify?',
    a: 'Financify runs the staffing side of event businesses such as weddings, catering, conferences and hotel services. You post an event, team leaders reply with how many staff they can bring, you assign them, they log hours, and wages are worked out for you. Calendars, alerts and chat are included. Paying wages by UPI is on the paid plans.',
  },
  {
    q: 'Do my team leaders have to pay?',
    a: 'No. Only the business pays. Team leaders always use Financify for free.',
  },
  {
    q: 'Do team leaders need to install an app?',
    a: 'No. Financify works in the browser on any phone or computer. You invite them by email. The invite lasts 7 days. The first time they join they set a password, or they sign in with Google using that same email.',
  },
  {
    q: 'How does the free trial work?',
    a: `Every new business gets ${TRIAL_DAYS} days of ${pro.name} free, with no card needed. When the trial ends you stay on the Free plan unless you choose to subscribe. Nothing you created is deleted.`,
  },
  {
    q: 'What happens if I go over the Free plan limits?',
    a: `Everything you already have stays: people, events, hours and wage records. Free stops at ${free.limits.teamLeaders} team leaders, ${free.limits.admins} admin and ${free.limits.eventsPerMonth} new events a month. Invites still waiting for a reply count toward the people limits. Deactivating someone frees their spot. Nothing is deleted.`,
  },
  {
    q: 'How do I pay, and can I cancel any time?',
    a: 'Financify does not take a subscription payment. A new business gets a free Pro trial, then stays on Free. Team leaders never pay. When you pay a team leader, that happens in your own UPI app.',
  },
  {
    q: 'How are wages calculated?',
    a: `By default, ₹350 for a standard 7-hour shift plus ₹50 for every overtime hour, plus any team leader commission. Hours come from the entry and exit times logged for each shift. On ${pro.name} and ${business.name} you can set your own base pay, shift length and overtime rate.`,
  },
  {
    q: 'Can I run more than one business, or can a team leader work for several?',
    a: 'Yes to both. One login can own or belong to several businesses and switch between them from the sidebar. Each business has its own events, team and plan. A team leader invited by several businesses chooses which ones to join.',
  },
  {
    q: 'Does Financify pay my staff for me?',
    a: `Not directly. On ${pro.name} and ${business.name} you pay each team leader from your own UPI app by scanning a QR code or tapping a link, then mark it as paid in Financify. Financify never holds or moves your money.`,
  },
  {
    q: 'Is my data safe?',
    a: 'Your data is stored in a secure database, and each business can only see its own records. We never sell your data. Google Calendar, Telegram and the other connections stay off until you turn them on.',
    link: { href: '/privacy', label: 'Read our privacy policy' },
  },
]
