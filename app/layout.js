import './globals.css'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

export const metadata = {
  title: {
    default: 'Financify',
    template: '%s | Financify',
  },
  description: 'Financify – Smart finance and workforce tracking for team leaders and administrators.',
  metadataBase: new URL(siteUrl),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Financify',
    description: 'Smart finance and workforce tracking for team leaders and administrators.',
    url: '/',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Financify',
    description: 'Smart finance and workforce tracking for team leaders and administrators.',
  },
  icons: {
    icon: '/logo/logo.png',
    shortcut: '/logo/logo.png',
    apple: '/logo/logo.png',
  },
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0052cc',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/logo/logo.png" type="image/png" />
        <link rel="apple-touch-icon" href="/logo/logo.png" />
      </head>
      <body className="min-h-screen bg-[#f9f9ff] text-[#041b3c]">
        {children}
      </body>
    </html>
  )
}