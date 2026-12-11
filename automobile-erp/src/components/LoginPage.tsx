import { useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Spinner } from '@/components/ui/spinner'
import { loginApi, saveAuthSession } from '@/lib/auth-api'
import { cn } from '@/lib/utils'

export interface AuthenticatedUser {
  id?: string
  name: string
  role: string
  email: string
  branch: string
  token?: string
  allowedModules?: string[]
}

interface LoginPageProps {
  onLoginSuccess: (user: AuthenticatedUser) => void
}

interface LoginErrors {
  email?: string
  password?: string
}

interface PasswordRule {
  id: string
  label: string
  test: (value: string) => boolean
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const PASSWORD_RULES: PasswordRule[] = [
  {
    id: 'length',
    label: 'At least 8 characters',
    test: (value) => value.length >= 8,
  },
  {
    id: 'lower',
    label: 'One lowercase letter (a-z)',
    test: (value) => /[a-z]/.test(value),
  },
  {
    id: 'upper',
    label: 'One uppercase letter (A-Z)',
    test: (value) => /[A-Z]/.test(value),
  },
  {
    id: 'number',
    label: 'One number (0-9)',
    test: (value) => /[0-9]/.test(value),
  },
  {
    id: 'special',
    label: 'One special character (!@#$...)',
    test: (value) => /[^A-Za-z0-9\s]/.test(value),
  },
]

function validateEmail(value: string): string | undefined {
  const trimmed = value.trim()
  if (!trimmed) {
    return 'Email address is required.'
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return 'Enter a valid email address (e.g. name@servicecenter.in).'
  }
  return undefined
}

function validatePassword(value: string): string | undefined {
  if (!value || !value.trim()) {
    return 'Password is required.'
  }
  if (/\s/.test(value)) {
    return 'Password must not contain spaces.'
  }
  const failedRule = PASSWORD_RULES.find((rule) => !rule.test(value))
  if (failedRule) {
    return `Password must include: ${failedRule.label.toLowerCase()}.`
  }
  return undefined
}

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const [mode, setMode] = useState<'login' | 'forgot'>('login')

