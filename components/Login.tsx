import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Target,
  TrendingUp,
} from 'lucide-react';
import { AppTheme, AppView, User } from '../types';
import {
  formatAuthError,
  loginUser,
  loginWithGoogle,
  resetPassword,
} from '../services/authService';
import OnboardingWizard from './OnboardingWizard';

interface LoginProps {
  onLogin: (user: User) => void;
  onNavigate: (view: AppView, params?: any) => void;
  appTheme?: AppTheme;
}

const Login: React.FC<LoginProps> = ({ onLogin, appTheme = 'obsidian' }) => {
  const isLight = appTheme === 'light';
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (mode === 'signup') {
    return (
      <OnboardingWizard
        appTheme={appTheme}
        onBackToLogin={() => {
          setMode('login');
          setError(null);
        }}
        onComplete={(completedUser) => onLogin(completedUser)}
      />
    );
  }

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setIsLoading(true);
    try {
      const user = await loginUser(email.trim(), password, rememberMe);
      onLogin(user);
    } catch (err: any) {
      setError(formatAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter the email address linked to your Eduko account.');
      return;
    }
    setIsLoading(true);
    try {
      await resetPassword(email.trim());
      setInfo('Password reset link sent! Please check your inbox and spam folder.');
    } catch (err: any) {
      setError(formatAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setError(null);
    setInfo(null);
    try {
      const user = await loginWithGoogle(rememberMe);
      onLogin(user);
    } catch (err: any) {
      setError(formatAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const pageBg = 'text-white';
  const surface = 'card-glass';
  const inputCls =
    'bg-white/[0.04] border-white/10 text-white placeholder:text-zinc-500 focus:border-[#00d1ff]/60';
  const muted = 'text-zinc-400';

  return (
    <div className={`min-h-[85dvh] w-full flex items-center justify-center p-2 sm:p-6 ${pageBg}`}>
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-white/10 shadow-2xl card-glass">
        {/* Left Brand & Educational Composition */}
        <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-between gap-10 bg-white/[0.02] border-b lg:border-b-0 lg:border-r border-white/10">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="sidebar-brand-mark w-10 h-10 rounded-xl bg-[#00d1ff] text-zinc-950 font-black text-lg flex items-center justify-center shadow-[0_0_22px_rgba(0,209,255,0.4)]">
                E
              </div>
              <div>
                <p className="sidebar-brand-name text-base font-bold tracking-tight leading-none text-[#00d1ff]">eduko.ai</p>
                <p className={`text-[11px] mt-1 ${muted}`}>Personalized Academic Platform</p>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight leading-snug text-white">
                Structured preparation built around how you learn.
              </h2>
              <p className={`text-sm leading-relaxed ${muted}`}>
                One focused workspace for your subjects, daily targets, mock exams, past papers,
                and interactive AI tutoring.
              </p>
            </div>
          </div>

          {/* Crisp UI-composed Personalized Learning Preview */}
          <div className="space-y-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#00d1ff]/12 border border-[#00d1ff]/25 text-[#00d1ff] flex items-center justify-center">
                  <Target size={18} />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">Adaptive Study Plan</p>
                  <p className={`text-[11px] ${muted}`}>Tailored to your exam & daily schedule</p>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-[#00d1ff]">Active</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-1.5">
                <BookOpen size={16} className="text-[#00d1ff]" />
                <p className="text-xs font-bold text-white">Smart Notes</p>
                <p className={`text-[11px] ${muted}`}>Structured by syllabus & weak topics</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-1.5">
                <TrendingUp size={16} className="text-emerald-400" />
                <p className="text-xs font-bold text-white">Progress Insights</p>
                <p className={`text-[11px] ${muted}`}>Track streaks, accuracy & readiness</p>
              </div>
            </div>
          </div>

          <p className={`text-xs flex items-center gap-2 ${muted}`}>
            <ShieldCheck size={15} className="text-emerald-400 shrink-0" />
            Protected by Firebase Authentication and encrypted student records.
          </p>
        </div>

        {/* Right Auth Form */}
        <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center">
          <div className="w-full max-w-sm mx-auto space-y-6">
            <div className="space-y-2">
              <h1 className="text-2xl font-bold tracking-tight">
                {mode === 'forgot'
                  ? 'Reset your password'
                  : 'Welcome back to your learning space.'}
              </h1>
              <p className={`text-sm ${muted}`}>
                {mode === 'forgot'
                  ? 'Enter your registered email and we will send a secure reset link.'
                  : "Your goals haven't changed. Let's make progress today."}
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-medium flex items-start gap-2">
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
            {info && (
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-medium flex items-start gap-2">
                <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
                <span>{info}</span>
              </div>
            )}

            {mode === 'login' ? (
              <>
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={isLoading}
                  className="w-full py-2.5 px-4 rounded-xl border border-white/15 bg-white/[0.05] hover:bg-white/[0.1] text-white text-sm font-semibold flex items-center justify-center gap-3 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  </svg>
                  Continue with Google
                </button>

                <div className="relative flex items-center justify-center">
                  <div className="w-full h-px bg-white/10" />
                  <span className={`login-divider-chip absolute px-3 text-[11px] font-medium ${muted} ${isLight ? 'bg-white' : 'bg-[#0c0c0c]'}`}>
                    or sign in with email
                  </span>
                </div>

                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <label className="block space-y-1.5 text-xs font-semibold">
                    <span>Email address</span>
                    <div className="relative">
                      <Mail size={15} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${muted}`} />
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className={`w-full rounded-xl border pl-10 pr-3.5 py-2.5 text-sm outline-none transition-colors ${inputCls}`}
                      />
                    </div>
                  </label>

                  <label className="block space-y-1.5 text-xs font-semibold">
                    <div className="flex items-center justify-between">
                      <span>Password</span>
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setError(null);
                          setInfo(null);
                        }}
                        className="text-[#00d1ff] hover:underline font-medium cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock size={15} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${muted}`} />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className={`w-full rounded-xl border pl-10 pr-10 py-2.5 text-sm outline-none transition-colors ${inputCls}`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className={`absolute right-3 top-1/2 -translate-y-1/2 ${muted}`}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </label>

                  <label className="flex items-center gap-2 text-xs cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-zinc-400 accent-[#00d1ff]"
                    />
                    <span className={muted}>Keep me signed in on this device</span>
                  </label>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-zinc-950 text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 shadow-lg shadow-cyan-500/20 cursor-pointer"
                  >
                    {isLoading && <Loader2 size={16} className="animate-spin" />}
                    Sign In
                    <ArrowRight size={15} />
                  </button>
                </form>

                <p className={`text-center text-xs pt-2 ${muted}`}>
                  New to Eduko?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setError(null);
                      setInfo(null);
                    }}
                    className="text-[#00d1ff] font-semibold hover:underline cursor-pointer"
                  >
                    Create your student account
                  </button>
                </p>
              </>
            ) : (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <label className="block space-y-1.5 text-xs font-semibold">
                  <span>Email address</span>
                  <div className="relative">
                    <Mail size={15} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${muted}`} />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className={`w-full rounded-xl border pl-10 pr-3.5 py-2.5 text-sm outline-none transition-colors ${inputCls}`}
                    />
                  </div>
                </label>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-zinc-950 text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 shadow-lg shadow-cyan-500/20 cursor-pointer"
                >
                  {isLoading && <Loader2 size={16} className="animate-spin" />}
                  Send Reset Link
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                    setInfo(null);
                  }}
                  className={`w-full text-center text-xs font-semibold ${muted} hover:text-[#00d1ff] cursor-pointer`}
                >
                  Back to Sign In
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
