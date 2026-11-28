// Terms of Use for the whole Financify service: businesses and roles, events, calendar,
// hours, wages, exports, UPI records, chat, alerts, integrations, plans and
// account deletion. Plan limits are read from lib/plans.js so they stay in step
// with the app.
// NOTE for the owner: a plain-language starting point, not legal advice. Have a lawyer
// review it (especially billing, disclaimers, liability and governing law) before
// relying on it, and set NEXT_PUBLIC_SUPPORT_EMAIL so people have a way to reach you.
import Link from 'next/link'
import { PLANS, TRIAL_DAYS } from '@/lib/plans'

export const metadata = {
  title: 'Terms of Use',
  description: 'The rules for using Financify: accounts, businesses, wages, plans and billing, integrations, chat and your data.',
  alternates: { canonical: '/terms' },
}

const LAST_UPDATED = '28 November 2026'
const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || ''

const free = PLANS.find((p) => p.id === 'free')
const pro = PLANS.find((p) => p.id === 'pro')
const business = PLANS.find((p) => p.id === 'business')

const SECTIONS = [
  { id: 'acceptance', title: 'Accepting these terms' },
  { id: 'includes', title: 'What Financify includes' },
  { id: 'who', title: 'Who can use Financify' },
  { id: 'accounts', title: 'Your account and its security' },
  { id: 'businesses', title: 'Businesses, roles and invitations' },
  { id: 'data', title: 'Your data and content' },
  { id: 'wages', title: 'Hours, wages and payments' },
  { id: 'billing', title: 'Plans, trials and billing' },
  { id: 'integrations', title: 'Connected apps' },
  { id: 'chat', title: 'Chat and acceptable use' },
  { id: 'privacy', title: 'Privacy and security' },
  { id: 'deletion', title: 'Leaving a business and deleting your account' },
  { id: 'service', title: 'Changes and availability' },
  { id: 'disclaimers', title: 'Disclaimers' },
  { id: 'liability', title: 'Limitation of liability' },
  { id: 'termination', title: 'Suspension and termination' },
  { id: 'changes', title: 'Changes to these terms' },
  { id: 'law', title: 'Governing law' },
  { id: 'contact', title: 'Contact us' },
]

function Section({ id, n, title, children }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-border pt-8 first:border-t-0 first:pt-0">
      <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
        <span className="mr-2 text-muted-foreground">{n}.</span>
        {title}
      </h2>
      <div className="mt-4 space-y-3 text-[15px] leading-7 text-slate-600 dark:text-slate-300 [&_li]:pl-1 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  )
}

