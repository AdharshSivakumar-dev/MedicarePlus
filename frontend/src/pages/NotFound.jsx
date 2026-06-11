import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import Button from '../components/ui/Button';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-tertiary dark:bg-dark-bg p-4">
      <div className="glass-card max-w-md w-full p-8 text-center shadow-premium">
        <div className="w-20 h-20 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-6">
          <Search className="w-10 h-10 text-gray-500" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">404 - Not Found</h1>
        <p className="text-gray-500 dark:text-gray-400 mb-8">
          The page you are looking for doesn't exist or has been moved.
        </p>
        <Link to="/">
          <Button variant="primary" className="w-full">
            Go to Homepage
          </Button>
        </Link>
      </div>
    </div>
  );
}
