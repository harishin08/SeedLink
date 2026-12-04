import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import InputField from '../components/InputField';
import Notification from '../components/Notification';
import LoadingSpinner from '../components/LoadingSpinner';
import { forgotPassword } from '../services/api';
import { validateEmail } from '../utils/formValidation';

/**
 * Forgot Password page (/forgot-password) requesting a secure expiring reset token.
 */
function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [statusMessage, setStatusMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage(null);

    if (!validateEmail(email)) {
      setStatusMessage({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await forgotPassword(email.trim());
      setStatusMessage({ type: 'success', text: res.message });
      setEmail('');
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      badge="Account Recovery"
      title="Forgot Password"
      subtitle="Enter your registered email address. If an account matches, password reset instructions will be sent."
      footerLinks={
        <div className="space-y-2 text-xs">
          <p>
            Have a reset token?{' '}
            <Link
              to="/reset-password"
              className="font-semibold text-green-700 hover:underline"
            >
              Reset Password
            </Link>
          </p>
          <p>
            Remembered your password?{' '}
            <Link
              to="/login/farmer"
              className="font-semibold text-green-700 hover:underline"
            >
              Farmer Login
            </Link>{' '}
            &bull;{' '}
            <Link
              to="/login/supplier"
              className="font-semibold text-green-700 hover:underline"
            >
              Supplier Login
            </Link>
          </p>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {statusMessage && (
          <Notification
            type={statusMessage.type}
            message={statusMessage.text}
            onClose={() => setStatusMessage(null)}
          />
        )}

        <InputField
          label="Registered Email Address"
          name="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          required
          autoComplete="email"
        />

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-green-800 disabled:opacity-60 cursor-pointer"
        >
          {submitting ? <LoadingSpinner size="sm" label="Sending request..." /> : 'Request Password Reset'}
        </button>
      </form>
    </AuthLayout>
  );
}

export default ForgotPasswordPage;
