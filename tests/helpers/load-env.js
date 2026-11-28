// Loads .env.local into process.env for tests (without overriding values already set).
import fs from 'node:fs'
import path from 'node:path'

const file = path.resolve(process.cwd(), '.env.local')
if (fs.existsSync(file)) {
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (!m || line.trim().startsWith('#')) continue
    const [, key, raw] = m
    const value = raw.replace(/^(['"])(.*)\1$/, '$2')
    if (process.env[key] === undefined) process.env[key] = value
  }
}
