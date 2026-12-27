import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [authError, setAuthError] = useState('');
  const [verificationPending, setVerificationPending] = useState(false);
  const [verificationBusy, setVerificationBusy] = useState(false);
  const [verificationMessage, setVerificationMessage] = useState('');

  const {
    currentUser,
    emailVerified,
    signIn,
    signUp,
    resendVerification,
    refreshEmailVerification,
    signInWithGoogle,
    signInDemo,
    resetPassword,
    logOut,
  } = useAuth();
  const navigate = useNavigate();
  const awaitingVerification = verificationPending || (!!currentUser && !emailVerified);

  useEffect(() => {
    if (!verificationPending || !currentUser || !emailVerified) return;
    navigate('/dashboard', { replace: true });
  }, [currentUser, emailVerified, navigate, verificationPending]);

  useEffect(() => {
    if (!awaitingVerification || !currentUser || emailVerified) return;

    let checking = false;
    const checkVerification = async () => {
      if (checking) return;
      checking = true;
      try {
        if (await refreshEmailVerification()) {
          setVerificationPending(false);
          navigate('/dashboard', { replace: true });
        }
      } catch (error) {
        console.error('Could not refresh email verification status.', error);
      } finally {
        checking = false;
      }
    };

    const interval = window.setInterval(() => { void checkVerification(); }, 3000);
    return () => window.clearInterval(interval);
  }, [awaitingVerification, currentUser, emailVerified, navigate, refreshEmailVerification]);

  function validate() {
    const e: Record<string, string> = {};
    if (creatingAccount && !name.trim()) e.name = 'Your name is required';
    if (!email) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Enter a valid email address';
    if (!password) e.password = 'Password is required';
    else if (creatingAccount && password.length < 6) e.password = 'Use at least 6 characters';
    return e;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setErrors({});
    setLoading(true);
    try {
      if (creatingAccount) {
        await signUp(email, password, name.trim());
        setVerificationPending(true);
        setVerificationMessage(`We sent a verification link to ${email}. Check your inbox and spam folder. This page will continue automatically after you verify.`);
      } else {
        await signIn(email, password);
        navigate('/dashboard');
      }
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/email-already-in-use') {
        setAuthError('An account already exists for this email. Sign in instead.');
      } else if (code === 'auth/weak-password') {
        setAuthError('Choose a stronger password with at least 6 characters.');
      } else if (code === 'auth/user-not-found' || code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        setAuthError('Incorrect email or password. Please try again.');
      } else if (code === 'auth/too-many-requests') {
        setAuthError('Too many attempts. Please wait a moment before trying again.');
      } else if (code === 'auth/email-not-verified') {
        setVerificationPending(true);
        setVerificationMessage(`Verify ${email} before signing in. Check your inbox and spam folder, or resend the verification email below.`);
        setAuthError('');
      } else if (code === 'auth/verification-email-send-failed') {
        setVerificationPending(true);
        setVerificationMessage(`Your account was created, but we could not send the verification email to ${email}. Check your inbox/spam, then try resending below.`);
        setAuthError('If resending also fails, check that this app domain is authorized in Firebase Authentication.');
      } else {
        setAuthError('Sign in failed. Please check your credentials and try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleResendVerification() {
    const verificationEmail = email || currentUser?.email || '';
    if (!verificationEmail || (!currentUser && !password)) {
      setVerificationMessage('Enter the account email and password on the sign-in form, then try resending.');
      setVerificationPending(false);
      return;
    }

    setVerificationBusy(true);
    setAuthError('');
    try {
      const verified = await resendVerification(verificationEmail, password);
      if (verified) {
        setVerificationPending(false);
        navigate('/dashboard', { replace: true });
      } else {
        setVerificationMessage(`A new verification link was sent to ${verificationEmail}. Check your inbox and spam folder.`);
      }
    } catch (error: unknown) {
      const code = typeof error === 'object' && error !== null && 'code' in error
        ? String(error.code)
        : '';
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        setAuthError('Enter the correct password for this account to resend the verification email.');
        setVerificationPending(false);
      } else {
        setAuthError('Could not resend the verification email. Please check your credentials and try again.');
      }
    } finally {
      setVerificationBusy(false);
    }
  }

  async function handleBackToSignIn() {
    try {
      if (currentUser && !emailVerified) await logOut();
      setVerificationPending(false);
      setVerificationMessage('');
      setAuthError('');
    } catch {
      setAuthError('Could not return to sign in. Please reload the page and try again.');
    }
  }

  async function handlePasswordReset() {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErrors({ email: 'Enter a valid email address to reset your password' });
      return;
    }
    try {
      await resetPassword(email);
      setAuthError('Password reset email sent. Check your inbox.');
    } catch (err: any) {
      setAuthError(err?.message || 'Could not send a password reset email.');
    }
  }

  async function handleGoogle() {
    setAuthError('');
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
      navigate('/dashboard');
    } catch {
      setAuthError('Google sign-in failed. Please try again.');
    } finally {
      setGoogleLoading(false);
    }
  }

  async function handleDemo() {
    setAuthError('');
    setDemoLoading(true);
    try {
      await signInDemo();
      navigate('/dashboard');
    } catch {
      setAuthError('Demo access is unavailable. Enable Anonymous sign-in in Firebase Authentication and try again.');
    } finally {
      setDemoLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-[52%] bg-[#13102A] flex-col relative overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#6B4EFF] rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-72 h-72 bg-[#A99AFF] rounded-full blur-3xl translate-y-1/3 -translate-x-1/3" />
        </div>

        {/* Grid visual */}
        <div className="absolute inset-0 opacity-5"
          style={{
            backgroundImage: `linear-gradient(#6B4EFF 1px, transparent 1px), linear-gradient(90deg, #6B4EFF 1px, transparent 1px)`,
            backgroundSize: '48px 48px'
          }}
        />

        <div className="relative z-10 flex flex-col h-full p-12">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white overflow-hidden">
              <img src="/logo.jpeg" alt="" className="h-full w-full object-cover" />
            </div>
            <div>
              <p className="text-white font-bold text-lg tracking-wide">LABCARE</p>
              <p className="text-[#6B5B9E] text-[10px] tracking-widest uppercase">by <a href="https://souel.in" target="_blank" rel="noopener noreferrer" className="hover:text-white focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#A99AFF]">Souel</a></p>
            </div>
          </div>

          {/* Main content */}
          <div className="flex-1 flex flex-col justify-center max-w-md">
            <h1 className="text-[42px] font-bold text-white leading-tight mb-4">
              Your laboratory,<br />under control.
            </h1>
            <p className="text-[#9B96B8] text-[15px] leading-relaxed mb-10">
              A complete management platform for school laboratories. Track every component, instrument, and consumable from a single organised workspace.
            </p>

            {/* Feature pills */}
            <div className="flex flex-wrap gap-2">
              {['Inventory Tracking', 'Issue & Return', 'Maintenance Records', 'Team Access', 'Usage Reports'].map(f => (
                <span key={f} className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-full text-xs text-[#B9B4CD] font-medium">
                  {f}
                </span>
              ))}
            </div>
          </div>

          {/* Inventory visual cards */}
          <div className="grid grid-cols-2 gap-3 mb-8">
            {[
              { label: 'ESP32 Board', code: 'ELEC-001', qty: 24, status: 'Available', color: '#16866A', bg: '#E7F6EF' },
              { label: 'SG90 Servo', code: 'ROBO-002', qty: 18, status: 'In Use', color: '#4387D8', bg: '#EAF3FF' },
              { label: 'Jumper Wires', code: 'ELEC-004', qty: 3, status: 'Low Stock', color: '#D88A1D', bg: '#FFF5E4' },
              { label: 'Oscilloscope', code: 'TOOL-003', qty: 2, status: 'Maintenance', color: '#D84C5A', bg: '#FDECEF' },
            ].map(item => (
              <div key={item.code} className="bg-white/5 border border-white/10 rounded-xl p-3 backdrop-blur-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-white text-xs font-medium">{item.label}</span>
                  <span className="text-[#6B6485] text-[10px]">{item.code}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-white font-bold text-lg">{item.qty}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-medium" style={{ backgroundColor: item.bg + '30', color: item.color }}>
                    {item.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 lg:w-[48%] flex items-center justify-center p-6 bg-[#F6F7FB]">
        <div className="w-full max-w-[400px]">
          {/* Mobile logo */}
          <div className="flex flex-col items-start mb-8 lg:hidden">
            <img src="/logo-text.jpeg" alt="LabCare" className="h-[76px] w-[150px] object-cover object-center mix-blend-multiply" />
            <p className="text-[#A4A1B2] text-[10px] tracking-widest uppercase -mt-2">by <a href="https://souel.in" target="_blank" rel="noopener noreferrer" className="hover:text-[#6B4EFF] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#6B4EFF]">Souel</a></p>
          </div>

          {awaitingVerification ? (
            <div className="rounded-xl border border-[#E8E6F0] bg-white p-5">
              <div aria-hidden="true" className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEEAFE] text-[#6B4EFF]">
                <Mail size={26} strokeWidth={1.8} />
              </div>
              <h2 className="text-xl font-bold text-[#1B1930]">Verify your email</h2>
              <p className="mt-2 text-sm leading-6 text-[#77758B]" role="status">
                {verificationMessage || `Verify ${currentUser?.email || email} to continue. Check your inbox and spam folder, or resend the verification email below.`}
              </p>
              {authError && <p className="mt-3 text-sm text-[#D84C5A]" role="alert">{authError}</p>}
              <div className="mt-5 flex flex-col gap-2">
                <Button type="button" variant="primary" fullWidth loading={verificationBusy} onClick={handleResendVerification}>
                  Resend verification email
                </Button>
                <button
                  type="button"
                  onClick={() => { void handleBackToSignIn(); }}
                  className="py-2 text-sm font-medium text-[#6B4EFF] hover:text-[#593CEB]"
                >
                  Back to sign in
                </button>
              </div>
            </div>
          ) : <>
          <h2 className="text-2xl font-bold text-[#1B1930] mb-1">{creatingAccount ? 'Create your account' : 'Sign in'}</h2>
          <p className="text-sm text-[#77758B] mb-7">{creatingAccount ? 'Start by creating an administrator account for your school.' : 'Access your laboratory workspace'}</p>

          {authError && (
            <div className="mb-5 p-3 bg-[#FDECEF] border border-[#D84C5A]/20 rounded-[9px] text-sm text-[#D84C5A]">
              {authError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {creatingAccount && <Input label="Full name" value={name} onChange={e => setName(e.target.value)} error={errors.name} placeholder="Your name" autoComplete="name" required />}
            <Input
              label="Email address"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              error={errors.email}
              placeholder="you@school.edu"
              icon={<Mail size={15} />}
              required
              autoComplete="email"
            />

            <div>
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                error={errors.password}
                placeholder="Enter your password"
                icon={<Lock size={15} />}
                iconRight={
                  <button type="button" onClick={() => setShowPassword(p => !p)} className="text-[#A4A1B2] hover:text-[#77758B]">
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                }
                required
                autoComplete="current-password"
              />
              <div className="flex justify-end mt-1.5">
                <button type="button" onClick={handlePasswordReset} className="text-xs text-[#6B4EFF] hover:text-[#593CEB] font-medium">
                  Forgot password?
                </button>
              </div>
            </div>

            <Button type="submit" variant="primary" fullWidth loading={loading} className="mt-2">
              {creatingAccount ? 'Create account' : 'Sign in'}
            </Button>
          </form>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E8E6F0]" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-[#F6F7FB] px-3 text-xs text-[#A4A1B2]">or continue with</span>
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            fullWidth
            loading={googleLoading}
            onClick={handleGoogle}
            icon={
              <svg width="16" height="16" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
            }
          >
            Continue with Google
          </Button>

          <Button type="button" variant="ghost" fullWidth loading={demoLoading} onClick={handleDemo} className="mt-3">
            Explore the read-only demo workspace
          </Button>

          <p className="text-center mt-6 text-sm text-[#77758B]">
            {creatingAccount ? 'Already have an account? ' : 'New to LabCare? '}
            <button type="button" onClick={() => { setCreatingAccount(value => !value); setErrors({}); setAuthError(''); }} className="text-[#6B4EFF] font-medium hover:text-[#593CEB]">
              {creatingAccount ? 'Sign in' : 'Create a school workspace'}
            </button>
          </p>

          <p className="text-center mt-5 text-[11px] text-[#A4A1B2]">
            By signing in you agree to the{' '}
            <a href="#" className="underline underline-offset-2">Terms of Service</a>{' '}
            and{' '}
            <a href="#" className="underline underline-offset-2">Privacy Policy</a>.
          </p>
          </>}
        </div>
      </div>
    </div>
  );
}
