import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { KeyRound, Lock, ArrowLeft, HeartPulse, Eye, EyeOff } from 'lucide-react';
import api from '../../lib/axios';
import Button from '../../components/ui/Button';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const mutation = useMutation({
    mutationFn: (data) => api.post('/api/v1/auth/reset-password', data),
    onSuccess: (data) => {
      toast.success(data.data?.message || 'Password reset successfully!');
      navigate('/login');
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || 'Failed to reset password');
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!token || !password) {
      toast.error('Please complete all fields');
      return;
    }
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    mutation.mutate({ token, new_password: password });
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
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Reset Password</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2 font-medium">Use the token provided by your admin to create a new password.</p>
        </div>

        <div className="glass-card p-8 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Reset Token
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400 group-focus-within:text-primary-500 transition-colors">
                  <KeyRound size={18} />
                </div>
                <input
                  type="text"
                  required
                  className="input pl-10 w-full"
                  placeholder="Paste your reset token here"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                New Password
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400 group-focus-within:text-primary-500 transition-colors">
                  <Lock size={18} />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  className="input pl-10 pr-10 w-full"
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full"
              loading={mutation.isPending}
            >
              Reset Password
            </Button>

            <div className="text-center mt-6">
              <Link to="/login" className="text-sm text-gray-500 hover:text-primary-600 font-medium flex items-center justify-center gap-1">
                <ArrowLeft size={16} /> Back to Login
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