export default function TermsPage() {
  const n = (id) => SECTIONS.findIndex((s) => s.id === id) + 1
  const S = ({ id, children }) => <Section id={id} n={n(id)} title={SECTIONS[n(id) - 1].title}>{children}</Section>

  return (
    <div id="top" className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight">
            <img src="/logo/logo.png" alt="" className="h-8 w-8 object-contain" />
            Financify
          </Link>
          <Link href="/" className="rounded-xl border border-border px-3.5 py-2 text-sm font-medium transition hover:bg-muted">
            Back to Financify
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6 sm:pt-14">
        <div className="max-w-3xl">
          <span className="inline-block rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">Legal</span>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">Terms of Use</h1>
          <p className="mt-3 text-sm text-muted-foreground">Last updated: {LAST_UPDATED}</p>
          <p className="mt-6 text-[15px] leading-7 text-slate-600 dark:text-slate-300">
            Financify is staff scheduling, time tracking and wage software for event and service businesses
            such as weddings, catering, conferences and hotels. These terms cover the whole service: the public
            website and everything in the signed-in app, for every business you create or join. They explain what
            you can expect from us and what we expect from you. We've tried to keep them short and in plain language.
          </p>
          <div className="mt-6 rounded-2xl border border-brand/20 bg-brand/5 p-4 text-sm leading-6">
            <p className="font-semibold">The short version</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-600 dark:text-slate-300">
              <li>These terms apply to the whole product: events, people, calendars, hours, wages, chat, alerts, exports, billing and connected apps.</li>
              <li>Your business owns its data. We only use it to run Financify for you.</li>
              <li>Team leaders always use Financify for free. Financify does not take a subscription payment.</li>
              <li>Financify works out wages, but it doesn't send money. Check amounts before you pay.</li>
              <li>New businesses get a {TRIAL_DAYS}-day Pro trial with no card, then stay on Free.</li>
              <li>Don't misuse the service or try to reach another business's data. You can leave a business or delete your account from Settings at any time.</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-[240px_minmax(0,1fr)]">
          <nav aria-label="On this page" className="lg:sticky lg:top-24 lg:self-start">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">On this page</p>
            <ol className="mt-3 grid gap-1 text-sm sm:grid-cols-2 lg:grid-cols-1">
              {SECTIONS.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="flex gap-2 rounded-lg px-2 py-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground">
                    <span className="w-5 shrink-0 tabular-nums">{i + 1}.</span>
                    <span>{s.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <article className="min-w-0 max-w-3xl space-y-8">
            <S id="acceptance">
              <p>
                By creating an account, accepting an invitation or otherwise using Financify (the website, the app and
                its connected features, together "the service"), you agree to these terms. If you use Financify for a
                business, you agree to them for that business too, and you confirm you're allowed to do so.
              </p>
              <p>If you don't agree, please don't use the service.</p>
            </S>

            <S id="includes">
              <p>The whole service, depending on your role and your business's plan, includes:</p>
              <ul>
                <li><strong>Businesses and people.</strong> Create a business, invite admins and team leaders, belong to more than one business and switch between them, and deactivate people or leave.</li>
                <li><strong>Events.</strong> Post an event with its client, type, date and time, location, staff needed, budget, expected revenue and notes. Team leaders reply with how many staff they can bring. Admins assign them. Events move through open, assigned, completed and paid.</li>
                <li><strong>Calendar.</strong> An in-app calendar, a private link for Apple, Outlook and other calendars, and, on {pro.name} and {business.name}, Google Calendar sync.</li>
                <li><strong>Hours and wages.</strong> Log entry and exit times, calculate wages and team-leader commission, and export a CSV. On {pro.name} and {business.name}: custom wage rules, Google Sheets export, PDF wage slips and invoices, and a monthly PDF report.</li>
                <li><strong>A payment record.</strong> On {pro.name} and {business.name}, open your own UPI app or a QR code to pay a team leader, then mark the wage as paid in Financify. The money moves in your UPI app, not through us.</li>
                <li><strong>Staying in touch.</strong> Chat with people in the same business, email and Telegram alerts, and opening WhatsApp, Google Maps or a UPI app on your own device with details filled in.</li>
                <li><strong>Your account.</strong> Profile, sign-in and security, notification preferences, appearance, billing and connected apps, in Settings.</li>
              </ul>
              <p>
                The Free plan includes the day-to-day tools with lower limits. {pro.name} and {business.name} add the items marked above.
              </p>
            </S>

            <S id="who">
              <ul>
                <li>You must be at least 18 years old, or old enough to make a binding contract where you live.</li>
                <li>Financify is a tool for businesses and the people who work with them. It isn't meant for personal or household use.</li>
                <li>You can't use Financify if we've suspended your account before, or if the law doesn't allow you to.</li>
              </ul>
            </S>

            <S id="accounts">
              <ul>
                <li>You sign in with your email and a password, or with Google. Give us an email address you control and keep it up to date (you can change it in <strong>Settings → Account</strong>).</li>
                <li>Keep your password and the confirmation codes we email you private. Each login is for one person, so don't share it.</li>
                <li>You're responsible for what happens under your account. Tell us straight away if you think someone else has got in.</li>
                <li>Changing your email or password needs your current password and a code sent to your email. This protects you, so please don't try to get around it.</li>
              </ul>
            </S>

            <S id="businesses">
              <p>Each business has its own events, team, hours, wages, chat, plan and connected apps. One login can own or join several businesses and switch between them. A team leader invited by more than one business chooses which invitations to accept.</p>
              <ul>
                <li><strong>Owners</strong> run the business, including its plan and billing. Owners and admins create events, invite people, assign staff, set wage rules where the plan allows it, record hours and mark wages as paid.</li>
                <li><strong>Admins</strong> do that day-to-day work. They don't replace the owner for billing.</li>
                <li><strong>Team leaders</strong> use Financify for free. They reply to events, see their own assignments, hours and earnings, and chat with people in that business.</li>
                <li>When you invite someone, you confirm you have a real working relationship with them and their permission to use their email address. Invitations expire after 7 days. Nothing is shared with them until they accept, and they can decline.</li>
                <li>Pending invitations count towards the plan's team-leader and admin limits.</li>
                <li>Admins can deactivate a team leader at any time. A deactivated person loses access to that business but keeps their own account.</li>
                <li>The owner is responsible for the business, its plan and the people it lets in.</li>
              </ul>
            </S>

            <S id="data">
              <p>
                "Your content" means what you and your team put into Financify: events and clients, locations,
                staff numbers, replies, assignments, entry and exit times, wage rules and amounts, phone numbers,
                UPI IDs, chat messages, and the spreadsheets, wage slips, invoices and reports generated from those records.
              </p>
              <ul>
                <li><strong>You keep ownership.</strong> Business records (events, assignments, hours and wages) belong to the business that created them.</li>
                <li>You give us permission to store, copy, process and display your content only to run, secure, support and improve the service for you, including sending the alerts and syncs you switch on.</li>
                <li>You confirm you have the right to upload your content and to share your team's details with Financify, including their phone numbers and UPI IDs.</li>
                <li>You can export your data, for example as a CSV or to Google Sheets on plans that include it.</li>
                <li>We don't sell your content and we don't use it for advertising.</li>
              </ul>
            </S>

            <S id="wages">
              <ul>
                <li>Wages are worked out from the hours between the entry and exit times logged for a shift. The standard rules are ₹350 for a 7-hour shift, ₹50 for each overtime hour, plus any team-leader commission. On {pro.name} and {business.name} the business can set its own base pay, shift length and overtime rate. The results are only as accurate as those rules and hours. <strong>Check amounts before you pay.</strong></li>
                <li><strong>Financify is not a bank, payroll provider or payment service, and it never holds or moves your money.</strong> On plans that include it, "Pay by UPI" opens your own UPI app (GPay, PhonePe, Paytm and others) or shows a QR code. The payment happens between you and the recipient through that app. "Mark as paid" is a record in Financify, not a payment. CSV export is available on every plan. PDF wage slips, invoices, the monthly report and Google Sheets export are on {pro.name} and {business.name}.</li>
                <li>Businesses are responsible for paying their people correctly and on time, and for complying with labour, minimum-wage, tax (including TDS and GST where they apply) and record-keeping laws.</li>
                <li>Disagreements about hours or pay are between the business and the team member. Financify's records can help, but we aren't a party to that relationship.</li>
              </ul>
            </S>

            <S id="billing">
              <p>
                Each business is on Free, {pro.name} or {business.name}. Financify does not take a subscription payment:
                no card, UPI AutoPay or netbanking checkout, and no renewal charge.
              </p>
              <ul>
                <li><strong>Free</strong> includes up to {free.limits.teamLeaders} team leaders, {free.limits.admins} admin and {free.limits.eventsPerMonth} new events a month, with the tools listed under "What Financify includes" except the paid-plan items.</li>
                <li><strong>{pro.name}</strong> includes up to {pro.limits.teamLeaders} team leaders, {pro.limits.admins} admins and unlimited events, plus Google Calendar sync, Google Sheets export, PDF wage slips and invoices, UPI wage payments, the monthly PDF report and custom wage rules.</li>
                <li><strong>{business.name}</strong> includes unlimited team leaders, admins and events, and everything in {pro.name}.</li>
                <li><strong>Trial.</strong> Every new business gets a {TRIAL_DAYS}-day free trial of {pro.name}. No card is needed. When it ends, the business moves to the Free plan. Nothing already created is deleted.</li>
                <li><strong>Limits.</strong> Going over a limit, including after a move to Free, blocks new team leaders, admins or events until the business comes back under the limit. Existing people, events, hours and wages stay. We don't delete data because of a limit.</li>
              </ul>
            </S>

            <S id="integrations">
              <p>Connections are optional. Each person connects and disconnects their own from the Integrations page. Google Calendar sync and Google Sheets export need {pro.name} or {business.name}. The other connections are on every plan.</p>
              <ul>
                <li><strong>Google Calendar and Google Sheets.</strong> We ask only for access to calendar events and to files Financify creates. We use it to add, update and remove your Financify events and to export wages. We don't read your other files.</li>
                <li><strong>Apple, Outlook and other calendars.</strong> Your private calendar link shows your events to anyone who has it. Keep it private, and reset it if it leaks.</li>
                <li><strong>Telegram and email alerts</strong> send new-event and assignment notices to the chat or address you connect.</li>
                <li><strong>WhatsApp, Google Maps and UPI apps</strong> open on your device with details already filled in. We don't send anything through them for you.</li>
              </ul>
              <p>Those services are run by other companies under their own terms and privacy policies. We aren't responsible for them, for their availability, or for changes they make that affect an integration.</p>
            </S>

            <S id="chat">
              <p>Chat is for work between people in the same business. Messages are visible to the people in the conversation, and you can delete your own messages.</p>
              <p>When using Financify, including chat, you agree not to:</p>
              <ul>
                <li>break the law, or post anything abusive, harassing, discriminatory, threatening, sexually explicit or misleading;</li>
                <li>send spam, chain messages or advertising to people who didn't ask for it;</li>
                <li>upload malware, or try to probe, scan, overload or break the service or its security;</li>
                <li>try to see or change another business's or person's data, or get around roles, plan limits or confirmation steps;</li>
                <li>scrape the service, copy it, or reverse engineer it except where the law allows;</li>
                <li>pretend to be someone else, or add people to a business without their permission;</li>
                <li>resell the service or use it to build a competing product.</li>
              </ul>
              <p>We may remove content or limit accounts that break these rules (see section {n('termination')}).</p>
            </S>

            <S id="privacy">
              <p>
                Our <Link href="/privacy" className="font-medium text-brand underline-offset-2 hover:underline">Privacy Policy</Link> explains
                in detail what we collect and how we use it. In short:
              </p>
              <ul>
                <li>Your data is stored with our hosting and database providers (currently Supabase). Each business's data is kept separate by database access rules.</li>
                <li>Chat messages are stored on our servers so they work across devices. They are not end-to-end encrypted, so don't use chat for highly sensitive information such as bank passwords or OTPs.</li>
                <li>Some preferences, like theme, notification switches and which chats you've read, are stored only in your browser.</li>
                <li>We take reasonable steps to protect your data, but no online service can be completely secure. Please use a strong, unique password.</li>
              </ul>
            </S>

            <S id="deletion">
              <ul>
                <li><strong>Leave a business</strong> from <strong>Settings → Account</strong>. You lose access to its events, assignments and chat. Its records of your past shifts and pay stay with the business.</li>
                <li><strong>Delete your account</strong> from <strong>Settings → Account → Danger zone</strong>. We'll ask for your password (or your email, if you only use Google) and for you to type DELETE. Then we:
                  <ul className="mt-1.5">
                    <li>remove your login, so the email can't sign in any more;</li>
                    <li>remove you from every business and disconnect your integrations;</li>
                    <li>delete businesses where you're the only member, along with their events;</li>
                    <li>keep past shifts and pay records the businesses need, shown as "Deleted account" instead of your name and contact details.</li>
                  </ul>
                </li>
                <li>If you own a business that other people still use, remove them first (or hand the business over) before deleting your account, so nobody is locked out.</li>
                <li>Copies in backups may take a short time to expire, and we may keep information where the law requires it.</li>
              </ul>
            </S>

            <S id="service">
              <ul>
                <li>We're always improving Financify, so features may be added, changed or removed. Features marked "coming soon" aren't promised by a date.</li>
                <li>We aim to keep the service available, but it may sometimes be unavailable for maintenance or because of problems outside our control.</li>
                <li>If we remove a major paid feature, we'll tell affected owners in advance.</li>
              </ul>
            </S>

            <S id="disclaimers">
              <p>
                The service is provided "as is" and "as available". As far as the law allows, we make no promises beyond
                those in these terms. In particular, we don't promise the service will be uninterrupted or error-free, that
                calculated wages will suit your legal obligations, or that third-party integrations will keep working.
                Nothing in these terms limits rights you have that the law doesn't allow us to limit.
              </p>
            </S>

            <S id="liability">
              <p>As far as the law allows:</p>
              <ul>
                <li>we aren't liable for indirect or consequential losses, such as lost profits, revenue, data or goodwill, or for payments made or missed between businesses and their staff;</li>
                <li>our total liability for any claims about the service is limited to the greater of the amount your business paid Financify in the 12 months before the claim and ₹1,000.</li>
              </ul>
              <p>These limits don't apply where the law doesn't allow them, for example for fraud.</p>
            </S>

            <S id="termination">
              <ul>
                <li>You can stop using Financify at any time.</li>
                <li>We may suspend or close an account or business if it seriously or repeatedly breaks these terms, puts other users or the service at risk, or if the law requires us to. Where it's reasonable, we'll warn you first and give you a chance to export your data.</li>
                <li>Sections that by their nature should continue after an account closes, such as data ownership, wages, disclaimers, liability and governing law, will continue to apply.</li>
              </ul>
            </S>

            <S id="changes">
              <p>
                We may update these terms as Financify changes. We'll change the "Last updated" date above and, for
                important changes, tell owners by email or in the app before they take effect. If you keep using Financify
                after that, the new terms apply.
              </p>
            </S>

            <S id="law">
              <p>
                These terms are governed by the laws of India. Before going to court, please contact us so we can try to sort
                things out. Any dispute that can't be resolved that way will be handled by the competent courts in India.
              </p>
            </S>

            <S id="contact">
              <p>
                Questions about these terms?{' '}
                {SUPPORT_EMAIL ? (
                  <>Email us at <a className="font-medium text-brand underline-offset-2 hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</>
                ) : (
                  <>Contact the Financify team through the website.</>
                )}
              </p>
            </S>
          </article>
        </div>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <p>
            © {new Date().getFullYear()} Financify. All rights reserved. ·{' '}
            <Link href="/privacy" className="hover:text-foreground">Privacy Policy</Link>
          </p>
          <a href="#top" className="hover:text-foreground">Back to top ↑</a>
        </div>
      </footer>
    </div>
  )
}