  // Login form state
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isPasswordFocused, setIsPasswordFocused] = useState(false)
  const [touched, setTouched] = useState<{ email: boolean; password: boolean }>({
    email: false,
    password: false,
  })
  const [errors, setErrors] = useState<LoginErrors>({})
  const [apiError, setApiError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Forgot password state
  const [resetEmail, setResetEmail] = useState('')
  const [resetTouched, setResetTouched] = useState(false)
  const [resetError, setResetError] = useState<string | undefined>(undefined)
  const [resetSuccess, setResetSuccess] = useState('')
  const [isResetting, setIsResetting] = useState(false)

  const currentYear = new Date().getFullYear()
  const showPasswordRules =
    isPasswordFocused || password.length > 0 || Boolean(errors.password)

  const handleEmailChange = (value: string) => {
    setEmail(value)
    setApiError('')
    if (touched.email) {
      setErrors((prev) => ({ ...prev, email: validateEmail(value) }))
    }
  }

  const handlePasswordChange = (value: string) => {
    setPassword(value)
    setApiError('')
    if (touched.password) {
      setErrors((prev) => ({ ...prev, password: validatePassword(value) }))
    }
  }

  const handleBlur = (field: 'email' | 'password') => {
    if (field === 'password') {
      setIsPasswordFocused(false)
    }
    setTouched((prev) => ({ ...prev, [field]: true }))
    setErrors((prev) => ({
      ...prev,
      [field]: field === 'email' ? validateEmail(email) : validatePassword(password),
    }))
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const emailError = validateEmail(email)
    const passwordError = validatePassword(password)
    setTouched({ email: true, password: true })
    setErrors({ email: emailError, password: passwordError })
    setApiError('')

    if (emailError || passwordError) {
      return
    }

    const trimmedEmail = email.trim()
    setIsSubmitting(true)

    try {
      const session = await loginApi(trimmedEmail, password)
      saveAuthSession(session)
      onLoginSuccess({
        id: session.user.id,
        name: session.user.name,
        role: session.user.role,
        email: session.user.email,
        branch: session.user.branch,
        token: session.token,
        allowedModules: session.user.allowedModules,
      })
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to sign in. Please try again.'
      setApiError(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResetEmailChange = (value: string) => {
    setResetEmail(value)
    setResetSuccess('')
    if (resetTouched) {
      setResetError(validateEmail(value))
    }
  }

  const handleForgotSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setResetTouched(true)
    const err = validateEmail(resetEmail)
    setResetError(err)
    setResetSuccess('')

    if (err) {
      return
    }

    const trimmed = resetEmail.trim()
    setIsResetting(true)
    window.setTimeout(() => {
      setIsResetting(false)
      setResetSuccess(`Password recovery instructions have been sent to ${trimmed}.`)
    }, 800)
  }

  const switchToForgot = () => {
    setMode('forgot')
    setResetEmail(email)
    setResetTouched(false)
    setResetError(undefined)
    setResetSuccess('')
  }

  const switchToLogin = () => {
    setMode('login')
    setResetError(undefined)
    setResetSuccess('')
  }

  return (
    <div className="grid min-h-svh w-full grid-cols-1 bg-[#175441] lg:grid-cols-2">
      {/* Left Column: #175441 Brand Showcase (unified centered column alignment) */}
      <section
        aria-label="Automobile ERP overview"
        className="flex flex-col bg-[#175441] px-6 py-8 text-white sm:px-10 lg:px-12 lg:py-10"
        style={{
          backgroundImage:
            'radial-gradient(circle at 14% 12%, rgba(255,255,255,0.08) 0%, transparent 45%), radial-gradient(circle at 86% 90%, rgba(9,40,30,0.55) 0%, transparent 50%)',
        }}
      >
        <div className="mx-auto flex w-full max-w-[520px] flex-1 flex-col justify-between gap-8">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/20 bg-white shadow-xs">
                <img
                  src="/automobile-office-logo.jpeg"
                  alt="Automobile office logo"
                  className="size-full object-contain"
                />
              </span>
              <div>
                <span className="block text-base font-bold leading-tight tracking-tight">
                  AutoPulse ERP
                </span>
                <span className="block text-xs text-white/75">
                  Automobile Operations Suite
                </span>
              </div>
            </div>
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-50">
              Multi-Center Cloud
            </span>
          </header>

          <div className="flex flex-col gap-6">
            {/* Framed to native 512x382 aspect ratio so image renders crisp without upscaling */}
            <div className="relative aspect-[512/382] w-full overflow-hidden rounded-2xl border border-white/20 bg-[#0f3a2c] shadow-[0_24px_48px_-18px_rgba(4,22,16,0.7)] ring-1 ring-inset ring-white/10">
              <img
                src="/automobile-login-image.jpg"
                alt="Multi-brand automobile service bay with technician performing precision alignment"
                width={512}
                height={382}
                decoding="async"
                className="h-full w-full object-cover object-center contrast-[1.05] saturate-[1.06]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#175441]/90 via-[#175441]/15 to-transparent"
              />
              <div className="absolute inset-x-3.5 bottom-3 flex flex-wrap gap-2">
                {['Job Cards', 'Spares Inventory', 'GST Billing'].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-white/25 bg-[#103d2f]/85 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-[2rem] lg:leading-[1.18]">
                Precision control for every bay, vehicle, and invoice.
              </h1>
              <p className="text-sm leading-relaxed text-emerald-50/85 sm:text-[0.95rem]">
                Unified workshop job cards, spare parts inventory, dealership sales,
                and GST billing across all your service centers.
              </p>
            </div>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-4 text-xs text-emerald-50/80">
            <span>&copy; {currentYear} Automobile ERP. All rights reserved.</span>
            <span>DMS &bull; Workshop &bull; Spares</span>
          </footer>
        </div>
      </section>

      {/* Right Column: Balanced shadcn/ui Login Card */}
      <section
        aria-label="Sign in"
        className="flex items-center justify-center bg-[#f4f7f5] px-6 py-10 sm:px-10"
      >
        <div className="w-full max-w-[440px]">
          <Card className="border-border/90 shadow-[0_20px_44px_-24px_rgba(17,28,24,0.28)]">
            {mode === 'login' ? (
              <>
                <CardHeader className="space-y-2 px-7 pt-7 pb-5">
                  <span className="w-fit rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-primary">
                    Service Center Portal
                  </span>
                  <CardTitle className="text-2xl font-bold tracking-tight text-foreground">
                    Sign in to your account
                  </CardTitle>
                  <CardDescription className="text-sm leading-relaxed text-muted-foreground">
                    Access workshop bays, spares inventory, and GST billing.
                  </CardDescription>
                </CardHeader>

                <CardContent className="px-7 pb-7">
                  <form className="space-y-5" onSubmit={handleSubmit} noValidate>
                    {apiError && (
                      <div
                        role="alert"
                        className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-800"
                      >
                        <AlertCircle
                          className="mt-0.5 size-4 shrink-0 text-rose-700"
                          aria-hidden="true"
                        />
                        <span>{apiError}</span>
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label htmlFor="login-email">Email</Label>
                      <div className="relative flex items-center">
                        <Mail
                          aria-hidden="true"
                          className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground"
                        />
                        <Input
                          id="login-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          placeholder="name@servicecenter.in"
                          value={email}
                          onChange={(e) => handleEmailChange(e.target.value)}
                          onBlur={() => handleBlur('email')}
                          aria-invalid={Boolean(errors.email)}
                          aria-describedby={errors.email ? 'login-email-error' : undefined}
                          disabled={isSubmitting}
                          className="pl-10"
                        />
                      </div>
                      {errors.email && (
                        <p
                          id="login-email-error"
                          role="alert"
                          className="flex items-start gap-1.5 text-xs font-medium leading-snug text-destructive"
                        >
                          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                          <span>{errors.email}</span>
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <Label htmlFor="login-password">Password</Label>
                        <Button
                          type="button"
                          variant="link"
                          size="sm"
                          onClick={switchToForgot}
                          disabled={isSubmitting}
                          className="h-auto p-0 text-xs font-semibold text-primary"
                        >
                          Forgot password?
                        </Button>
                      </div>
                      <div className="relative flex items-center">
                        <Lock
                          aria-hidden="true"
                          className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground"
                        />
                        <Input
                          id="login-password"
                          name="password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          placeholder="Enter strong password"
                          value={password}
                          onFocus={() => setIsPasswordFocused(true)}
                          onChange={(e) => handlePasswordChange(e.target.value)}
                          onBlur={() => handleBlur('password')}
                          aria-invalid={Boolean(errors.password)}
                          aria-describedby="login-password-rules login-password-error"
                          disabled={isSubmitting}
                          className="pr-11 pl-10"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setShowPassword((prev) => !prev)}
                          disabled={isSubmitting}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-1.5 size-8 text-muted-foreground hover:text-primary"
                        >
                          {showPassword ? (
                            <EyeOff className="size-4" aria-hidden="true" />
                          ) : (
                            <Eye className="size-4" aria-hidden="true" />
                          )}
                        </Button>
                      </div>

                      {errors.password && (
                        <p
                          id="login-password-error"
                          role="alert"
                          className="flex items-start gap-1.5 text-xs font-medium leading-snug text-destructive"
                        >
                          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                          <span>{errors.password}</span>
                        </p>
                      )}

                      {showPasswordRules && (
                        <div
                          id="login-password-rules"
                          className="rounded-lg border border-border bg-muted/50 px-3 py-2.5"
                        >
                          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                            Password requirements
                          </p>
                          <ul className="grid grid-cols-1 gap-x-3 gap-y-1.5 sm:grid-cols-2">
                            {PASSWORD_RULES.map((rule, index) => {
                              const passed = rule.test(password)
                              return (
                                <li
                                  key={rule.id}
                                  className={cn(
                                    'flex items-center gap-1.5 text-xs leading-tight transition-colors',
                                    index === PASSWORD_RULES.length - 1 && 'sm:col-span-2',
                                    passed
                                      ? 'font-medium text-[#175441]'
                                      : 'text-muted-foreground',
                                  )}
                                >
                                  <Check
                                    className={cn(
                                      'size-3.5 shrink-0',
                                      passed ? 'text-[#175441]' : 'text-muted-foreground/50',
                                    )}
                                    aria-hidden="true"
                                  />
                                  <span>{rule.label}</span>
                                </li>
                              )
                            })}
                          </ul>
                        </div>
                      )}
                    </div>

                    <Button
                      type="submit"
                      size="lg"
                      disabled={isSubmitting}
                      className="w-full bg-[#175441] font-semibold text-white hover:bg-[#114233]"
                    >
                      {isSubmitting ? (
                        <>
                          <Spinner />
                          <span>Signing in...</span>
                        </>
                      ) : (
                        'Sign In'
                      )}
                    </Button>
                  </form>
                </CardContent>
              </>
            ) : (
              <>
                <CardHeader className="space-y-2 px-7 pt-7 pb-5">
                  <span className="w-fit rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-primary">
                    Account Recovery
                  </span>
                  <CardTitle className="text-2xl font-bold tracking-tight text-foreground">
                    Reset your password
                  </CardTitle>
                  <CardDescription className="text-sm leading-relaxed text-muted-foreground">
                    Enter your registered work email to receive a recovery link.
                  </CardDescription>
                </CardHeader>

                <CardContent className="px-7 pb-7">
                  <form className="space-y-5" onSubmit={handleForgotSubmit} noValidate>
                    {resetSuccess && (
                      <div
                        role="status"
                        className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-900"
                      >
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-700" />
                        <span>{resetSuccess}</span>
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label htmlFor="reset-email">Email</Label>
                      <div className="relative flex items-center">
                        <Mail
                          aria-hidden="true"
                          className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground"
                        />
                        <Input
                          id="reset-email"
                          name="resetEmail"
                          type="email"
                          autoComplete="email"
                          placeholder="name@servicecenter.in"
                          value={resetEmail}
                          onChange={(e) => handleResetEmailChange(e.target.value)}
                          onBlur={() => {
                            setResetTouched(true)
                            setResetError(validateEmail(resetEmail))
                          }}
                          aria-invalid={Boolean(resetError)}
                          aria-describedby={resetError ? 'reset-email-error' : undefined}
                          disabled={isResetting}
                          className="pl-10"
                        />
                      </div>
                      {resetError && (
                        <p
                          id="reset-email-error"
                          role="alert"
                          className="flex items-start gap-1.5 text-xs font-medium leading-snug text-destructive"
                        >
                          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                          <span>{resetError}</span>
                        </p>
                      )}
                    </div>

                    <div className="space-y-2.5">
                      <Button
                        type="submit"
                        size="lg"
                        disabled={isResetting}
                        className="w-full bg-[#175441] font-semibold text-white hover:bg-[#114233]"
                      >
                        {isResetting ? (
                          <>
                            <Spinner />
                            <span>Sending link...</span>
                          </>
                        ) : (
                          'Send Recovery Link'
                        )}
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="lg"
                        disabled={isResetting}
                        onClick={switchToLogin}
                        className="w-full"
                      >
                        <ArrowLeft className="size-4" aria-hidden="true" />
                        <span>Back to Sign In</span>
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </>
            )}
          </Card>
        </div>
      </section>
    </div>
  )
}
