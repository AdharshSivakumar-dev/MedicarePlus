import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import Button from '../components/ui/Button';

export default function Unauthorized() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-tertiary dark:bg-dark-bg p-4">
      <div className="glass-card max-w-md w-full p-8 text-center shadow-premium">
        <div className="w-20 h-20 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
          <ShieldAlert className="w-10 h-10 text-red-500" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Access Denied</h1>
        <p className="text-gray-500 dark:text-gray-400 mb-8">
          You don't have permission to view this page. If you believe this is an error, please contact support.
        </p>
        <Link to="/">
          <Button variant="primary" className="w-full">
            Return to Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
}
