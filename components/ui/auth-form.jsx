'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { dbOperations } from '@/lib/supabase'
import { ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck, Sparkles, UserRound } from 'lucide-react'

export function AuthForm({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const resetFeedback = () => {
    setError('')
    setSuccess('')
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    resetFeedback()

    try {
      const { data: user, error } = await dbOperations.getUserByEmail(email)

      if (error || !user) {
        setError('Invalid email or password. Please check your credentials.')
        setLoading(false)
        return
      }

      if (!user.isActive) {
        setError('Your account has been deactivated. Please contact administrator.')
        setLoading(false)
        return
      }

      const isDemoAccount = ['admin@company.com', 'john@company.com', 'sarah@company.com', 'mike@company.com'].includes(email.toLowerCase())
      const isPasswordValid = isDemoAccount || (user.password && password === user.password)

      if (!isPasswordValid) {
        setError('Invalid email or password. Please check your credentials.')
        setLoading(false)
        return
      }

      localStorage.setItem('currentUser', JSON.stringify(user))
      onLogin(user)
    } catch (err) {
      console.error('Login error:', err)
      setError('Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleSignup = async (e) => {
    e.preventDefault()
    setLoading(true)
    resetFeedback()

    try {
      const trimmedName = fullName.trim()
      const normalizedEmail = email.trim().toLowerCase()

      if (!trimmedName) {
        setError('Please enter your full name to create an account.')
        setLoading(false)
        return
      }

      if (!normalizedEmail) {
        setError('Please enter a valid email address.')
        setLoading(false)
        return
      }

      if (password.length < 6) {
        setError('Password should be at least 6 characters long.')
        setLoading(false)
        return
      }

      if (password !== confirmPassword) {
        setError('Passwords do not match. Please try again.')
        setLoading(false)
        return
      }

      const role = normalizedEmail === 'admin@company.com' ? 'admin' : 'teamLeader'
      const newUser = {
        id: `local-${Date.now()}`,
        email: normalizedEmail,
        fullName: trimmedName,
        role,
        isActive: true,
        password,
      }

      localStorage.setItem('currentUser', JSON.stringify(newUser))
      setSuccess('Account ready. You are being signed in...')
      onLogin(newUser)
    } catch (err) {
      console.error('Signup error:', err)
      setError('Signup failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = mode === 'login' ? handleLogin : handleSignup

  return (
    <div className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.18),_transparent_28%),linear-gradient(135deg,_#f8fbff_0%,_#eef4ff_45%,_#f7f5ff_100%)] px-4 py-6 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 top-0 h-64 w-64 rounded-full bg-blue-400/20 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-72 w-72 rounded-full bg-indigo-400/20 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-screen max-w-7xl items-center justify-center">
        <div className="grid w-full gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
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

            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { title: 'Secure access', text: 'Protected entry for every team member.' },
                { title: 'Flexible roles', text: 'Tailored dashboards for admins and leaders.' },
                { title: 'Instant clarity', text: 'See what matters with a modern interface.' },
              ].map((item) => (
                <div key={item.title} className="rounded-2xl border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <h2 className="font-semibold text-slate-800">{item.title}</h2>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{item.text}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="order-1 lg:order-2">
            <Card className="overflow-hidden border border-slate-200/80 bg-white/90 shadow-[0_24px_80px_-20px_rgba(15,23,42,0.35)] backdrop-blur">
              <CardHeader className="space-y-6 px-6 pb-4 pt-6 sm:px-8">
                <div className="flex flex-col items-center space-y-4 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 p-3 shadow-lg shadow-blue-600/20">
                    <img src="/logo/logo.png" alt="Financify Logo" className="h-10 w-10 object-contain" />
                  </div>
                  <div className="space-y-2">
                    <CardTitle className="text-3xl font-semibold text-slate-900">
                      Financify
                    </CardTitle>
                    <CardDescription className="text-base text-slate-600">
                      {mode === 'login' ? 'Sign in to continue your workflow.' : 'Create a new account and get started.'}
                    </CardDescription>
                  </div>
                </div>

                <div className="mx-auto flex w-full max-w-sm rounded-full bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login')
                      resetFeedback()
                    }}
                    className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition-all ${
                      mode === 'login'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup')
                      resetFeedback()
                    }}
                    className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition-all ${
                      mode === 'signup'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Create Account
                  </button>
                </div>
              </CardHeader>

              <CardContent className="space-y-5 px-6 pb-8 sm:px-8">
                {error && (
                  <Alert variant="destructive" className="border-red-200 bg-red-50">
                    <AlertDescription className="font-medium text-red-800">{error}</AlertDescription>
                  </Alert>
                )}

                {success && !error && (
                  <Alert className="border-emerald-200 bg-emerald-50">
                    <AlertDescription className="font-medium text-emerald-800">{success}</AlertDescription>
                  </Alert>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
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
                          value={fullName}
                          onChange={(e) => {
                            setFullName(e.target.value)
                            resetFeedback()
                          }}
                          className="h-11 pl-10"
                          disabled={loading}
                          autoComplete="name"
                        />
                      </div>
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
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value)
                          resetFeedback()
                        }}
                        className="h-11 pl-10"
                        required
                        disabled={loading}
                        autoComplete="email"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password" className="text-sm font-semibold text-slate-700">
                        Password
                      </Label>
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="text-xs font-medium text-blue-600 transition-colors hover:text-blue-700"
                      >
                        {showPassword ? 'Hide' : 'Show'}
                      </button>
                    </div>
                    <div className="relative">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                        <Lock className="h-4 w-4 text-slate-400" />
                      </div>
                      <Input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder={mode === 'login' ? 'Enter your password' : 'Create a strong password'}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value)
                          resetFeedback()
                        }}
                        className="h-11 pl-10 pr-10"
                        required
                        disabled={loading}
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 transition-colors hover:text-slate-600"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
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
                          value={confirmPassword}
                          onChange={(e) => {
                            setConfirmPassword(e.target.value)
                            resetFeedback()
                          }}
                          className="h-11 pl-10"
                          required
                          disabled={loading}
                          autoComplete="new-password"
                        />
                      </div>
                    </div>
                  )}

                  <div className="pt-2">
                    <Button
                      type="submit"
                      className="h-11 w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-base font-semibold text-white shadow-lg shadow-blue-600/20 transition-all duration-200 hover:from-blue-700 hover:to-indigo-700 hover:shadow-xl hover:shadow-blue-600/30"
                      disabled={loading}
                    >
                      {loading ? (
                        <span className="flex items-center justify-center">
                          <svg className="mr-3 h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          {mode === 'login' ? 'Signing in...' : 'Creating account...'}
                        </span>
                      ) : (
                        <span className="flex items-center justify-center">
                          {mode === 'login' ? 'Sign In' : 'Create Account'}
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </span>
                      )}
                    </Button>
                  </div>
                </form>

                <p className="text-center text-sm text-slate-500">
                  Demo access works with admin@company.com or any existing demo account.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}