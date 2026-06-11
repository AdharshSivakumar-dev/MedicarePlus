import { useAuth } from '../../context/AuthContext';
import { Navigate } from 'react-router-dom';

export default function RoleGuard({ children, allowedRoles }) {
  const { userRole, loading, isAuthenticated } = useAuth();

  if (loading) return null;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles) {
    const roleMatch = allowedRoles.some(role => role.toUpperCase() === userRole?.toUpperCase());
    if (!roleMatch) {
      return <Navigate to="/unauthorized" replace />;
    }
  }

  return children;
}
