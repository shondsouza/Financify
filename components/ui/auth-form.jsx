'use client'

import { useEffect, useMemo, useState } from 'react'
import { dbOperations } from '@/lib/supabase'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const REMEMBERED_EMAIL_KEY = 'financify_remembered_email'
const KNOWN_DEMO_ACCOUNTS = ['admin@company.com', 'john@company.com', 'sarah@company.com', 'mike@company.com']

function getPasswordStrength(password) {
  if (!password) return { bars: 0, label: '', barColor: '', textColor: '' }
  let score = 0
  if (password.length >= 6) score++
  if (password.length >= 10) score++
  if (/[A-Z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++

  if (score <= 2) return { bars: 1, label: 'Weak', barColor: 'bg-[#ba1a1a]', textColor: 'text-[#ba1a1a]' }
  if (score <= 3) return { bars: 2, label: 'Fair', barColor: 'bg-amber-500', textColor: 'text-amber-600' }
  return { bars: 3, label: 'Strong', barColor: 'bg-emerald-600', textColor: 'text-emerald-600' }
}

function FieldError({ id, message }) {
  if (!message) return null
  return (
    <p id={id} className="mt-1.5 flex items-center gap-1 text-xs font-medium text-[#ba1a1a] animate-in fade-in duration-200">
      <AlertCircle className="h-3 w-3 shrink-0" />
      {message}
    </p>
  )
}

export function AuthForm({ onLogin }) {
  const [formData, setFormData] = useState({ email: '', password: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showForgotHint, setShowForgotHint] = useState(false)
  const [loading, setLoading] = useState(false)
  const [formError, setFormError] = useState('')
  const [formSuccess, setFormSuccess] = useState('')

  // Prefill a remembered email on return visits
  useEffect(() => {
    const remembered = typeof window !== 'undefined' ? window.localStorage.getItem(REMEMBERED_EMAIL_KEY) : null
    if (remembered) {
      setFormData((prev) => ({ ...prev, email: remembered }))
      setRememberMe(true)
    }
  }, [])

  const resetFeedback = () => {
    setFormError('')
    setFormSuccess('')
  }

  const handleChange = (field) => (e) => {
    const value = e.target.value
    setFormData((prev) => ({ ...prev, [field]: value }))
    setFieldErrors((prev) => ({ ...prev, [field]: '' }))
    resetFeedback()
  }

  const validateField = (field, value) => {
    switch (field) {
      case 'email':
        if (!value.trim()) return 'Email is required'
        return EMAIL_REGEX.test(value.trim()) ? '' : 'Enter a valid email address'
      case 'password':
        if (!value) return 'Password is required'
        return ''
      default:
        return ''
    }
  }

  const handleBlur = (field) => () => {
    setFieldErrors((prev) => ({ ...prev, [field]: validateField(field, formData[field]) }))
  }

  const isFormValid = useMemo(() => {
    return EMAIL_REGEX.test(formData.email.trim()) && formData.password.length > 0
  }, [formData.email, formData.password])

  const handleLogin = async (e) => {
    e.preventDefault()
    const email = formData.email.trim().toLowerCase()
    const emailError = validateField('email', email)
    const passwordError = validateField('password', formData.password)
    if (emailError || passwordError) {
      setFieldErrors({ email: emailError, password: passwordError })
      return
    }

    setLoading(true)
    resetFeedback()

    try {
      const { data: user, error } = await dbOperations.getUserByEmail(email)

      if (error || !user) {
        setFormError('Invalid email or password. Please check your credentials.')
        return
      }

      if (!user.isActive) {
        setFormError('Your account has been deactivated. Please contact your administrator.')
        return
      }

      const isDemoAccount = KNOWN_DEMO_ACCOUNTS.includes(email)
      const isPasswordValid = isDemoAccount || (user.password && formData.password === user.password)

      if (!isPasswordValid) {
        setFormError('Invalid email or password. Please check your credentials.')
        return
      }

      if (rememberMe) {
        window.localStorage.setItem(REMEMBERED_EMAIL_KEY, email)
      } else {
        window.localStorage.removeItem(REMEMBERED_EMAIL_KEY)
      }

      window.localStorage.setItem('currentUser', JSON.stringify(user))
      onLogin(user)
    } catch (err) {
      console.error('Login error:', err)
      setFormError('Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = handleLogin
  const inputBase =
    'w-full pl-11 pr-4 py-3 bg-white border border-[#c3c6d6] rounded-lg outline-none transition-all text-[15px] text-[#041b3c] placeholder:text-[#737685] focus:ring-2 focus:ring-[#003d9b]/10 focus:border-[#003d9b]'

  return (
    <main className="min-h-screen flex flex-col md:flex-row overflow-hidden bg-[#f9f9ff]">
      {/* Left Side: Brand panel */}
      <section className="hidden md:flex relative md:w-1/2 lg:w-3/5 bg-[#0052cc] overflow-hidden items-center justify-center p-8 lg:p-12">
        <div className="absolute inset-0 opacity-10 pointer-events-none">
          <div className="absolute -top-[10%] -left-[10%] w-full h-full rounded-full bg-[#d4e0f8] blur-3xl" />
          <div className="absolute -bottom-[20%] -right-[10%] w-3/4 h-3/4 rounded-full bg-[#cadaff] blur-3xl" />
        </div>

        <div className="relative z-10 max-w-lg space-y-8">
          <div className="flex items-center gap-3">
            <img src="/logo/logo.png" alt="Financify logo" className="h-9 w-9 object-contain" />
            <h1 className="text-3xl font-semibold text-white tracking-tight">Financify</h1>
          </div>

          <div className="space-y-4">
            <h2 className="text-4xl lg:text-5xl font-semibold text-white leading-[1.1] tracking-tight">
              Centralized workforce &amp; financial operations
            </h2>
            <p className="text-lg leading-relaxed text-[#c4d2ff]">
              Manage events, payroll, and expenses in one place. Streamlined for catering, event
              setup, cleaning, and service-based organizations.
            </p>
          </div>

          <div className="mt-2 rounded-xl overflow-hidden border border-white/10 bg-white/10 backdrop-blur-sm p-4">
            <img
              src="/illustrations/screen.png"
              alt="Financify workforce management console"
              className="w-full h-56 object-cover rounded-lg shadow-md"
            />
          </div>

          <div className="flex items-center gap-10 pt-6 border-t border-white/10">
            <div className="flex flex-col">
              <span className="text-2xl font-semibold text-white">100%</span>
              <span className="text-xs font-semibold tracking-wide text-[#c4d2ff] uppercase">Compliance</span>
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-semibold text-white">Real-time</span>
              <span className="text-xs font-semibold tracking-wide text-[#c4d2ff] uppercase">Tracking</span>
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-semibold text-white">SSO</span>
              <span className="text-xs font-semibold tracking-wide text-[#c4d2ff] uppercase">Ready</span>
            </div>
          </div>
        </div>
      </section>

      {/* Right Side: Form */}
      <section className="flex-1 flex flex-col items-center justify-center p-6 sm:p-10 bg-[#f9f9ff]">
        {/* Mobile-only header */}
        <div className="md:hidden flex items-center gap-2 mb-10">
          <img src="/logo/logo.png" alt="Financify logo" className="h-7 w-7 object-contain" />
          <span className="text-xl font-semibold text-[#003d9b]">Financify</span>
        </div>

        <div className="w-full max-w-md space-y-6">
          <div className="space-y-1 text-center md:text-left">
            <h2 className="text-3xl font-semibold text-[#041b3c] tracking-tight">Sign In</h2>
            <p className="text-[15px] text-[#434654]">Use the email and password provided by your admin to continue.</p>
          </div>

          <div className="rounded-lg border border-[#d4e0f8] bg-[#eef4ff] px-3 py-2 text-center md:text-left">
            <p className="text-sm font-semibold text-[#003d9b]">Team Leader Login</p>
          </div>

          {formError && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 animate-in fade-in slide-in-from-top-1 duration-200">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#ba1a1a]" />
              <p className="text-sm font-medium text-[#ba1a1a]">{formError}</p>
            </div>
          )}

          {formSuccess && !formError && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 animate-in fade-in slide-in-from-top-1 duration-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-700" />
              <p className="text-sm font-medium text-emerald-800">{formSuccess}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div className="space-y-1.5">
              <label htmlFor="email" className="block px-1 text-sm font-medium text-[#434654]">
                Admin-provided email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#737685]" />
                <input
                  id="email"
                  type="email"
                  placeholder="email provided by admin"
                  value={formData.email}
                  onChange={handleChange('email')}
                  onBlur={handleBlur('email')}
                  className={`${inputBase} ${fieldErrors.email ? 'border-[#ba1a1a] focus:ring-red-100 focus:border-[#ba1a1a]' : ''}`}
                  disabled={loading}
                  autoComplete="email"
                  autoFocus
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby="email-error"
                />
              </div>
              <FieldError id="email-error" message={fieldErrors.email} />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center px-1">
                <label htmlFor="password" className="text-sm font-medium text-[#434654]">
                  Admin-provided password
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgotHint((prev) => !prev)}
                  className="text-sm font-medium text-[#003d9b] hover:underline transition-all"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#737685]" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="password provided by admin"
                  value={formData.password}
                  onChange={handleChange('password')}
                  onBlur={handleBlur('password')}
                  className={`${inputBase} pr-11 ${fieldErrors.password ? 'border-[#ba1a1a] focus:ring-red-100 focus:border-[#ba1a1a]' : ''}`}
                  disabled={loading}
                  autoComplete="current-password"
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby="password-error"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#737685] hover:text-[#434654] transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <FieldError id="password-error" message={fieldErrors.password} />

              {showForgotHint && (
                <p className="rounded-lg bg-[#d4e0f8]/60 px-3 py-2 text-xs text-[#003d9b] animate-in fade-in slide-in-from-top-1 duration-200">
                  Contact your workspace administrator to reset your password.
                </p>
              )}
            </div>

            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-[#c3c6d6] text-[#003d9b] focus:ring-[#003d9b]"
              />
              <span className="text-sm text-[#434654]">Keep me signed in on this device</span>
            </label>

            <button
              type="submit"
              disabled={loading || !isFormValid}
              className="w-full bg-[#003d9b] text-white py-3 rounded-lg font-semibold text-base shadow-md hover:bg-[#0052cc] active:scale-[0.98] transition-all disabled:cursor-not-allowed disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in…
                </>
              ) : (
                <>
                  Login to Dashboard
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="pt-5 text-center border-t border-[#c3c6d6]/40">
            <p className="text-[15px] text-[#434654]">Need help signing in? Contact your administrator for the correct credentials.</p>
          </div>
        </div>

        <footer className="mt-10 flex flex-wrap justify-center gap-4 text-xs text-[#737685]">
          <a href="#" className="hover:text-[#003d9b] transition-colors">Security</a>
          <a href="#" className="hover:text-[#003d9b] transition-colors">Privacy Policy</a>
          <a href="#" className="hover:text-[#003d9b] transition-colors">Help Center</a>
        </footer>
      </section>
    </main>
  )
}