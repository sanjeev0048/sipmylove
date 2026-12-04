import React, { useState } from 'react';
import { Heart } from 'lucide-react';
import { useApp } from '../context/AppContext';

const AuthPage = ({ mode }) => {
  const {
    setCurrentPage,
    signIn,
    signUp,
    forgotPassword,
    resetPassword,
  } = useApp();

  const [selectedRole, setSelectedRole] = useState('girlfriend');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const inputClass =
    "w-full px-4 py-3 text-xs text-gray-900 bg-white max-md:!text-white max-md:!bg-white/10 placeholder:text-gray-400 max-md:placeholder:text-pink-200/60 caret-rose-500 border border-rose-200 max-md:border-pink-300/30 rounded-2xl focus:outline-none focus:ring-2 focus:ring-rose-300";

  const labelClass =
    "text-xs font-bold text-rose-800 max-md:text-pink-100 block mb-1";

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      if (mode === 'login') {
        await signIn({ email, password });
        setCurrentPage('dashboard');
      } else if (mode === 'signup') {
        const res = await signUp({
          email,
          password,
          fullName,
          role: selectedRole,
        });

        if (res?.session) {
          setCurrentPage('dashboard');
        } else {
          setSuccessMsg(
            'Account created! Please check your email to confirm your account, then sign in.'
          );
        }
      } else if (mode === 'forgot') {
        await forgotPassword(email);
        setSuccessMsg(
          'Password reset link sent! Please check your inbox.'
        );
      } else if (mode === 'reset') {
        await resetPassword(password);
        setSuccessMsg('Password updated successfully!');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const titleMap = {
    login: 'Welcome Back ❤️',
    signup: 'Join SipMyLove ❤️',
    forgot: 'Forgot Password 💌',
    reset: 'Set New Password 🔐',
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-3 sm:px-4 py-8 sm:py-12 bg-gradient-to-b from-rose-50/60 to-pink-50/30 max-md:from-[#120714] max-md:to-[#1d0a22]">
      <div className="bg-white/80 backdrop-blur-xl max-w-md w-full rounded-3xl max-md:rounded-[28px] p-5 sm:p-8 border border-rose-100 max-md:bg-white/[0.07] max-md:border-pink-300/20 max-md:shadow-[0_14px_40px_-10px_rgba(244,63,94,0.35)] shadow-xl space-y-6">

        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-rose-500 max-md:bg-gradient-to-tr max-md:from-rose-500 max-md:to-fuchsia-500 rounded-2xl flex items-center justify-center mx-auto text-white shadow-md shadow-rose-200 max-md:shadow-rose-500/40">
            <Heart className="w-6 h-6 fill-white" />
          </div>

          <h2 className="text-2xl font-black text-rose-900 max-md:text-rose-50 font-serif">
            {titleMap[mode] || 'Welcome ❤️'}
          </h2>

          <p className="text-xs text-rose-500 max-md:text-pink-200/80">
            {mode === 'login' &&
              'Enter your details to open your private hydration portal'}

            {mode === 'signup' &&
              'Create an account to start sharing hydration love'}

            {mode === 'forgot' &&
              'Enter your email and we will send a password reset link'}

            {mode === 'reset' &&
              'Choose a strong new password for your account'}
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-semibold">
            {successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">

          {mode === 'signup' && (
            <>
              <div>
                <label className={labelClass}>
                  Select Role
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedRole('girlfriend')}
                    className={`py-2.5 rounded-xl text-xs font-bold border transition-all ${
                      selectedRole === 'girlfriend'
                        ? 'bg-rose-500 text-white border-rose-500 shadow-sm'
                        : 'bg-white text-rose-700 border-rose-200'
                    }`}
                  >
                    Girlfriend 💕
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedRole('boyfriend')}
                    className={`py-2.5 rounded-xl text-xs font-bold border transition-all ${
                      selectedRole === 'boyfriend'
                        ? 'bg-sky-500 text-white border-sky-500 shadow-sm'
                        : 'bg-white text-sky-700 border-sky-200'
                    }`}
                  >
                    Boyfriend 💙
                  </button>
                </div>
              </div>

              <div>
                <label className={labelClass}>
                  Your Name
                </label>

                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your sweet name"
                  className={inputClass}
                  autoComplete="name"
                />
              </div>
            </>
          )}

          {mode !== 'reset' && (
            <div>
              <label className={labelClass}>
                Email Address
              </label>

              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="love@sipmylove.com"
                className={inputClass}
                autoComplete="email"
              />
            </div>
          )}

          {mode !== 'forgot' && (
            <div>
              <label className={labelClass}>
                {mode === 'reset' ? 'New Password' : 'Password'}
              </label>

              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={inputClass}
                autoComplete={
                  mode === 'login'
                    ? 'current-password'
                    : 'new-password'
                }
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-gradient-to-r from-rose-500 to-pink-500 max-md:from-rose-500 max-md:via-pink-500 max-md:to-fuchsia-500 text-white font-bold text-xs rounded-full md:rounded-2xl shadow-lg shadow-rose-200 max-md:shadow-[0_8px_24px_rgba(244,63,94,0.4)] hover:opacity-95 disabled:opacity-60 transition-all mt-2"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : mode === 'signup'
                  ? 'Create Account'
                  : mode === 'forgot'
                    ? 'Send Reset Link'
                    : 'Update Password'}
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-rose-500 max-md:text-pink-200/80 pt-2 border-t border-rose-100 max-md:border-pink-300/15">

          {mode === 'login' ? (
            <>
              <button
                type="button"
                onClick={() => setCurrentPage('forgot')}
                className="hover:underline"
              >
                Forgot password?
              </button>

              <button
                type="button"
                onClick={() => setCurrentPage('signup')}
                className="font-bold hover:underline"
              >
                Create account
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setCurrentPage('login')}
              className="font-bold hover:underline mx-auto"
            >
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthPage;