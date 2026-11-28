// Landing page FAQ. Also used for FAQPage structured data (JSON-LD), so keep answers plain text.
// Financify is free and open source: no plans, trials or limits.

export const FAQS = [
  {
    q: 'What is Financify?',
    a: 'Financify runs the staffing side of event businesses such as weddings, catering, conferences and hotel services. You post an event, team leaders reply with how many staff they can bring, you assign them, they log hours, and wages are worked out for you. Calendars, alerts, chat and UPI wage payments are all included.',
  },
  {
    q: 'Is Financify free?',
    a: 'Yes. Financify is free and open source, with every feature included and no limits on team leaders, admins or events. No card is needed, and team leaders never pay. The code is public on GitHub under the MIT License.',
    link: { href: 'https://github.com/shondsouza/Financify', label: 'View the source on GitHub' },
  },
  {
    q: 'Do team leaders need to install an app?',
    a: 'No. Financify works in the browser on any phone or computer. You invite them by email. The invite lasts 7 days. The first time they join they set a password, or they sign in with Google using that same email.',
  },
  {
    q: 'How are wages calculated?',
    a: 'By default, ₹350 for a standard 7-hour shift plus ₹50 for every overtime hour, plus any team leader commission. Hours come from the entry and exit times logged for each shift. You can set your own base pay, shift length and overtime rate in Settings.',
  },
  {
    q: 'Can I run more than one business, or can a team leader work for several?',
    a: 'Yes to both. One login can own or belong to several businesses and switch between them from the sidebar. Each business has its own events and team. A team leader invited by several businesses chooses which ones to join.',
  },
  {
    q: 'Does Financify pay my staff for me?',
    a: 'Not directly. You pay each team leader from your own UPI app by scanning a QR code or tapping a link, then mark it as paid in Financify. Financify never holds or moves your money.',
  },
  {
    q: 'Is my data safe?',
    a: 'Your data is stored in a secure database, and each business can only see its own records. We never sell your data. Google Calendar, Telegram and the other connections stay off until you turn them on.',
    link: { href: '/privacy', label: 'Read our privacy policy' },
  },
]
