// Privacy Policy, written for what Financify actually collects and where it goes.
// NOTE for the owner: a plain-language starting point, not legal advice. Have a lawyer
// review it before launch, set NEXT_PUBLIC_SUPPORT_EMAIL (used as the grievance contact),
// and update the "Who we share it with" list if you change hosting, email or payment providers.
import Link from 'next/link'
import { TRIAL_DAYS } from '@/lib/plans'

export const metadata = {
  title: 'Privacy Policy',
  description: 'What Financify collects, why, who it is shared with, how long it is kept and the choices you have.',
  alternates: { canonical: '/privacy' },
}

const LAST_UPDATED = '28 November 2026'
const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || ''

const SECTIONS = [
  { id: 'scope', title: 'Who this policy covers' },
  { id: 'collect', title: 'What we collect' },
  { id: 'use', title: 'How we use it' },
  { id: 'business', title: 'Data you add about your team' },
  { id: 'sharing', title: 'Who we share it with' },
  { id: 'google', title: 'Google user data' },
  { id: 'storage', title: 'Where your data is stored' },
  { id: 'retention', title: 'How long we keep it' },
  { id: 'security', title: 'How we protect it' },
  { id: 'browser', title: 'Cookies and browser storage' },
  { id: 'rights', title: 'Your rights and choices' },
  { id: 'children', title: 'Children' },
  { id: 'changes', title: 'Changes to this policy' },
  { id: 'contact', title: 'Contact and grievances' },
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

const Mail = () =>
  SUPPORT_EMAIL ? (
    <a className="font-medium text-brand underline-offset-2 hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
  ) : (
    <>the contact details on our website</>
  )

export default function PrivacyPage() {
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
          <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">Privacy Policy</h1>
          <p className="mt-3 text-sm text-muted-foreground">Last updated: {LAST_UPDATED}</p>
          <p className="mt-6 text-[15px] leading-7 text-slate-600 dark:text-slate-300">
            This policy explains what personal data Financify collects, why we need it, who we share it with and the
            choices you have. It's written to follow India's Digital Personal Data Protection Act, 2023.
          </p>
          <div className="mt-6 rounded-2xl border border-brand/20 bg-brand/5 p-4 text-sm leading-6">
            <p className="font-semibold">The short version</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-600 dark:text-slate-300">
              <li>We collect what's needed to run Financify: your account details and the business records you and your team add.</li>
              <li>We don't sell your data, and we don't use it for advertising.</li>
              <li>Each business can only see its own records.</li>
              <li>Google, Telegram and other connections are off until you switch them on, and you can disconnect them any time.</li>
              <li>We don't collect card or bank details. Paying a team leader opens your own UPI app.</li>
              <li>You can correct your details, export your data, leave a business or delete your account.</li>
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
            <S id="scope">
              <p>
                This policy applies to the Financify website and app (together, "Financify" or "the service"), used by
                business owners and admins, and by the team leaders they invite. "We" and "us" means the Financify team.
              </p>
              <p>
                For business records, such as events, assignments, hours and wages, the business that uses Financify
                decides what goes in and why. We process those records on its behalf, to run the service.
              </p>
            </S>

            <S id="collect">
              <p><strong>Account details</strong></p>
              <ul>
                <li>Your name, email address and, if you add it, phone number.</li>
                <li>Your password. It is stored only as a secure hash by our login provider; we can never read it.</li>
                <li>If you sign in with Google, the name and email address on your Google account.</li>
                <li>The businesses you belong to and your role in each (owner, admin or team leader).</li>
              </ul>
              <p><strong>Business records</strong> (added by you or your team)</p>
              <ul>
                <li>Events: title, client, type, date and time, location, staff needed, expected revenue, budget and special requirements.</li>
                <li>Team leaders' replies, staff counts and messages; assignments; entry and exit times and hours worked.</li>
                <li>Wage rules and calculated amounts, commission, payment status, and team leaders' UPI IDs.</li>
                <li>Chat messages between people in the same business.</li>
                <li>Invitations: the email address and role of people an admin adds.</li>
              </ul>
              <p><strong>Connected apps</strong> (only if you switch them on)</p>
              <ul>
                <li>Google: a sign-in token that lets us add, change and remove events in your Google Calendar and create Google Sheets for wage exports.</li>
                <li>Telegram: the chat ID and username of the Telegram account you connect.</li>
                <li>Calendar link: a private token for your Apple, Outlook or other calendar subscription.</li>
              </ul>
              <p><strong>Billing</strong></p>
              <ul>
                <li>Your business's plan and trial dates. We don't collect card, UPI or bank details for a subscription.</li>
              </ul>
              <p><strong>Technical data</strong></p>
              <ul>
                <li>Standard server logs kept by our hosting and database providers, such as IP address, browser type and the time of requests, used for security and fixing problems.</li>
              </ul>
            </S>

            <S id="use">
              <p>We use personal data only to:</p>
              <ul>
                <li>create your account, sign you in and confirm your email address with a one-time code;</li>
                <li>run the service: post events, collect replies, make assignments, record hours and work out wages;</li>
                <li>send the emails and alerts you expect, such as invitations, confirmation codes, new-event and assignment notices;</li>
                <li>keep connected calendars and sheets up to date, when you've turned that on;</li>
                <li>manage each business's plan and the {TRIAL_DAYS}-day trial;</li>
                <li>keep the service secure, prevent abuse and enforce our <Link href="/terms" className="font-medium text-brand underline-offset-2 hover:underline">Terms of Use</Link>;</li>
                <li>answer support requests and improve Financify.</li>
              </ul>
              <p>
                We rely on your consent, which you can withdraw at any time, and on uses the law allows without consent,
                such as providing a service you asked for or meeting a legal obligation. We don't sell personal data, use
                it for advertising, or make automated decisions about you that have legal effects.
              </p>
            </S>

            <S id="business">
              <p>
                When an admin adds a team leader, or records their hours, UPI ID or phone number, the business is
                responsible for having a real working relationship with that person and their permission to share
                those details with Financify.
              </p>
              <ul>
                <li>Admins of a business can see its events, team, assignments, hours, wages and chats.</li>
                <li>Team leaders can see the events offered to them, their own assignments and earnings, and their own chats.</li>
                <li>Nobody outside a business can see its records. Database access rules keep each business separate.</li>
              </ul>
            </S>

            <S id="sharing">
              <p>We share data only with the service providers that help us run Financify, and only what each one needs:</p>
              <ul>
                <li><strong>Supabase</strong>: database and login.</li>
                <li><strong>Our web hosting provider</strong>: serves the website and app.</li>
                <li><strong>Email delivery</strong> (currently Gmail / Google Workspace and Supabase's mailer): confirmation codes, invitations and alerts.</li>
                <li><strong>Google</strong> and <strong>Telegram</strong>: only if you connect them, to sync calendars, export sheets or send alerts.</li>
              </ul>
              <p>
                The landing page also loads fonts from Google Fonts and pictures from image services such as Unsplash.
                These services may see your IP address when your browser fetches them.
              </p>
              <p>
                WhatsApp, Google Maps and UPI apps open on your own device with details filled in. We don't send anything
                to them for you.
              </p>
              <p>
                We may also share data if the law requires it, to protect people's safety or our rights, or as part of a
                merger or sale of Financify, where this policy would keep applying to your data.
              </p>
            </S>

            <S id="google">
              <p>
                Financify's use and transfer of information received from Google APIs will adhere to the{' '}
                <a className="font-medium text-brand underline-offset-2 hover:underline" href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">Google API Services User Data Policy</a>,
                including the Limited Use requirements.
              </p>
              <ul>
                <li>We ask only for access to calendar events and to files Financify itself creates. We don't read your other files or calendars' unrelated details.</li>
                <li>We use this access only to add, update and remove Financify events in your calendar and to create the wage sheets you export.</li>
                <li>We don't use Google data for advertising, don't sell it, and don't let people read it except where you ask us for help, for security, or where the law requires.</li>
                <li>You can disconnect Google from the Integrations page at any time; we then delete our token. You can also remove access in your Google account settings.</li>
              </ul>
            </S>

            <S id="storage">
              <p>
                Our database is hosted by Supabase in the United States (Ohio). By using Financify, your data is
                transferred to and stored there. We only use providers that protect data with industry-standard security,
                and we'll follow any restrictions the Government of India sets on transfers to particular countries.
              </p>
            </S>

            <S id="retention">
              <ul>
                <li>We keep your account details while your account is open.</li>
                <li>Business records are kept while the business uses Financify, because the business needs them for its pay records.</li>
                <li>If you <strong>leave a business</strong>, it keeps its records of your past shifts and pay, but you lose access.</li>
                <li>If you <strong>delete your account</strong> (Settings → Account → Danger zone), we remove your login, your memberships and your connected apps, delete businesses where you were the only member, and replace your name and contact details on past records with "Deleted account".</li>
                <li>Unused invitations expire after 7 days. Backups and logs expire on their own schedule, usually within weeks. We may keep some information longer where the law requires it.</li>
              </ul>
            </S>

            <S id="security">
              <ul>
                <li>All traffic to Financify is encrypted with HTTPS.</li>
                <li>Passwords are stored as hashes by our login provider. Changing your email or password needs your current password and a code sent to your email.</li>
                <li>Database access rules keep each business's data separate, and secrets such as Google tokens are only readable by our server.</li>
                <li>Chat messages are stored on our servers so they work across devices; they aren't end-to-end encrypted, so don't share bank passwords or OTPs in chat.</li>
              </ul>
              <p>
                No online service can be completely secure. If a breach affects your personal data, we'll tell you and the
                authorities as the law requires.
              </p>
            </S>

            <S id="browser">
              <p>We don't use advertising or tracking cookies. Financify stores a few things in your browser so it works properly:</p>
              <ul>
                <li>your sign-in session, so you stay logged in;</li>
                <li>which business you last opened;</li>
                <li>your theme (light or dark), notification switches and language;</li>
                <li>which chats you've read, and which tips you've dismissed.</li>
              </ul>
              <p>Clearing your browser data removes these; you'll just need to sign in again.</p>
            </S>

            <S id="rights">
              <p>You have the right to:</p>
              <ul>
                <li><strong>See and get a copy</strong> of your data. Much of it is visible in the app, and admins can export wages as CSV.</li>
                <li><strong>Correct</strong> it: edit your name and phone in Settings → Profile, and your email in Settings → Account.</li>
                <li><strong>Erase</strong> it: delete your account in Settings → Account, or ask us to.</li>
                <li><strong>Withdraw consent</strong>: disconnect integrations, leave a business or delete your account at any time.</li>
                <li><strong>Raise a grievance</strong> with us (see the last section), and if you're not satisfied, with the Data Protection Board of India.</li>
                <li><strong>Nominate</strong> someone to exercise these rights for you if you die or are unable to.</li>
              </ul>
              <p>
                If your request is about records a business holds about your work, such as hours or pay, we may pass it to
                that business, since it decides how those records are kept. We'll reply to requests within 30 days.
              </p>
            </S>

            <S id="children">
              <p>
                Financify is for businesses and the adults who work with them. It isn't meant for anyone under 18, and we
                don't knowingly collect children's data. If you think a child's data has been added, contact us and we'll
                delete it.
              </p>
            </S>

            <S id="changes">
              <p>
                We'll update this policy when Financify changes. We'll change the "Last updated" date above and, for
                important changes, tell you by email or in the app before they take effect.
              </p>
            </S>

            <S id="contact">
              <p>
                For questions, requests or complaints about your personal data, contact our Grievance Officer at <Mail />. We'll
                acknowledge your message promptly and resolve it within 30 days.
              </p>
            </S>
          </article>
        </div>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <p>
            © {new Date().getFullYear()} Financify. All rights reserved. ·{' '}
            <Link href="/terms" className="hover:text-foreground">Terms of Use</Link>
          </p>
          <a href="#top" className="hover:text-foreground">Back to top ↑</a>
        </div>
      </footer>
    </div>
  )
}
