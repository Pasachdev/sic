import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, KeyRound, Lock, Shield, UserRound } from 'lucide-react';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import {
  requestPasswordReset,
  verifyPasswordResetCode,
  completePasswordReset,
} from '../api/auth';

const stepCopy = {
  contact: {
    title: 'Reset your password',
    description: '',
  },
  otp: {
    title: 'Check your messages',
    description: 'Enter the six-digit verification code sent to your registered contact.',
  },
  password: {
    title: 'Choose a new password',
    description: 'Use at least eight characters for your new password.',
  },
  complete: {
    title: 'Password updated',
    description: 'Your password has been changed. Sign in using your new password.',
  },
};

export const ForgotPassword = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState('contact');
  const [contact, setContact] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const requestCode = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setIsSubmitting(true);
    try {
      const response = await requestPasswordReset(contact.trim());
      setChallengeId(response.challenge_id);
      setMessage(response.message);
      setStep('otp');
    } catch (requestError) {
      setError(requestError.response?.data?.detail || 'Could not request a reset code. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const verifyCode = async (event) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await verifyPasswordResetCode(challengeId, otp);
      setStep('password');
    } catch (verifyError) {
      setError(verifyError.response?.data?.detail || 'That code is invalid or has expired. Request a new code.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetPassword = async (event) => {
    event.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      await completePasswordReset(challengeId, password);
      setStep('complete');
    } catch (resetError) {
      setError(resetError.response?.data?.detail || 'Could not reset your password. Verify the code and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resendCode = async () => {
    setError('');
    setIsSubmitting(true);
    try {
      const response = await requestPasswordReset(contact.trim());
      setChallengeId(response.challenge_id);
      setOtp('');
      setMessage(response.message);
    } catch (requestError) {
      setError(requestError.response?.data?.detail || 'Could not resend the code. Please try again later.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentCopy = stepCopy[step];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8 selection:bg-blue-100 selection:text-blue-900">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-700 text-white shadow-md">
            <Shield className="h-6 w-6" />
          </div>
          <span className="text-2xl font-extrabold tracking-tight text-slate-900">
            Griev<span className="text-blue-700">Ease</span>
          </span>
        </Link>
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            {step === 'complete' ? <CheckCircle2 className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-800">{currentCopy.title}</h1>
          {currentCopy.description && (
            <p className="mt-1 text-sm text-slate-500">{currentCopy.description}</p>
          )}
        </div>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="civic-card shadow-lg bg-white border-slate-200/80 p-8">
          {error && (
            <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          {message && step === 'otp' && (
            <div role="status" className="mb-5 rounded-xl border border-blue-200 bg-blue-50 p-3.5 text-sm text-blue-800">
              {message}
              <p className="mt-2 text-xs text-blue-700">
                In local development, the OTP is also written to the backend terminal when development OTP logging is enabled.
              </p>
            </div>
          )}

          {step === 'contact' && (
            <form className="space-y-5" onSubmit={requestCode}>
              <Input
                label="Username, email, or phone number"
                name="contact"
                type="text"
                autoComplete="username"
                required
                placeholder="Enter username, email, or phone number"
                value={contact}
                onChange={(event) => setContact(event.target.value)}
                leftIcon={UserRound}
              />
              <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>
                Send verification code
              </Button>
            </form>
          )}

          {step === 'otp' && (
            <form className="space-y-5" onSubmit={verifyCode}>
              <Input
                label="Six-digit code"
                name="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                placeholder="000000"
                value={otp}
                onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
                leftIcon={KeyRound}
              />
              <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>
                Verify code
              </Button>
              <div className="flex items-center justify-between text-sm">
                <button type="button" onClick={() => { setStep('contact'); setError(''); }} className="font-medium text-slate-600 hover:text-slate-900">
                  Use a different contact
                </button>
                <button type="button" onClick={resendCode} disabled={isSubmitting} className="font-semibold text-blue-700 hover:text-blue-900 disabled:opacity-50">
                  Resend code
                </button>
              </div>
            </form>
          )}

          {step === 'password' && (
            <form className="space-y-5" onSubmit={resetPassword}>
              <Input
                label="New password"
                name="new-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                placeholder="At least 8 characters"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                leftIcon={Lock}
              />
              <Input
                label="Confirm new password"
                name="confirm-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                placeholder="Enter the password again"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                leftIcon={Lock}
              />
              <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>
                Change password
              </Button>
            </form>
          )}

          {step === 'complete' && (
            <div className="space-y-5">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                Your password has been reset successfully.
              </div>
              <Button size="lg" className="w-full" onClick={() => navigate('/login')}>
                Return to sign in
              </Button>
            </div>
          )}

          {step !== 'complete' && (
            <div className="mt-6 border-t border-slate-100 pt-5 text-center">
              <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-900">
                <ArrowLeft className="h-4 w-4" /> Back to sign in
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
