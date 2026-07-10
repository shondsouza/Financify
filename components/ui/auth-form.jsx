'use client'

import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { dbOperations } from '@/lib/supabase'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Loader2,
  Mail,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserRound,
  Zap,
} from 'lucide-react'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const DEMO_EMAIL = 'admin@company.com'
const REMEMBERED_EMAIL_KEY = 'financify_remembered_email'
const KNOWN_DEMO_ACCOUNTS = ['admin@company.com', 'john@company.com', 'sarah@company.com', 'mike@company.com']

const FEATURES = [
  { icon: ShieldCheck, title: 'Secure access', text: 'Protected sign-in for every team member.' },
  { icon: Zap, title: 'Built for speed', text: 'Approvals and updates without the wait.' },
  { icon: TrendingUp, title: 'Clear insights', text: 'Understand your finances at a glance.' },
]

function getPasswordStrength(password) {
  if (!password) return { bars: 0, label: '', barColor: '', textColor: '' }
  let score = 0
  if (password.length >= 6) score++
  if (password.length >= 10) score++
  if (/[A-Z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++

  if (score <= 2) return { bars: 1, label: 'Weak', barColor: 'bg-red-500', textColor: 'text-red-600' }
  if (score <= 3) return { bars: 2, label: 'Fair', barColor: 'bg-amber-500', textColor: 'text-amber-600' }
  return { bars: 3, label: 'Strong', barColor: 'bg-emerald-600', textColor: 'text-emerald-600' }
}

function FieldError({ id, message }) {
  if (!message) return null
  return (
    <p id={id} className="mt-1.5 flex items-center gap-1 text-xs font-medium text-red-600 animate-in fade-in duration-200">
      <AlertCircle className="h-3 w-3 shrink-0" />
      {message}
    </p>
  )
}

export function AuthForm({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [formData, setFormData] = useState({ fullName: '', email: '', password: '', confirmPassword: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [rememberMe, setRememberMe] = useState(false)
  const [agreedToTerms, setAgreedToTerms] = useState(false)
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

  const switchMode = (nextMode) => {
    if (nextMode === mode) return
    setMode(nextMode)
    setFieldErrors({})
    resetFeedback()
    setShowForgotHint(false)
    setAgreedToTerms(false)
    setFormData((prev) => ({ ...prev, password: '', confirmPassword: '', fullName: '' }))
  }

  const handleChange = (field) => (e) => {
    const value = e.target.value
    setFormData((prev) => ({ ...prev, [field]: value }))
    setFieldErrors((prev) => ({ ...prev, [field]: '' }))
    resetFeedback()
  }

  const validateField = (field, value) => {
    switch (field) {
      case 'fullName':
        return value.trim() ? '' : 'Please enter your full name'
      case 'email':
        if (!value.trim()) return 'Email is required'
        return EMAIL_REGEX.test(value.trim()) ? '' : 'Enter a valid email address'
      case 'password':
        if (!value) return 'Password is required'
        if (mode === 'signup' && value.length < 6) return 'Must be at least 6 characters'
        return ''
      case 'confirmPassword':
        if (!value) return 'Please confirm your password'
        return value === formData.password ? '' : 'Passwords do not match'
      default:
        return ''
    }
  }

  const handleBlur = (field) => () => {
    setFieldErrors((prev) => ({ ...prev, [field]: validateField(field, formData[field]) }))
  }

  const isFormValid = useMemo(() => {
    if (mode === 'login') {
      return EMAIL_REGEX.test(formData.email.trim()) && formData.password.length > 0
    }
    return (
      formData.fullName.trim().length > 0 &&
      EMAIL_REGEX.test(formData.email.trim()) &&
      formData.password.length >= 6 &&
      formData.password === formData.confirmPassword &&
      agreedToTerms
    )
  }, [mode, formData, agreedToTerms])

  const passwordStrength = useMemo(() => getPasswordStrength(formData.password), [formData.password])

  const fillDemoCredentials = () => {
    setFormData((prev) => ({ ...prev, email: DEMO_EMAIL, password: 'demo' }))
    setFieldErrors({})
    resetFeedback()
  }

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

  const handleSignup = async (e) => {
    e.preventDefault()

    const trimmedName = formData.fullName.trim()
    const normalizedEmail = formData.email.trim().toLowerCase()

    const errors = {
      fullName: validateField('fullName', trimmedName),
      email: validateField('email', normalizedEmail),
      password: validateField('password', formData.password),
      confirmPassword: validateField('confirmPassword', formData.confirmPassword),
    }

    if (Object.values(errors).some(Boolean)) {
      setFieldErrors(errors)
      return
    }

    if (!agreedToTerms) {
      setFormError('Please agree to the Terms of Service to continue.')
      return
    }

    setLoading(true)
    resetFeedback()

    try {
      const role = normalizedEmail === 'admin@company.com' ? 'admin' : 'teamLeader'
      const newUser = {
        id: `local-${Date.now()}`,
        email: normalizedEmail,
        fullName: trimmedName,
        role,
        isActive: true,
        password: formData.password,
      }

      window.localStorage.setItem('currentUser', JSON.stringify(newUser))
      setFormSuccess('Account ready. You are being signed in…')
      onLogin(newUser)
    } catch (err) {
      console.error('Signup error:', err)
      setFormError('Signup failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = mode === 'login' ? handleLogin : handleSignup

  return (
    <div className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.18),_transparent_28%),linear-gradient(135deg,_#f8fbff_0%,_#eef4ff_45%,_#f7f5ff_100%)] px-4 py-6 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 top-0 h-64 w-64 rounded-full bg-blue-400/20 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-72 w-72 rounded-full bg-indigo-400/20 blur-3xl motion-safe:animate-[pulse_7s_ease-in-out_infinite]" />
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-white/70 to-transparent" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-screen max-w-7xl items-center justify-center py-8">
        <div className="grid w-full gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div className="order-2 space-y-8 lg:order-1">
            <div className="inline-flex items-center rounded-full border border-white/70 bg-white/80 px-3 py-1 text-sm font-medium text-slate-700 shadow-sm backdrop-blur">
              <Sparkles className="mr-2 h-4 w-4 text-blue-600" />
              Finance operations, reimagined
            </div>

            <div className="space-y-4">
              <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
                Welcome back to a calmer, smarter way to work.
              </h1>
              <p className="max-w-xl text-lg leading-8 text-slate-600">
                Manage teams, approvals, and financial insights from one polished workspace built for speed and confidence.
              </p>
            </div>

            <div className="hidden overflow-hidden rounded-[28px] border border-slate-200/80 bg-white/80 p-2 shadow-xl shadow-slate-200/70 backdrop-blur sm:block">
              <img
                src="/illustrations/auth-visual.svg"
                alt="Financify dashboard illustration"
                className="h-full w-full rounded-[22px] object-cover"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {FEATURES.map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <h2 className="font-semibold text-slate-800">{item.title}</h2>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{item.text}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="order-1 lg:order-2">
            <Card className="overflow-hidden border border-slate-200/80 bg-white/95 shadow-[0_24px_80px_-20px_rgba(15,23,42,0.35)] backdrop-blur">
              <CardHeader className="space-y-6 px-6 pb-4 pt-6 sm:px-8">
                <div className="flex flex-col items-center space-y-4 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 p-3 shadow-lg shadow-blue-600/20">
                    <img src="/logo/logo.png" alt="Financify Logo" className="h-10 w-10 object-contain" />
                  </div>
                  <div className="space-y-2">
                    <CardTitle className="text-3xl font-semibold text-slate-900">Financify</CardTitle>
                    <CardDescription className="text-base text-slate-600">
                      {mode === 'login' ? 'Sign in to continue your workflow.' : 'Create a new account and get started.'}
                    </CardDescription>
                  </div>
                </div>

                <div className="relative mx-auto flex w-full max-w-sm rounded-full bg-slate-100 p-1">
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1 top-1 rounded-full bg-white shadow-sm transition-all duration-300 ease-out"
                    style={{
                      left: mode === 'login' ? '4px' : '50%',
                      right: mode === 'login' ? '50%' : '4px',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className={`relative z-10 flex-1 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                      mode === 'login' ? 'text-slate-900' : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className={`relative z-10 flex-1 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                      mode === 'signup' ? 'text-slate-900' : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    Create Account
                  </button>
                </div>
              </CardHeader>

              <CardContent className="space-y-5 px-6 pb-8 sm:px-8">
                {formError && (
                  <Alert variant="destructive" className="border-red-200 bg-red-50 animate-in fade-in slide-in-from-top-1 duration-200">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription className="font-medium text-red-800">{formError}</AlertDescription>
                  </Alert>
                )}

                {formSuccess && !formError && (
                  <Alert className="border-emerald-200 bg-emerald-50 animate-in fade-in slide-in-from-top-1 duration-200">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                    <AlertDescription className="font-medium text-emerald-800">{formSuccess}</AlertDescription>
                  </Alert>
                )}

                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  {mode === 'signup' && (
                    <div className="space-y-2">
                      <Label htmlFor="fullName" className="text-sm font-semibold text-slate-700">
                        Full Name
                      </Label>
                      <div className="relative">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                          <UserRound className="h-4 w-4 text-slate-400" />
                        </div>
                        <Input
                          id="fullName"
                          type="text"
                          placeholder="Alex Morgan"
                          value={formData.fullName}
                          onChange={handleChange('fullName')}
                          onBlur={handleBlur('fullName')}
                          className={`h-11 pl-10 ${fieldErrors.fullName ? 'border-red-300 focus-visible:ring-red-400' : ''}`}
                          disabled={loading}
                          autoComplete="name"
                          aria-invalid={Boolean(fieldErrors.fullName)}
                          aria-describedby="fullName-error"
                        />
                      </div>
                      <FieldError id="fullName-error" message={fieldErrors.fullName} />
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-sm font-semibold text-slate-700">
                      Email Address
                    </Label>
                    <div className="relative">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                        <Mail className="h-4 w-4 text-slate-400" />
                      </div>
                      <Input
                        id="email"
                        type="email"
                        placeholder="name@company.com"
                        value={formData.email}
                        onChange={handleChange('email')}
                        onBlur={handleBlur('email')}
                        className={`h-11 pl-10 ${fieldErrors.email ? 'border-red-300 focus-visible:ring-red-400' : ''}`}
                        disabled={loading}
                        autoComplete="email"
                        aria-invalid={Boolean(fieldErrors.email)}
                        aria-describedby="email-error"
                      />
                    </div>
                    <FieldError id="email-error" message={fieldErrors.email} />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password" className="text-sm font-semibold text-slate-700">
                      Password
                    </Label>
                    <div className="relative">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                        <Lock className="h-4 w-4 text-slate-400" />
                      </div>
                      <Input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder={mode === 'login' ? 'Enter your password' : 'Create a strong password'}
                        value={formData.password}
                        onChange={handleChange('password')}
                        onBlur={handleBlur('password')}
                        className={`h-11 pl-10 pr-10 ${fieldErrors.password ? 'border-red-300 focus-visible:ring-red-400' : ''}`}
                        disabled={loading}
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                        aria-invalid={Boolean(fieldErrors.password)}
                        aria-describedby="password-error"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 transition-colors hover:text-slate-600"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    <FieldError id="password-error" message={fieldErrors.password} />

                    {mode === 'signup' && formData.password && (
                      <div className="space-y-1.5 pt-1">
                        <div className="flex gap-1">
                          {[0, 1, 2].map((i) => (
                            <div
                              key={i}
                              className={`h-1.5 flex-1 rounded-full transition-colors duration-200 ${
                                i < passwordStrength.bars ? passwordStrength.barColor : 'bg-slate-200'
                              }`}
                            />
                          ))}
                        </div>
                        <p className="text-xs font-medium text-slate-500">
                          Password strength: <span className={passwordStrength.textColor}>{passwordStrength.label}</span>
                        </p>
                      </div>
                    )}
                  </div>

                  {mode === 'signup' && (
                    <div className="space-y-2">
                      <Label htmlFor="confirmPassword" className="text-sm font-semibold text-slate-700">
                        Confirm Password
                      </Label>
                      <div className="relative">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                          <Lock className="h-4 w-4 text-slate-400" />
                        </div>
                        <Input
                          id="confirmPassword"
                          type={showPassword ? 'text' : 'password'}
                          placeholder="Confirm your password"
                          value={formData.confirmPassword}
                          onChange={handleChange('confirmPassword')}
                          onBlur={handleBlur('confirmPassword')}
                          className={`h-11 pl-10 ${fieldErrors.confirmPassword ? 'border-red-300 focus-visible:ring-red-400' : ''}`}
                          disabled={loading}
                          autoComplete="new-password"
                          aria-invalid={Boolean(fieldErrors.confirmPassword)}
                          aria-describedby="confirmPassword-error"
                        />
                      </div>
                      <FieldError id="confirmPassword-error" message={fieldErrors.confirmPassword} />
                    </div>
                  )}

                  {mode === 'login' ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between pt-1">
                        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
                          <input
                            type="checkbox"
                            checked={rememberMe}
                            onChange={(e) => setRememberMe(e.target.checked)}
                            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                          />
                          Remember me
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowForgotHint((prev) => !prev)}
                          className="text-sm font-medium text-blue-600 transition-colors hover:text-blue-700"
                        >
                          Forgot password?
                        </button>
                      </div>
                      {showForgotHint && (
                        <p className="rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-700 animate-in fade-in slide-in-from-top-1 duration-200">
                          Contact your workspace administrator to reset your password.
                        </p>
                      )}
                    </div>
                  ) : (
                    <label className="flex items-start gap-2 pt-1 text-sm text-slate-600">
                      <input
                        type="checkbox"
                        checked={agreedToTerms}
                        onChange={(e) => setAgreedToTerms(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>
                        I agree to the{' '}
                        <a href="#" className="font-medium text-blue-600 hover:underline">
                          Terms of Service
                        </a>{' '}
                        and{' '}
                        <a href="#" className="font-medium text-blue-600 hover:underline">
                          Privacy Policy
                        </a>
                      </span>
                    </label>
                  )}

                  <div className="pt-2">
                    <Button
                      type="submit"
                      className="h-11 w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-base font-semibold text-white shadow-lg shadow-blue-600/20 transition-all duration-200 hover:from-blue-700 hover:to-indigo-700 hover:shadow-xl hover:shadow-blue-600/30 disabled:cursor-not-allowed disabled:opacity-60"
                      disabled={loading || !isFormValid}
                    >
                      {loading ? (
                        <span className="flex items-center justify-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          {mode === 'login' ? 'Signing in…' : 'Creating account…'}
                        </span>
                      ) : (
                        <span className="flex items-center justify-center gap-2">
                          {mode === 'login' ? 'Sign In' : 'Create Account'}
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      )}
                    </Button>
                  </div>
                </form>

                {mode === 'login' && (
                  <div className="flex flex-col items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/60 px-4 py-3 text-center">
                    <p className="text-xs font-medium text-blue-700">
                      Reviewing this project? Try it instantly with a demo account.
                    </p>
                    <button
                      type="button"
                      onClick={fillDemoCredentials}
                      className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 shadow-sm transition-colors hover:bg-blue-100"
                    >
                      <Sparkles className="h-3 w-3" />
                      Autofill demo credentials
                    </button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}