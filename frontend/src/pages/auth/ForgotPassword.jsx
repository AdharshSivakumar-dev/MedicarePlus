import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Mail, ArrowLeft, HeartPulse } from 'lucide-react';
import api from '../../lib/axios';
import Button from '../../components/ui/Button';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const mutation = useMutation({
    mutationFn: (data) => api.post('/api/v1/auth/forgot-password', data),
    onSuccess: () => {
      setSubmitted(true);
      toast.success('Reset request submitted successfully!');
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || 'Failed to submit reset request');
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email) {
      toast.error('Please enter your email');
      return;
    }
    mutation.mutate({ email });
  };

  return (
    <div className="min-h-screen bg-surface-primary dark:bg-dark-surface flex items-center justify-center p-4 auth-bg relative overflow-hidden">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl mix-blend-multiply pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-brand-500/10 rounded-full blur-3xl mix-blend-multiply pointer-events-none"></div>

      <div className="w-full max-w-md animate-fade-in-up relative z-10">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-500 to-brand-500 flex items-center justify-center shadow-glow">
              <HeartPulse size={24} className="text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Forgot Password</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2 font-medium">Request a password reset token from your admin.</p>
        </div>

        <div className="glass-card p-8 shadow-2xl">
          {submitted ? (
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 text-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <Mail size={32} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Request Submitted</h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Your request has been forwarded to the hospital administrator. Please contact them to obtain your secure reset token.
              </p>
              <div className="flex flex-col gap-3">
                <Link to="/reset-password">
                  <Button className="w-full">I have my token</Button>
                </Link>
                <Link to="/login" className="text-sm text-gray-500 hover:text-primary-600 font-medium">
                  Return to Login
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Email Address
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400 group-focus-within:text-primary-500 transition-colors">
                    <Mail size={18} />
                  </div>
                  <input
                    type="email"
                    required
                    className="input pl-10 w-full"
                    placeholder="Enter your registered email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full"
                loading={mutation.isPending}
              >
                Submit Request
              </Button>

              <div className="text-center mt-6">
                <Link to="/login" className="text-sm text-gray-500 hover:text-primary-600 font-medium flex items-center justify-center gap-1">
                  <ArrowLeft size={16} /> Back to Login
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
