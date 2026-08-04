import React, { useState, useEffect } from 'react';
import emailjs from '@emailjs/browser';
import { ScreenId, TransitionType } from '../../types';
import { signInWithSupabase, signUpWithSupabase } from '../../services/authService';
import { deleteProfileByEmail, fetchStaffSsoSettings, saveStaffSsoSettings } from '../../services/profileService';

// ── EmailJS Configuration ──────────────────────────────────────
const EMAILJS_SERVICE_ID  = 'service_g89emy7';
const EMAILJS_TEMPLATE_ID = 'template_lhxpmyn';
const EMAILJS_PUBLIC_KEY  = 'noE_Del7NQQiDXtgH';

interface LoginScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onNavigate }) => {
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');

  // Sign In State
  const [email, setEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [showSignInPassword, setShowSignInPassword] = useState(false);
  const [signInError, setSignInError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // OTP System State
  const [isOtpModalOpen, setIsOtpModalOpen] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');
  const [isOtpVerifying, setIsOtpVerifying] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  // Sign Up State
  const [signUpName, setSignUpName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpStudentId, setSignUpStudentId] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [signUpConfirmPassword, setSignUpConfirmPassword] = useState('');
  const [signUpError, setSignUpError] = useState('');
  const [isSignUpSubmitting, setIsSignUpSubmitting] = useState(false);
  const [signUpSuccess, setSignUpSuccess] = useState(false);

  // Staff SSO Password Step State
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [staffError, setStaffError] = useState('');
  const [isStaffSubmitting, setIsStaffSubmitting] = useState(false);

  // OTP Countdown Timer Effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [resendTimer]);

  // Handle Password Sign In
  const handlePasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignInError('');

    if (!email.includes('.edu')) {
      setSignInError('Please enter a valid university email (.edu domain required).');
      return;
    }
    if (!signInPassword) {
      setSignInError('Please enter your account password.');
      return;
    }

    setIsSubmitting(true);

    try {
      const profile = await signInWithSupabase({
        email: email.trim(),
        password: signInPassword,
      });

      localStorage.setItem('user_profile_name', profile.name || 'Student User');
      localStorage.setItem('user_profile_email', profile.email || email.trim());
      localStorage.setItem('user_profile_id', profile.student_id || '');
      localStorage.setItem('user_profile_role', profile.role || 'Student');
      localStorage.setItem('user_profile_avatar', profile.avatar_url || '');

      onNavigate('dashboard_3d', 'push');
    } catch (err: any) {
      console.error('Sign in error:', err);
      setSignInError(err?.message || 'Unable to sign in. Please check your email and password.');
    } finally {
      setIsSubmitting(false);
    }
  };



  const handleResetAccount = async () => {
    if (!email.trim()) {
      setSignInError('Enter your email first, then reset the account.');
      return;
    }

    setIsSubmitting(true);
    setSignInError('');

    try {
      const deleted = await deleteProfileByEmail(email);
      if (!deleted) {
        throw new Error('Unable to reset account from database.');
      }

      localStorage.removeItem('user_profile_name');
      localStorage.removeItem('user_profile_email');
      localStorage.removeItem('user_profile_id');
      localStorage.removeItem('user_profile_role');
      localStorage.removeItem('user_profile_avatar');
      setSignInPassword('');
      setAuthMode('signup');
    } catch (err: any) {
      console.error('Reset account error:', err);
      setSignInError(err?.message || 'Unable to reset account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Verify OTP for Sign Up
  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpInput.trim()) {
      setOtpError('Please enter the 6-digit OTP code.');
      return;
    }

    if (otpInput.trim() !== generatedOtp) {
      setOtpError('Invalid OTP code. Please check your email and try again.');
      return;
    }

    setOtpError('');
    setIsOtpVerifying(true);

    setTimeout(async () => {
      try {
        setIsOtpVerifying(false);
        setIsOtpModalOpen(false);

        const createdProfile = await signUpWithSupabase({
          name: signUpName.trim() || 'Student User',
          email: (signUpEmail || email).trim(),
          studentId: signUpStudentId.trim(),
          password: signUpPassword,
        });

        localStorage.setItem('user_profile_name', createdProfile.name || 'Student User');
        localStorage.setItem('user_profile_email', createdProfile.email || (signUpEmail || email).trim());
        localStorage.setItem('user_profile_id', createdProfile.student_id || signUpStudentId.trim());
        localStorage.setItem('user_profile_role', createdProfile.role || 'Student');
        localStorage.setItem('user_profile_avatar', createdProfile.avatar_url || '');

        onNavigate('dashboard_3d', 'push');
      } catch (err: any) {
        console.error('Sign up error:', err);
        setSignUpError(err?.message || 'Unable to create your account right now.');
      }
    }, 800);
  };

  // Handle Sign Up Submission -> Trigger Email OTP
  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signUpName.trim()) {
      setSignUpError('Full name is required.');
      return;
    }
    if (!signUpEmail.includes('.edu')) {
      setSignUpError('Valid university email (.edu) is required.');
      return;
    }
    if (signUpPassword.length < 4) {
      setSignUpError('Password must be at least 4 characters long.');
      return;
    }
    if (signUpPassword !== signUpConfirmPassword) {
      setSignUpError('Passwords do not match.');
      return;
    }

    setSignUpError('');
    setIsSignUpSubmitting(true);

    // Generate a 6-digit OTP for Sign Up verification
    const newOtp = Math.floor(100000 + Math.random() * 900000).toString();

    try {
      // Send OTP to user's sign-up email via EmailJS
      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        {
          to_email: signUpEmail.trim(),
          otp_code: newOtp,
        },
        EMAILJS_PUBLIC_KEY
      );

      setGeneratedOtp(newOtp);
      setEmail(signUpEmail.trim()); // Sync target email for modal
      setOtpInput('');
      setOtpError('');
      setIsOtpModalOpen(true);
      setResendTimer(60);
    } catch (err: any) {
      console.error('Sign up EmailJS error:', err);
      const errMsg = err?.text || err?.message || 'Failed to send OTP email.';
      setSignUpError(`Email OTP Error: ${errMsg}`);
    } finally {
      setIsSignUpSubmitting(false);
    }
  };

  // Staff SSO Submit
  const handleStaffSSOSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = staffEmail.trim().toLowerCase();

    if (!trimmedEmail) {
      setStaffError('Enter your staff email to continue.');
      return;
    }

    const settings = await fetchStaffSsoSettings();
    const defaultAllowedEmails = ['wasi62279@gmail.com'];
    const storedAllowedEmails = Array.isArray(settings?.allowed_emails) ? settings?.allowed_emails : [];
    const allowedStaffEmails = Array.from(
      new Set([...storedAllowedEmails, ...defaultAllowedEmails].map((email) => (email || '').trim().toLowerCase()).filter(Boolean))
    );
    const currentPass = settings?.password?.trim() || 'wasishah';
    const isDefaultStaff = trimmedEmail === 'wasi62279@gmail.com' && staffPassword === 'wasishah';

    if (!allowedStaffEmails.includes(trimmedEmail) && !isDefaultStaff) {
      setStaffError('This email is not authorized for Staff SSO access.');
      return;
    }

    if (staffPassword !== currentPass && !isDefaultStaff) {
      setStaffError('Incorrect Staff SSO password. Please try again.');
      return;
    }

    setStaffError('');
    setIsStaffSubmitting(true);

    try {
      await saveStaffSsoSettings({
        password: currentPass,
        allowed_emails: allowedStaffEmails,
      });

      localStorage.setItem('user_profile_name', 'Staff User');
      localStorage.setItem('user_profile_email', trimmedEmail);
      localStorage.setItem('user_profile_role', 'Admin');
      localStorage.setItem('staff_sso_pass', currentPass);
      localStorage.setItem('staff_sso_emails', JSON.stringify(allowedStaffEmails));

      setTimeout(() => {
        setIsStaffSubmitting(false);
        setIsStaffModalOpen(false);
        onNavigate('admin_dashboard', 'push');
      }, 800);
    } catch (err: any) {
      console.error('Staff SSO save error:', err);
      setStaffError(err?.message || 'Unable to complete staff sign-in.');
      setIsStaffSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 font-sans bg-[#f8f9ff] text-[#0b1c30] relative overflow-hidden">
      {/* Main Container */}
      <main className="w-full max-w-md space-y-6 z-10">
        {/* Brand Identity Section */}
        <div className="text-center space-y-2 mb-6">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-[#002045] rounded-xl shadow-lg mb-3 transform -rotate-3 transition-transform hover:rotate-0">
            <span className="material-symbols-outlined text-white text-4xl">school</span>
          </div>
          <h1 className="text-3xl font-extrabold text-[#002045] tracking-tight">Lost & Found</h1>
          <p className="text-[#43474e] text-sm px-6">
            Reclaiming misplaced belongings within the university ecosystem.
          </p>
        </div>

        {/* Card */}
        <section className="glass-panel p-6 rounded-2xl shadow-xl space-y-5 bg-white/80 backdrop-blur-xl border border-white/40">
          <header className="flex items-center justify-between border-b border-slate-200/60 pb-3">
            <div>
              <h2 className="text-2xl font-bold text-[#002045]">
                {authMode === 'signin' ? 'Sign In' : 'Create Account'}
              </h2>
              <p className="text-[#43474e] text-xs mt-0.5">
                {authMode === 'signin'
                  ? 'Sign in with your email and password.'
                  : 'Join the University Lost & Found platform.'}
              </p>
            </div>
            <div className="flex bg-[#eff4ff] p-1 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setAuthMode('signin')}
                className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer transition-all ${
                  authMode === 'signin' ? 'bg-[#002045] text-white shadow-sm' : 'text-[#43474e]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('signup')}
                className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer transition-all ${
                  authMode === 'signup' ? 'bg-[#002045] text-white shadow-sm' : 'text-[#43474e]'
                }`}
              >
                Sign Up
              </button>
            </div>
          </header>

          {authMode === 'signin' ? (
            <div className="space-y-4">
              {signInError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-xs font-semibold flex items-center gap-2">
                  <span className="material-symbols-outlined text-sm">error</span>
                  <span>{signInError}</span>
                </div>
              )}

              {/* Password Login Form */}
              <form onSubmit={handlePasswordSignIn} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#002045] block">
                    University Email Address
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#74777f]">
                      <span className="material-symbols-outlined text-[20px]">alternate_email</span>
                    </span>
                    <input
                      className="w-full h-11 pl-10 pr-4 bg-white border border-[#c4c6cf] rounded-lg focus:ring-2 focus:ring-[#002045] focus:border-[#002045] transition-all text-sm outline-none"
                      placeholder="student@university.edu.pk"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#002045] block">
                    Account Password
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#74777f]">
                      <span className="material-symbols-outlined text-[20px]">lock</span>
                    </span>
                    <input
                      className="w-full h-11 pl-10 pr-10 bg-white border border-[#c4c6cf] rounded-lg focus:ring-2 focus:ring-[#002045] focus:border-[#002045] transition-all text-sm outline-none"
                      placeholder="Enter password"
                      type={showSignInPassword ? 'text' : 'password'}
                      value={signInPassword}
                      onChange={(e) => setSignInPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignInPassword(!showSignInPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#74777f] hover:text-[#002045] cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        {showSignInPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-12 mt-1 bg-[#002045] hover:bg-[#1a365d] active:scale-[0.98] text-white font-semibold text-sm rounded-lg shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <span className="material-symbols-outlined animate-spin text-[20px]">sync</span>
                      <span>Logging in...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In</span>
                      <span className="material-symbols-outlined text-[20px]">login</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleResetAccount}
                  disabled={isSubmitting}
                  className="w-full h-10 text-sm font-semibold text-[#002045] border border-[#c4c6cf] bg-white rounded-lg hover:bg-[#f3f6ff] transition-all cursor-pointer"
                >
                  Reset account / Forgot password
                </button>
              </form>
            </div>
          ) : (
            /* Sign Up Form */
            <form onSubmit={handleSignUpSubmit} className="space-y-3">
              {signUpSuccess && (
                <div className="p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-xs font-semibold flex items-center gap-2">
                  <span className="material-symbols-outlined text-sm">check_circle</span>
                  <span>Account created successfully! Logging you in...</span>
                </div>
              )}
              {signUpError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-xs font-semibold flex items-center gap-2">
                  <span className="material-symbols-outlined text-sm">error</span>
                  <span>{signUpError}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#002045] block">Full Name</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#74777f]">
                    <span className="material-symbols-outlined text-[20px]">person</span>
                  </span>
                  <input
                    type="text"
                    className="w-full h-11 pl-10 pr-4 bg-white border border-[#c4c6cf] rounded-lg focus:ring-2 focus:ring-[#002045] text-sm outline-none"
                    placeholder="e.g. Wasi Shah"
                    value={signUpName}
                    onChange={(e) => setSignUpName(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#002045] block">University Email</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#74777f]">
                    <span className="material-symbols-outlined text-[20px]">alternate_email</span>
                  </span>
                  <input
                    type="email"
                    className="w-full h-11 pl-10 pr-4 bg-white border border-[#c4c6cf] rounded-lg focus:ring-2 focus:ring-[#002045] text-sm outline-none"
                    placeholder="student@university.edu.pk"
                    value={signUpEmail}
                    onChange={(e) => setSignUpEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#002045] block">Student / Roll ID</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#74777f]">
                    <span className="material-symbols-outlined text-[20px]">badge</span>
                  </span>
                  <input
                    type="text"
                    className="w-full h-11 pl-10 pr-4 bg-white border border-[#c4c6cf] rounded-lg focus:ring-2 focus:ring-[#002045] text-sm outline-none"
                    placeholder="e.g. 2024-BSE-164"
                    value={signUpStudentId}
                    onChange={(e) => setSignUpStudentId(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#002045] block">Password</label>
                  <input
                    type="password"
                    className="w-full h-11 px-3 bg-white border border-[#c4c6cf] rounded-lg focus:ring-2 focus:ring-[#002045] text-sm outline-none"
                    placeholder="••••••••"
                    value={signUpPassword}
                    onChange={(e) => setSignUpPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#002045] block">Confirm</label>
                  <input
                    type="password"
                    className="w-full h-11 px-3 bg-white border border-[#c4c6cf] rounded-lg focus:ring-2 focus:ring-[#002045] text-sm outline-none"
                    placeholder="••••••••"
                    value={signUpConfirmPassword}
                    onChange={(e) => setSignUpConfirmPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSignUpSubmitting || signUpSuccess}
                className="w-full h-12 mt-2 bg-[#002045] hover:bg-[#1a365d] active:scale-[0.98] text-white font-semibold text-sm rounded-lg shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSignUpSubmitting ? (
                  <>
                    <span className="material-symbols-outlined animate-spin text-[20px]">sync</span>
                    <span>Creating Account...</span>
                  </>
                ) : signUpSuccess ? (
                  <>
                    <span className="material-symbols-outlined text-[20px]">check_circle</span>
                    <span>Success!</span>
                  </>
                ) : (
                  <>
                    <span>Create Account</span>
                    <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
                  </>
                )}
              </button>
            </form>
          )}

          <div className="relative flex py-2 items-center">
            <div className="flex-grow border-t border-[#c4c6cf]"></div>
            <span className="flex-shrink mx-4 text-[#74777f] font-semibold uppercase tracking-widest text-[10px]">
              Security Check
            </span>
            <div className="flex-grow border-t border-[#c4c6cf]"></div>
          </div>

          {/* Staff SSO Option */}
          <button
            type="button"
            onClick={() => {
              setStaffEmail(email.trim().toLowerCase());
              setStaffPassword('');
              setStaffError('');
              setIsStaffModalOpen(true);
            }}
            className="w-full h-11 border border-[#c4c6cf] rounded-lg font-semibold text-[#0b1c30] hover:bg-[#eff4ff] transition-colors flex items-center justify-center gap-2 group cursor-pointer"
          >
            <div className="w-5 h-5 bg-[#fed65b] rounded-sm flex items-center justify-center group-hover:scale-110 transition-transform">
              <span className="material-symbols-outlined text-[14px] text-[#745c00]">shield_person</span>
            </div>
            <span className="text-sm">University Staff SSO</span>
          </button>
        </section>

        {/* OTP Verification Modal */}
        {isOtpModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#dce9ff] flex items-center justify-center text-[#002045]">
                    <span className="material-symbols-outlined">mark_email_unread</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-[#002045]">Enter OTP Code</h3>
                    <p className="text-xs text-[#43474e]">
                      Sent to <span className="font-semibold text-[#002045]">{email}</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOtpModalOpen(false)}
                  className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-[#43474e] cursor-pointer"
                >
                  <span className="material-symbols-outlined text-xl">close</span>
                </button>
              </div>



              {otpError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-xs font-semibold flex items-center gap-2">
                  <span className="material-symbols-outlined text-sm">error</span>
                  <span>{otpError}</span>
                </div>
              )}

              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#002045] block text-center">
                    6-Digit Verification Code
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    autoFocus
                    value={otpInput}
                    onChange={(e) => {
                      setOtpInput(e.target.value.replace(/\D/g, ''));
                      if (otpError) setOtpError('');
                    }}
                    placeholder="123456"
                    className="w-full h-14 text-center text-2xl font-mono tracking-[0.5em] bg-[#f8f9ff] border-2 border-[#002045]/30 focus:border-[#002045] rounded-xl outline-none font-bold text-[#002045] transition-all"
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-[#74777f]">
                  <span>Didn't receive code?</span>
                  {resendTimer > 0 ? (
                    <span className="font-semibold text-[#002045]">Resend in {resendTimer}s</span>
                  ) : (
                    <button
                      type="button"
                      onClick={async () => {
                        const newOtp = Math.floor(100000 + Math.random() * 900000).toString();
                        setResendTimer(60);
                        setOtpError('');
                        try {
                          await emailjs.send(
                            EMAILJS_SERVICE_ID,
                            EMAILJS_TEMPLATE_ID,
                            { to_email: email, otp_code: newOtp },
                            EMAILJS_PUBLIC_KEY
                          );
                          setGeneratedOtp(newOtp);
                        } catch {
                          setOtpError('Failed to resend OTP. Please try again.');
                          setResendTimer(0);
                        }
                      }}
                      className="font-bold text-[#002045] hover:underline cursor-pointer"
                    >
                      Resend OTP
                    </button>
                  )}
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsOtpModalOpen(false)}
                    className="flex-1 h-11 border border-slate-300 hover:bg-slate-50 font-semibold text-sm rounded-lg text-[#43474e] transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isOtpVerifying}
                    className="flex-1 h-11 bg-[#002045] hover:bg-[#1a365d] text-white font-semibold text-sm rounded-lg shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                  >
                    {isOtpVerifying ? (
                      <>
                        <span className="material-symbols-outlined animate-spin text-[18px]">sync</span>
                        <span>Verifying...</span>
                      </>
                    ) : (
                      <>
                        <span>Verify & Sign In</span>
                        <span className="material-symbols-outlined text-[18px]">check_circle</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Staff SSO Password Modal */}
        {isStaffModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in duration-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-lg bg-[#fed65b]/30 flex items-center justify-center text-[#745c00]">
                    <span className="material-symbols-outlined">shield_person</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-[#002045]">Staff SSO Login</h3>
                    <p className="text-xs text-[#43474e]">Admin & Authorized Staff Access</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsStaffModalOpen(false)}
                  className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-[#43474e] cursor-pointer"
                >
                  <span className="material-symbols-outlined text-xl">close</span>
                </button>
              </div>

              <form onSubmit={handleStaffSSOSubmit} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#002045] block">
                    Staff Email
                  </label>
                  <input
                    type="email"
                    className="w-full h-11 px-3 bg-[#f8f9ff] border border-[#c4c6cf] rounded-lg focus:ring-2 focus:ring-[#002045] focus:border-[#002045] text-sm outline-none"
                    placeholder="Enter staff email"
                    value={staffEmail}
                    onChange={(e) => {
                      setStaffEmail(e.target.value);
                      if (staffError) setStaffError('');
                    }}
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#002045] block">
                    Staff SSO Password
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#74777f]">
                      <span className="material-symbols-outlined text-[20px]">lock</span>
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className={`w-full h-11 pl-10 pr-10 bg-[#f8f9ff] border ${
                        staffError ? 'border-red-500' : 'border-[#c4c6cf]'
                      } rounded-lg focus:ring-2 focus:ring-[#002045] focus:border-[#002045] text-sm outline-none`}
                      placeholder="Enter SSO password"
                      value={staffPassword}
                      onChange={(e) => {
                        setStaffPassword(e.target.value);
                        if (staffError) setStaffError('');
                      }}
                      required
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#74777f] hover:text-[#002045] cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                  {staffError && (
                    <div className="text-red-600 text-xs flex items-center gap-1 mt-1">
                      <span className="material-symbols-outlined text-xs">error</span>
                      {staffError}
                    </div>
                  )}
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsStaffModalOpen(false)}
                    className="flex-1 h-11 border border-slate-300 hover:bg-slate-50 font-semibold text-sm rounded-lg text-[#43474e] transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isStaffSubmitting}
                    className="flex-1 h-11 bg-[#002045] hover:bg-[#1a365d] text-white font-semibold text-sm rounded-lg shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isStaffSubmitting ? (
                      <>
                        <span className="material-symbols-outlined animate-spin text-[18px]">sync</span>
                        <span>Authenticating...</span>
                      </>
                    ) : (
                      <>
                        <span>Login</span>
                        <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Footer Links */}
        <footer className="text-center space-y-2">
          <p className="text-[#43474e] text-sm">
            {authMode === 'signin' ? (
              <>
                New here?{' '}
                <button
                  type="button"
                  onClick={() => setAuthMode('signup')}
                  className="text-[#002045] font-semibold hover:underline decoration-[#735c00] decoration-2 underline-offset-4 cursor-pointer"
                >
                  Sign up
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => setAuthMode('signin')}
                  className="text-[#002045] font-semibold hover:underline decoration-[#735c00] decoration-2 underline-offset-4 cursor-pointer"
                >
                  Sign in
                </button>
              </>
            )}
          </p>
          <div className="flex items-center justify-center gap-4 text-[#74777f] text-xs">
            <button type="button" className="hover:text-[#002045] transition-colors cursor-pointer">Help Center</button>
            <span className="w-1 h-1 bg-[#c4c6cf] rounded-full"></span>
            <button type="button" className="hover:text-[#002045] transition-colors cursor-pointer">Privacy Policy</button>
          </div>
        </footer>
      </main>

      {/* Background visual elements */}
      <div className="hidden lg:block fixed -bottom-10 -right-10 w-96 h-96 opacity-10 pointer-events-none">
        <div className="w-full h-full rounded-full bg-gradient-to-br from-[#002045] to-[#adc7f7]"></div>
      </div>
    </div>
  );
};
