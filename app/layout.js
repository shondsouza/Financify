import './globals.css'
import { PLANS } from '@/lib/plans'
import { FAQS } from '@/lib/faqs'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

const SITE_NAME = 'Financify'
const TITLE = 'Financify – Staff Time Tracking, Wage & Payroll App for Event Teams'
const DESCRIPTION =
  'Financify is staff scheduling, time tracking and wage calculation software for event and staffing businesses. Assign shifts, track hours, auto-calculate wages, pay by UPI and export to Google Sheets. Free 14-day Pro trial.'

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: TITLE,
    template: '%s | Financify',
  },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    'staff time tracking',
    'employee time tracking app',
    'wage calculator',
    'payroll software India',
    'event staffing software',
    'shift scheduling',
    'team leader management',
    'timesheet app',
    'workforce management',
    'UPI wage payment',
    'event management staff',
  ],
  authors: [{ name: 'Shon Dsouza', url: 'https://github.com/shondsouza' }],
  creator: 'Shon Dsouza',
  publisher: SITE_NAME,
  category: 'business',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    url: '/',
    siteName: SITE_NAME,
    title: TITLE,
    description: DESCRIPTION,
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
  },
  icons: {
    icon: '/logo/logo.png',
    shortcut: '/logo/logo.png',
    apple: '/logo/logo.png',
  },
  ...(process.env.GOOGLE_SITE_VERIFICATION || process.env.BING_SITE_VERIFICATION
    ? {
        verification: {
          ...(process.env.GOOGLE_SITE_VERIFICATION && { google: process.env.GOOGLE_SITE_VERIFICATION }),
          ...(process.env.BING_SITE_VERIFICATION && { other: { 'msvalidate.01': process.env.BING_SITE_VERIFICATION } }),
        },
      }
    : {}),
}

// Structured data (schema.org) so search engines understand the product, its
// pricing and the brand. Prices come from the same plan list as the landing page.
const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${siteUrl}/#organization`,
      name: SITE_NAME,
      url: siteUrl,
      logo: `${siteUrl}/logo/logo.png`,
    },
    {
      '@type': 'WebSite',
      '@id': `${siteUrl}/#website`,
      name: SITE_NAME,
      url: siteUrl,
      publisher: { '@id': `${siteUrl}/#organization` },
      inLanguage: 'en-IN',
    },
    {
      '@type': 'SoftwareApplication',
      name: SITE_NAME,
      url: siteUrl,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      description: DESCRIPTION,
      publisher: { '@id': `${siteUrl}/#organization` },
      offers: PLANS.map((p) => ({
        '@type': 'Offer',
        name: p.name,
        price: String(p.price.monthly),
        priceCurrency: 'INR',
        description: p.blurb,
      })),
    },
    {
      '@type': 'FAQPage',
      '@id': `${siteUrl}/#faq`,
      mainEntity: FAQS.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
  ],
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0f1d3d',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Signed in (or opening ?auth=): hide the server-rendered landing page before first paint */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('financify-auth')||/[?&]auth=/.test(location.search)){document.documentElement.setAttribute('data-boot','app')}}catch(e){}`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
        {/* Apply the saved theme before first paint to avoid a light→dark flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('financify-theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}`,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body className="min-h-screen bg-background text-foreground">
        <div className="liquid-bg" aria-hidden="true">
          <div className="orb orb-1" />
          <div className="orb orb-2" />
          <div className="orb orb-3" />
          <div className="orb orb-4" />
          <div className="grain" />
        </div>
        {children}
      </body>
    </html>
  )
}
