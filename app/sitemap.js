import fs from 'node:fs'
import path from 'node:path'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

// Public, indexable pages. A page is listed only once its route exists.
const PAGES = [
  { route: '', changeFrequency: 'weekly', priority: 1 },
  { route: '/privacy', changeFrequency: 'yearly', priority: 0.3 },
  { route: '/terms', changeFrequency: 'yearly', priority: 0.3 },
]

const routeExists = (route) =>
  route === '' || ['page.js', 'page.jsx', 'page.tsx'].some((f) => fs.existsSync(path.join(process.cwd(), 'app', route, f)))

export default function sitemap() {
  const lastModified = new Date()
  return PAGES.filter((p) => routeExists(p.route)).map((p) => ({
    url: `${siteUrl}${p.route}`,
    lastModified,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }))
}
